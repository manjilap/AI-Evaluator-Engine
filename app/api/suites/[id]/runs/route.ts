import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runEvaluation } from "@/lib/runner";

type Params = { params: Promise<{ id: string }> };


export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const runs = await prisma.run.findMany({
    where: { suiteId: id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(runs);
}

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  // Verify suite exists and has prompts
  const suite = await prisma.suite.findUnique({ where: { id } });
  if (!suite) {
    return NextResponse.json({ error: "Suite not found" }, { status: 404 });
  }
  const promptCount = await prisma.prompt.count({ where: { suiteId: id } });
  if (promptCount === 0) {
    return NextResponse.json(
      { error: "Suite has no prompts. Add prompts first." },
      { status: 400 }
    );
  }

  const run = await prisma.run.create({
    data: {
      suiteId: id,
      versionTag: body.versionTag || null,
    scoringMethod: body.scoringMethod || suite.scoringMethod,
      systemPromptOverride: body.systemPromptOverride || null,
      status: "pending",
    },
  });

  // Fire-and-forget — the pipeline runs in the background
  runEvaluation(run.id).catch(async (err) => {
    console.error("Evaluation failed:", err);
    await prisma.run.update({
      where: { id: run.id },
      data: { status: "failed" },
    });
  });

  return NextResponse.json(run, { status: 201 });
}
