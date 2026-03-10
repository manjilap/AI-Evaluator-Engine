import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import Papa from "papaparse";

type Params = { params: Promise<{ id: string }> };

// POST /api/suites/:id/prompts/uploadcsv — bulk upload from CSV
export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;

  // Verify suite exists
  const suite = await prisma.suite.findUnique({ where: { id } });
  if (!suite) {
    return NextResponse.json({ error: "Suite not found" }, { status: 404 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const text = await file.text();
  const { data, errors } = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  });

  if (errors.length > 0) {
    return NextResponse.json(
      { error: "CSV parse errors", details: errors.slice(0, 5) },
      { status: 400 }
    );
  }

  // Normalize headers to lowercase so "Expected", "EXPECTED", etc. all work
  const normalizedData = data.map((row) => {
    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(row)) {
      normalized[key.trim().toLowerCase()] = value;
    }
    return normalized;
  });

  const rows = normalizedData.filter((row) => row["prompt"]?.trim());
  if (rows.length === 0) {
    return NextResponse.json(
      { error: "CSV must have a 'prompt' column with at least one row" },
      { status: 400 }
    );
  }

  const currentCount = await prisma.prompt.count({ where: { suiteId: id } });

  const created = await prisma.prompt.createMany({
    data: rows.map((row, i) => ({
      suiteId: id,
      prompt: row["prompt"].trim(),
      expected: row["expected"]?.trim() || null,
      order: currentCount + i,
    })),
  });

  return NextResponse.json(
    { imported: created.count, total: rows.length },
    { status: 201 }
  );
}
