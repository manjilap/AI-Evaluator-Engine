"use client";

import { useState } from "react";
import { showToast } from "./ui/Toast";

interface SuiteConfigProps {
  suite?: {
    id: string;
    name: string;
    systemPrompt: string | null;
    scoringMethod: string;
    maxConcurrent: number;
  };
  onSaved: () => void;
  onCancel?: () => void;
}

export function SuiteConfig({ suite, onSaved, onCancel }: SuiteConfigProps) {
  const isEdit = !!suite;
  const [name, setName] = useState(suite?.name ?? "");
  const [systemPrompt, setSystemPrompt] = useState(suite?.systemPrompt ?? "");
  const [scoringMethod, setScoringMethod] = useState(suite?.scoringMethod ?? "contains");
  const [maxConcurrent, setMaxConcurrent] = useState(suite?.maxConcurrent ?? 3);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);

    const payload = {
      name: name.trim(),
      systemPrompt: systemPrompt.trim() || null,
      scoringMethod,
      maxConcurrent,
    };

    const url = isEdit ? `/api/suites/${suite.id}` : "/api/suites";
    const res = await fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setSaving(false);
    if (res.ok) {
      showToast(isEdit ? "Suite updated" : "Suite created", "success");
      onSaved();
    } else {
      const err = await res.json();
      showToast(err.error || "Failed to save", "error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-zinc-700 mb-1">
          Suite Name <span className="text-red-500">*</span>
        </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Summarization QA"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-zinc-700 mb-1">
          System Prompt
        </label>
        <textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="Optional system instruction for the LLM..."
          rows={3}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Scoring Method
          </label>
          <select
            value={scoringMethod}
            onChange={(e) => setScoringMethod(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
          >
            <option value="contains">Contains (keyword matching)</option>
            <option value="exact">Exact Match</option>
            <option value="regex">Regex Pattern</option>
            <option value="llm-judge">LLM-as-Judge</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700 mb-1">
            Max Concurrency
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={maxConcurrent}
            onChange={(e) => setMaxConcurrent(Number(e.target.value))}
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-zinc-700 rounded-lg border border-zinc-300 hover:bg-zinc-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : isEdit ? "Update Suite" : "Create Suite"}
        </button>
      </div>
    </form>
  );
}
