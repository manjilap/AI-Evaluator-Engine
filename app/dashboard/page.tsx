"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, ChevronRight, FlaskConical } from "lucide-react";
import { Header } from "./components/Header";
import { SuiteConfig } from "./components/SuiteConfig";
import { showToast, ToastContainer } from "./components/ui/Toast";

interface Suite {
  id: string;
  name: string;
  systemPrompt: string | null;
  scoringMethod: string;
  maxConcurrent: number;
  createdAt: string;
  _count: { prompts: number; runs: number };
}

export default function DashboardPage() {
  const [suites, setSuites] = useState<Suite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const loadSuites = useCallback(async () => {
    const res = await fetch("/api/suites");
    if (res.ok) setSuites(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { loadSuites(); }, [loadSuites]);

  async function deleteSuite(id: string) {
    if (!confirm("Delete this suite and all its data?")) return;
    const res = await fetch(`/api/suites/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Suite deleted", "success");
      loadSuites();
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <Header />
      <ToastContainer />

      <main className="mx-auto max-w-5xl px-6 py-8">
        {/* Header row */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900">Test Suites</h2>
            <p className="text-sm text-zinc-500">
              Create evaluation suites with prompts, run them against Gemini, and compare scores.
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Suite
          </button>
        </div>

        {/* Create form */}
        {showCreate && (
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-zinc-800 mb-4">Create New Suite</h3>
            <SuiteConfig
              onSaved={() => {
                setShowCreate(false);
                loadSuites();
              }}
              onCancel={() => setShowCreate(false)}
            />
          </div>
        )}

        {/* Suite list */}
        {loading ? (
          <div className="text-center py-16 text-zinc-400">Loading...</div>
        ) : suites.length === 0 ? (
          <div className="text-center py-16">
            <FlaskConical className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
            <p className="text-zinc-500">No test suites yet. Create one to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {suites.map((suite) => (
              <div
                key={suite.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <a
                      href={`/dashboard/${suite.id}`}
                      className="text-base font-semibold text-zinc-900 hover:text-indigo-600 transition-colors"
                    >
                      {suite.name}
                    </a>
                    <div className="flex gap-4 mt-1 text-xs text-zinc-500">
                      <span>{suite._count.prompts} prompts</span>
                      <span>{suite._count.runs} runs</span>
                      <span className="capitalize">{suite.scoringMethod.replace("-", " ")} scoring</span>
                      <span>{new Date(suite.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => deleteSuite(suite.id)}
                      className="p-2 text-zinc-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <a
                      href={`/dashboard/${suite.id}`}
                      className="p-2 text-zinc-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
