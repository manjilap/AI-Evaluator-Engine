import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import Papa from "papaparse";

type Params = { params: Promise<{ runsid: string }> };

// GET /api/runs/:runsid/results/export/csv
export async function GET(_req: NextRequest, { params }: Params) {
  const { runsid } = await params;
  const results = await prisma.result.findMany({
    where: { runId: runsid },
    orderBy: { createdAt: "asc" },
  });

  const csvData = results.map((r) => ({
    prompt: r.promptText,
    expected: r.expectedText ?? "",
    output: r.output ?? "",
    score: r.score,
    passed: r.passed,
    status: r.status,
    latencyMs: r.latencyMs ?? "",
    retries: r.retries,
    error: r.errorMsg ?? "",
    details: r.ruleDetails ?? "",
  }));

  const csv = Papa.unparse(csvData);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="run-${runsid}-results.csv"`,
    },
  });
}
