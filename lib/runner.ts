import { prisma } from "./prisma";
import { callLLM } from "./llm";
import { scoreResult } from "./scorer";

/* ── Simple concurrency limiter ───────────────────────────── */
function createLimiter(concurrency: number) {
  let active = 0;
  const queue: Array<() => void> = [];

  return async function <T>(fn: () => Promise<T>): Promise<T> {
    while (active >= concurrency) {
      await new Promise<void>((resolve) => queue.push(resolve));
    }
    active++;
    try {
      return await fn();
    } finally {
      active--;
      if (queue.length > 0) queue.shift()!();
    }
  };
}

/* ── Retry wrapper ────────────────────────────────────────── */
async function withRetries<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2
): Promise<{ result: T; retries: number }> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await fn();
      return { result, retries: attempt };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        // Exponential backoff: 1s, 2s
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

/* ── Main evaluation pipeline ─────────────────────────────── */
export async function runEvaluation(runId: string): Promise<void> {
  // 1. Load run with suite + prompts
  const run = await prisma.run.findUnique({
    where: { id: runId },
    include: { suite: { include: { prompts: { orderBy: { order: "asc" } } } } },
  });

  if (!run) throw new Error(`Run ${runId} not found`);

  const { suite } = run;
  const prompts = suite.prompts;
  const concurrency = suite.maxConcurrent || 3;
  // Resolve scoring method: "rule" is legacy default, map it to suite's method or "contains"
  let scoringMethod = run.scoringMethod;
  if (!scoringMethod || scoringMethod === "rule") {
    scoringMethod = suite.scoringMethod;
  }
  if (!scoringMethod || scoringMethod === "rule") {
    scoringMethod = "contains";
  }
  const systemPrompt = run.systemPromptOverride || suite.systemPrompt || undefined;

  // 2. Mark run as running
  await prisma.run.update({
    where: { id: runId },
    data: {
      status: "running",
      total: prompts.length,
      completed: 0,
      passed: 0,
      startedAt: new Date(),
    },
  });

  // 3. Create pending result rows
  const resultRows = await Promise.all(
    prompts.map((p) =>
      prisma.result.create({
        data: {
          runId,
          promptId: p.id,
          promptText: p.prompt,
          expectedText: p.expected,
          status: "pending",
        },
      })
    )
  );

  // 4. Run evaluations with concurrency control
  const limit = createLimiter(concurrency);
  let completedCount = 0;
  let passedCount = 0;
  let totalScore = 0;

  await Promise.all(
    resultRows.map((result, idx) =>
      limit(async () => {
        const prompt = prompts[idx];
        try {
          // Call LLM with retries
          const { result: llmResp, retries } = await withRetries(
            () => callLLM(prompt.prompt, systemPrompt),
            2
          );

          // Score the output
          const score = await scoreResult(
            scoringMethod,
            llmResp.text,
            prompt.expected,
            prompt.prompt
          );

          // Update result
          await prisma.result.update({
            where: { id: result.id },
            data: {
              output: llmResp.text,
              score: score.score,
              passed: score.passed,
              status: "done",
              ruleDetails: score.details,
              judgeReason: score.judgeReason ?? null,
              latencyMs: llmResp.latencyMs,
              retries,
            },
          });

          completedCount++;
          if (score.passed) passedCount++;
          totalScore += score.score;
        } catch (err) {
          const errorMsg =
            err instanceof Error ? err.message : String(err);
          await prisma.result.update({
            where: { id: result.id },
            data: { status: "error", errorMsg, retries: 2 },
          });
          completedCount++;
        }

        // Update run progress
        await prisma.run.update({
          where: { id: runId },
          data: {
            completed: completedCount,
            passed: passedCount,
            avgScore:
              completedCount > 0 ? totalScore / completedCount : 0,
          },
        });
      })
    )
  );

  // 5. Mark run as complete
  await prisma.run.update({
    where: { id: runId },
    data: {
      status: "completed",
      finishedAt: new Date(),
      completed: completedCount,
      passed: passedCount,
      avgScore: completedCount > 0 ? totalScore / completedCount : 0,
    },
  });
}
