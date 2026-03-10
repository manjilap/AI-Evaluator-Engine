import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ runsid: string }> };

// GET /api/runs/:runsid/results — get run with all results
export async function GET(_req: NextRequest, { params }: Params) {
  const { runsid } = await params;
  const run = await prisma.run.findUnique({
    where: { id: runsid },
    include: {
      results: { orderBy: { createdAt: "asc" } },
      suite: true,
    },
  });

  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }

  return NextResponse.json(run);
}
