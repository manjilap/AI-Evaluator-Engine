import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

// GET /api/suites/:id/prompts
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const prompts = await prisma.prompt.findMany({
    where: { suiteId: id },
    orderBy: { order: "asc" },
  });
  return NextResponse.json(prompts);
}

// POST /api/suites/:id/prompts — add one prompt
export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const { prompt, expected } = body;

  if (!prompt || typeof prompt !== "string") {
    return NextResponse.json(
      { error: "Prompt text is required" },
      { status: 400 }
    );
  }

  const count = await prisma.prompt.count({ where: { suiteId: id } });
  const created = await prisma.prompt.create({
    data: {
      suiteId: id,
      prompt: prompt.trim(),
      expected: expected?.trim() || null,
      order: count,
    },
  });

  return NextResponse.json(created, { status: 201 });
}
