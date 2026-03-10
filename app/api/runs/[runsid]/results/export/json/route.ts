import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ runsid: string }> };

// GET /api/runs/:runsid/results/export/json
export async function GET(_req: NextRequest, { params }: Params) {
  const { runsid } = await params;
  const run = await prisma.run.findUnique({
    where: { id: runsid },
    include: {
      results: { orderBy: { createdAt: "asc" } },
      suite: { select: { name: true } },
    },
  });

  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }

  const exportData = {
    runId: run.id,
    suite: run.suite.name,
    versionTag: run.versionTag,
    status: run.status,
    total: run.total,
    passed: run.passed,
    avgScore: run.avgScore,
    startedAt: run.startedAt,
    finishedAt: run.finishedAt,
    results: run.results.map((r) => ({
      prompt: r.promptText,
      expected: r.expectedText,
      output: r.output,
      score: r.score,
      passed: r.passed,
      status: r.status,
      latencyMs: r.latencyMs,
      retries: r.retries,
      error: r.errorMsg,
      details: r.ruleDetails,
      judgeReason: r.judgeReason,
    })),
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="run-${runsid}-results.json"`,
    },
  });
}
