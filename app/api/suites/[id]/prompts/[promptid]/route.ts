import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string; promptid: string }> };

// PUT /api/suites/:id/prompts/:promptid
export async function PUT(req: NextRequest, { params }: Params) {
  const { promptid } = await params;
  const body = await req.json();
  const updated = await prisma.prompt.update({
    where: { id: promptid },
    data: {
      prompt: body.prompt ?? undefined,
      expected: body.expected !== undefined ? body.expected : undefined,
      order: body.order ?? undefined,
    },
  });
  return NextResponse.json(updated);
}

// DELETE /api/suites/:id/prompts/:promptid
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { promptid } = await params;
  await prisma.prompt.delete({ where: { id: promptid } });
  return NextResponse.json({ ok: true });
}
