import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

// GET /api/suites/:id
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const suite = await prisma.suite.findUnique({
    where: { id },
    include: {
      prompts: { orderBy: { order: "asc" } },
      runs: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!suite) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(suite);
}

// PUT /api/suites/:id
export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const suite = await prisma.suite.update({
    where: { id },
    data: {
      name: body.name,
      systemPrompt: body.systemPrompt ?? undefined,
      scoringMethod: body.scoringMethod ?? undefined,
      maxConcurrent: body.maxConcurrent
        ? Math.min(Math.max(Number(body.maxConcurrent), 1), 10)
        : undefined,
    },
  });
  return NextResponse.json(suite);
}

// DELETE /api/suites/:id
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  await prisma.suite.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
