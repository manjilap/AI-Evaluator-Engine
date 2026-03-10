"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  Play,
  Download,
  ArrowLeft,
  RefreshCw,
  Settings,
} from "lucide-react";
import { Header } from "../components/Header";
import { NavTabs } from "../components/NavTabs";
import { SuiteConfig } from "../components/SuiteConfig";
import { PromptTable } from "../components/PromptTable";
import { CsvUpload } from "../components/CsvUpload";
import { StatsRow } from "../components/StatsRow";
import { ResultItem } from "../components/ResultItem";
import { VersionCompare } from "../components/VersionCompare";
import { showToast, ToastContainer } from "../components/ui/Toast";
import { Badge } from "../components/ui/Badge";

interface Prompt {
  id: string;
  prompt: string;
  expected: string | null;
  order: number;
}

interface Run {
  id: string;
  versionTag: string | null;
  status: string;
  scoringMethod: string;
  systemPromptOverride: string | null;
  total: number;
  completed: number;
  passed: number;
  avgScore: number;
  startedAt: string | null;
  finishedAt: string | null;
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
  ruleDetails: string | null;
  judgeReason: string | null;
  latencyMs: number | null;
  retries: number;
  errorMsg: string | null;
}

interface Suite {
  id: string;
  name: string;
  systemPrompt: string | null;
  scoringMethod: string;
  maxConcurrent: number;
  prompts: Prompt[];
  runs: Run[];
}

export default function SuiteDetailPage({
  params,
}: {
  params: Promise<{ suiteId: string }>;
}) {
  const { suiteId } = use(params);
  const [suite, setSuite] = useState<Suite | null>(null);
  const [tab, setTab] = useState("prompts");
  const [selectedRun, setSelectedRun] = useState<string | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [runData, setRunData] = useState<Run | null>(null);
  const [loadingResults, setLoadingResults] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [versionTag, setVersionTag] = useState("");
  const [startingRun, setStartingRun] = useState(false);

  const loadSuite = useCallback(async () => {
    const res = await fetch(`/api/suites/${suiteId}`);
    if (res.ok) setSuite(await res.json());
  }, [suiteId]);

  useEffect(() => {
    loadSuite();
  }, [loadSuite]);

  // Load results for selected run
  const loadResults = useCallback(
    async (runId: string) => {
      setLoadingResults(true);
      const res = await fetch(`/api/runs/${runId}/results`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
        setRunData(data);
      }
      setLoadingResults(false);
    },
    []
  );

  // Poll running runs
  useEffect(() => {
    if (!selectedRun || !runData) return;
    if (runData.status !== "running" && runData.status !== "pending") return;

    const interval = setInterval(() => {
      loadResults(selectedRun);
      loadSuite(); // refresh runs list too
    }, 2000);

    return () => clearInterval(interval);
  }, [selectedRun, runData, loadResults, loadSuite]);

  async function startRun() {
    if (!suite || suite.prompts.length === 0) {
      showToast("Add prompts to the suite first", "error");
      return;
    }
    setStartingRun(true);
    const res = await fetch(`/api/suites/${suiteId}/runs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        versionTag: versionTag.trim() || null,
      }),
    });
    setStartingRun(false);
    if (res.ok) {
      const run = await res.json();
      showToast("Evaluation started!", "success");
      setVersionTag("");
      await loadSuite();
      setTab("runs");
      setSelectedRun(run.id);
      loadResults(run.id);
    } else {
      const err = await res.json();
      showToast(err.error || "Failed to start run", "error");
    }
  }

  if (!suite) {
    return (
      <div className="min-h-screen bg-zinc-50">
        <Header />
        <div className="text-center py-16 text-zinc-400">Loading...</div>
      </div>
    );
  }

  const tabs = [
    { id: "prompts", label: "Prompts", count: suite.prompts.length },
    { id: "runs", label: "Runs", count: suite.runs.length },
    { id: "compare", label: "Compare" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header />
      <ToastContainer />

      <main className="mx-auto max-w-5xl px-6 py-6">
        {/* Breadcrumb + actions */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <a
              href="/dashboard"
              className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </a>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">
                {suite.name}
              </h2>
              <p className="text-xs text-zinc-500 capitalize">
                {suite.scoringMethod.replace("-", " ")} scoring · Max{" "}
                {suite.maxConcurrent} concurrent
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={versionTag}
              onChange={(e) => setVersionTag(e.target.value)}
              placeholder="Version tag (optional)"
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm w-44 outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              onClick={startRun}
              disabled={startingRun || suite.prompts.length === 0}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {startingRun ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Run Evaluation
            </button>
          </div>
        </div>

        {/* Tabs */}
        <NavTabs active={tab} onChange={setTab} tabs={tabs} />

        {/* Tab content */}
        <div className="mt-5">
          {/* ═══ PROMPTS TAB ═══ */}
          {tab === "prompts" && (
            <div className="space-y-5">
              <CsvUpload suiteId={suiteId} onUploaded={loadSuite} />
              <PromptTable
                suiteId={suiteId}
                prompts={suite.prompts}
                onUpdate={loadSuite}
              />
            </div>
          )}

          {/* ═══ RUNS TAB ═══ */}
          {tab === "runs" && (
            <div className="space-y-4">
              {suite.runs.length === 0 ? (
                <div className="text-center py-12 text-zinc-400 text-sm">
                  No runs yet. Click &quot;Run Evaluation&quot; to start.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Runs list */}
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium text-zinc-700">
                      Evaluation Runs
                    </h3>
                    {suite.runs.map((run) => (
                      <button
                        key={run.id}
                        onClick={() => {
                          setSelectedRun(run.id);
                          loadResults(run.id);
                        }}
                        className={`w-full text-left rounded-lg border p-3 transition-colors ${
                          selectedRun === run.id
                            ? "border-indigo-300 bg-indigo-50"
                            : "border-zinc-200 bg-white hover:border-zinc-300"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-zinc-800 truncate">
                            {run.versionTag || run.id.slice(0, 8)}
                          </span>
                          <Badge
                            variant={
                              run.status === "completed"
                                ? "success"
                                : run.status === "running"
                                  ? "info"
                                  : run.status === "failed"
                                    ? "error"
                                    : "warning"
                            }
                          >
                            {run.status}
                          </Badge>
                        </div>
                        <div className="text-xs text-zinc-500">
                          Score: {run.avgScore.toFixed(1)}% · {run.passed}/
                          {run.total} passed
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          {new Date(run.createdAt).toLocaleString()}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Results detail */}
                  <div className="lg:col-span-2">
                    {!selectedRun ? (
                      <div className="text-center py-12 text-zinc-400 text-sm">
                        Select a run to view results
                      </div>
                    ) : loadingResults ? (
                      <div className="text-center py-12 text-zinc-400 text-sm">
                        Loading results...
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {runData && (
                          <>
                            <div className="flex items-center justify-between">
                              <h3 className="text-sm font-medium text-zinc-700">
                                Results: {runData.versionTag || runData.id.slice(0, 8)}
                                {runData.status === "running" && (
                                  <RefreshCw className="inline h-3.5 w-3.5 ml-2 animate-spin text-indigo-500" />
                                )}
                              </h3>
                              {runData.status === "completed" && (
                                <div className="flex gap-2">
                                  <a
                                    href={`/api/runs/${selectedRun}/results/export/csv`}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-600 rounded-lg border border-zinc-300 hover:bg-zinc-50"
                                  >
                                    <Download className="h-3 w-3" />
                                    CSV
                                  </a>
                                  <a
                                    href={`/api/runs/${selectedRun}/results/export/json`}
                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-600 rounded-lg border border-zinc-300 hover:bg-zinc-50"
                                  >
                                    <Download className="h-3 w-3" />
                                    JSON
                                  </a>
                                </div>
                              )}
                            </div>
                            <StatsRow
                              total={runData.total}
                              completed={runData.completed}
                              passed={runData.passed}
                              avgScore={runData.avgScore}
                              status={runData.status}
                            />
                          </>
                        )}
                        <div className="space-y-2">
                          {results.map((r) => (
                            <ResultItem key={r.id} result={r} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═══ COMPARE TAB ═══ */}
          {tab === "compare" && (
            <VersionCompare suiteId={suiteId} runs={suite.runs} />
          )}

          {/* ═══ SETTINGS TAB ═══ */}
          {tab === "settings" && (
            <div className="max-w-xl">
              <SuiteConfig
                suite={suite}
                onSaved={loadSuite}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
