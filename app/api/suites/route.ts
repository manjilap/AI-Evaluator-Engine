import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/suites — list all suites
export async function GET() {
  const suites = await prisma.suite.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { prompts: true, runs: true } } },
  });
  return NextResponse.json(suites);
}

// POST /api/suites — create a new suite
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, systemPrompt, scoringMethod, maxConcurrent } = body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  const suite = await prisma.suite.create({
    data: {
      name: name.trim(),
      systemPrompt: systemPrompt || null,
      scoringMethod: scoringMethod || "contains",
      maxConcurrent: Math.min(Math.max(Number(maxConcurrent) || 3, 1), 10),
    },
  });

  return NextResponse.json(suite, { status: 201 });
}
