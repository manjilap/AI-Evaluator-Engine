import { callLLM } from "./llm";

export interface ScoreResult {
  score: number; // 0–100
  passed: boolean;
  details: string;
  judgeReason?: string;
}

/* ── Stop words to filter out when doing word-level matching ── */
const STOP_WORDS = new Set([
  "a","an","the","is","are","was","were","be","been","being",
  "have","has","had","do","does","did","will","would","could",
  "should","may","might","shall","can","need","dare","ought",
  "and","but","or","nor","not","so","yet","both","either",
  "neither","each","every","all","any","few","more","most",
  "other","some","such","no","only","own","same","than","too",
  "very","just","about","above","after","again","also","am",
  "at","by","for","from","how","if","in","into","it","its",
  "of","on","once","onto","out","over","per","that","then",
  "this","to","up","via","what","when","where","which","while",
  "who","whom","why","with","as","he","she","they","we","i",
]);

/* ── Normalize whitespace for comparison ──────────────────── */
function normalize(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/* ── Basic suffix-stripping stemmer ──────────────────────── */
function stem(word: string): string {
  return word
    .replace(/(ation|tion|sion|ment|ness|ence|ance|ible|able|ful|ous|ive|ing|ies|ied|ly|ed|er|es|s)$/, "")
    || word;
}

/* ── Rule-based: exact match ─────────────────────────────── */
function scoreExact(output: string, expected: string): ScoreResult {
  const normOutput = normalize(output);
  const normExpected = normalize(expected);
  const passed = normOutput === normExpected;
  return {
    score: passed ? 100 : 0,
    passed,
    details: passed
      ? "Exact match (normalized)"
      : "Output did not match expected text (whitespace-normalized, case-insensitive)",
  };
}

/* ── Rule-based: keyword / contains ──────────────────────── */
function scoreContains(output: string, expected: string): ScoreResult {
  const outputLower = output.toLowerCase();

  let keywords: string[];
  let isExplicitList = false;

  if (expected.includes(",")) {
    // Comma-separated keyword list — user explicitly listed keywords
    keywords = expected
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    isExplicitList = true;
  } else {
    // No commas: extract significant words (filter stop words)
    keywords = expected
      .toLowerCase()
      .split(/\s+/)
      .map((w) => w.replace(/[^a-z0-9]/g, ""))
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
  }

  if (keywords.length === 0) {
    return { score: 0, passed: false, details: "No keywords to match" };
  }

  // For word-extracted keywords, use stemming + partial matching
  const outputWords = outputLower.split(/\s+/).map((w) => w.replace(/[^a-z0-9]/g, "")).filter(Boolean);
  const outputStems = new Set(outputWords.map(stem));

  const matched = keywords.filter((k) => {
    // Direct substring match
    if (outputLower.includes(k)) return true;
    // Stem-based match (e.g. "fortification" ↔ "fortified")
    if (outputStems.has(stem(k))) return true;
    // Partial match: keyword is part of an output word or vice-versa (min 4 chars)
    if (k.length >= 4 && outputWords.some((w) => w.includes(k) || k.includes(w))) return true;
    return false;
  });

  const score = Math.round((matched.length / keywords.length) * 100);
  // Explicit comma-separated lists use a strict 70% threshold;
  // auto-extracted words are more lenient at 50% since the LLM may paraphrase
  const passThreshold = isExplicitList ? 70 : 50;

  return {
    score,
    passed: score >= passThreshold,
    details: `Matched ${matched.length}/${keywords.length} keywords: [${matched.join(", ")}]`,
  };
}

/* ── Rule-based: regex ───────────────────────────────────── */
function scoreRegex(output: string, pattern: string): ScoreResult {
  try {
    const regex = new RegExp(pattern, "is");
    const passed = regex.test(output);
    return {
      score: passed ? 100 : 0,
      passed,
      details: passed
        ? `Matched pattern: ${pattern}`
        : `Did not match pattern: ${pattern}`,
    };
  } catch {
    // Pattern is not valid regex — treat it as literal text and check if output contains it
    const passed = output.toLowerCase().includes(pattern.toLowerCase());
    return {
      score: passed ? 100 : 0,
      passed,
      details: passed
        ? `Literal match (invalid regex, fell back to substring): "${pattern}"`
        : `Did not contain literal text (invalid regex, fell back to substring): "${pattern}"`,
    };
  }
}

/* ── LLM-as-judge ────────────────────────────────────────── */
async function scoreLlmJudge(
  prompt: string,
  expected: string | null,
  output: string
): Promise<ScoreResult> {
  const judgePrompt = `You are an impartial evaluator. Score the following LLM output on a scale of 0 to 100.

## Original Prompt
${prompt}

## Expected Output / Rubric
${expected ?? "No expected output provided — judge quality, relevance, and correctness."}

## Actual Output
${output}

Respond ONLY with valid JSON in exactly this format (no markdown):
{"score": <number 0-100>, "passed": <true if score >= 70>, "reason": "<one-sentence explanation>"}`;

  const result = await callLLM(judgePrompt);
  try {
    const cleaned = result.text.replace(/```json\n?|```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned);
    return {
      score: Math.min(100, Math.max(0, Number(parsed.score) || 0)),
      passed: Boolean(parsed.passed),
      details: `LLM Judge: ${parsed.reason || "No reason given"}`,
      judgeReason: parsed.reason,
    };
  } catch {
    return {
      score: 0,
      passed: false,
      details: `LLM judge returned unparseable response: ${result.text.slice(0, 200)}`,
    };
  }
}

/* ── Main entry point ────────────────────────────────────── */
export async function scoreResult(
  method: string,
  output: string,
  expected: string | null | undefined,
  prompt?: string
): Promise<ScoreResult> {
  const exp = expected ?? "";
  switch (method) {
    case "exact":
      return scoreExact(output, exp);
    case "contains":
      return scoreContains(output, exp);
    case "regex":
      return scoreRegex(output, exp);
    case "llm-judge":
      return scoreLlmJudge(prompt ?? "", exp, output);
    default:
      return scoreContains(output, exp);
  }
}
