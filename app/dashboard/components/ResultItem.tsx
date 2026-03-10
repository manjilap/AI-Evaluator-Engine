"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "./ui/Badge";
import { ScoreBar } from "./ui/ScoreBar";
import { DiffView } from "./DiffView";

interface Result {
  id: string;
  promptText: string;
  expectedText: string | null;
  output: string | null;
  score: number;
  passed: boolean;
  status: string;
  ruleDetails: string | null;
  judgeReason: string | null;
  latencyMs: number | null;
  retries: number;
  errorMsg: string | null;
}

export function ResultItem({ result }: { result: Result }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-zinc-200 rounded-lg overflow-hidden">
      {/* Summary row */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-zinc-50 transition-colors"
      >
        {open ? (
          <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-zinc-400 shrink-0" />
        )}

        <p className="flex-1 text-sm text-zinc-800 truncate">
          {result.promptText}
        </p>

        <div className="flex items-center gap-3 shrink-0">
          {result.latencyMs && (
            <span className="text-xs text-zinc-400 tabular-nums">
              {result.latencyMs}ms
            </span>
          )}
          <div className="w-24">
            {result.status === "done" && <ScoreBar score={result.score} size="sm" />}
          </div>
          <Badge
            variant={
              result.status === "error"
                ? "error"
                : result.status === "pending"
                  ? "warning"
                  : result.passed
                    ? "success"
                    : "error"
            }
          >
            {result.status === "error"
              ? "Error"
              : result.status === "pending"
                ? "Pending"
                : result.passed
                  ? "Pass"
                  : "Fail"}
          </Badge>
        </div>
      </button>

      {/* Expanded detail */}
      {open && (
        <div className="border-t border-zinc-200 px-4 py-4 space-y-3 bg-zinc-50/50">
          <DiffView
            expected={result.expectedText || ""}
            actual={result.output || ""}
          />

          {result.ruleDetails && (
            <div className="text-xs text-zinc-600 bg-white rounded-md border border-zinc-200 px-3 py-2">
              <span className="font-medium">Scoring details:</span> {result.ruleDetails}
            </div>
          )}

          {result.judgeReason && (
            <div className="text-xs text-zinc-600 bg-white rounded-md border border-zinc-200 px-3 py-2">
              <span className="font-medium">Judge reasoning:</span> {result.judgeReason}
            </div>
          )}

          {result.errorMsg && (
            <div className="text-xs text-red-600 bg-red-50 rounded-md border border-red-200 px-3 py-2">
              <span className="font-medium">Error:</span> {result.errorMsg}
            </div>
          )}

          {result.retries > 0 && (
            <p className="text-xs text-zinc-400">Retries: {result.retries}</p>
          )}
        </div>
      )}
    </div>
  );
}
