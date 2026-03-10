"use client";

import { useState, useEffect, useCallback } from "react";
import { ScoreBar } from "./ui/ScoreBar";
import { Badge } from "./ui/Badge";
import { DiffView } from "./DiffView";

interface Run {
  id: string;
  versionTag: string | null;
  status: string;
  total: number;
  completed: number;
  passed: number;
  avgScore: number;
  createdAt: string;
}

interface Result {
  id: string;
  promptText: string;
  expectedText: string | null;
  output: string | null;
  score: number;
  passed: boolean;
  status: string;
}

interface VersionCompareProps {
  suiteId: string;
  runs: Run[];
}

export function VersionCompare({ suiteId, runs }: VersionCompareProps) {
  const completedRuns = runs.filter((r) => r.status === "completed");
  const [runA, setRunA] = useState<string>("");
  const [runB, setRunB] = useState<string>("");
  const [resultsA, setResultsA] = useState<Result[]>([]);
  const [resultsB, setResultsB] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchResults = useCallback(async (runId: string): Promise<Result[]> => {
    if (!runId) return [];
    const res = await fetch(`/api/runs/${runId}/results`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  }, []);

  useEffect(() => {
    if (!runA && !runB) return;
    setLoading(true);
    Promise.all([fetchResults(runA), fetchResults(runB)]).then(([a, b]) => {
      setResultsA(a);
      setResultsB(b);
      setLoading(false);
    });
  }, [runA, runB, fetchResults]);

  if (completedRuns.length < 2) {
    return (
      <div className="text-center py-12 text-zinc-400 text-sm">
        Run at least 2 evaluations to compare versions.
      </div>
    );
  }

  const runAData = completedRuns.find((r) => r.id === runA);
  const runBData = completedRuns.find((r) => r.id === runB);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Run A (Baseline)
          </label>
          <select
            value={runA}
            onChange={(e) => setRunA(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Select a run...</option>
            {completedRuns.map((r) => (
              <option key={r.id} value={r.id} disabled={r.id === runB}>
                {r.versionTag || r.id.slice(0, 8)} — Score: {r.avgScore.toFixed(1)}% ({new Date(r.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Run B (Candidate)
          </label>
          <select
            value={runB}
            onChange={(e) => setRunB(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">Select a run...</option>
            {completedRuns.map((r) => (
              <option key={r.id} value={r.id} disabled={r.id === runA}>
                {r.versionTag || r.id.slice(0, 8)} — Score: {r.avgScore.toFixed(1)}% ({new Date(r.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary comparison */}
      {runAData && runBData && (
        <div className="grid grid-cols-2 gap-4">
          <CompareCard label="Run A" run={runAData} />
          <CompareCard label="Run B" run={runBData} />
        </div>
      )}

      {/* Side-by-side results */}
      {loading && <p className="text-sm text-zinc-400 text-center py-4">Loading...</p>}
      {!loading && resultsA.length > 0 && resultsB.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-zinc-700">Result Comparison</h4>
          {resultsA.map((a, i) => {
            const b = resultsB[i];
            if (!b) return null;
            return (
              <div key={a.id} className="border border-zinc-200 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium text-zinc-800 truncate">
                  {a.promptText}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={a.passed ? "success" : "error"}>
                        A: {a.passed ? "Pass" : "Fail"}
                      </Badge>
                      <span className="text-xs text-zinc-400">{a.score.toFixed(0)}%</span>
                    </div>
                    <p className="text-xs text-zinc-600 line-clamp-3">{a.output || "—"}</p>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={b.passed ? "success" : "error"}>
                        B: {b.passed ? "Pass" : "Fail"}
                      </Badge>
                      <span className="text-xs text-zinc-400">{b.score.toFixed(0)}%</span>
                    </div>
                    <p className="text-xs text-zinc-600 line-clamp-3">{b.output || "—"}</p>
                  </div>
                </div>
                {a.output && b.output && (
                  <DiffView expected={a.output} actual={b.output} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CompareCard({ label, run }: { label: string; run: Run }) {
  return (
    <div className="rounded-lg border border-zinc-200 p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-zinc-700">{label}</span>
        <Badge variant="info">{run.versionTag || run.id.slice(0, 8)}</Badge>
      </div>
      <ScoreBar score={run.avgScore} />
      <div className="flex gap-4 text-xs text-zinc-500">
        <span>Passed: {run.passed}/{run.total}</span>
        <span>Failed: {run.total - run.passed}/{run.total}</span>
      </div>
    </div>
  );
}
