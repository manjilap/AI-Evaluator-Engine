"use client";

import { useState } from "react";
import { Trash2, Plus } from "lucide-react";
import { showToast } from "./ui/Toast";

interface Prompt {
  id: string;
  prompt: string;
  expected: string | null;
  order: number;
}

interface PromptTableProps {
  suiteId: string;
  prompts: Prompt[];
  onUpdate: () => void;
}

export function PromptTable({ suiteId, prompts, onUpdate }: PromptTableProps) {
  const [newPrompt, setNewPrompt] = useState("");
  const [newExpected, setNewExpected] = useState("");
  const [adding, setAdding] = useState(false);

  async function addPrompt() {
    if (!newPrompt.trim()) return;
    setAdding(true);
    const res = await fetch(`/api/suites/${suiteId}/prompts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: newPrompt, expected: newExpected || null }),
    });
    setAdding(false);
    if (res.ok) {
      setNewPrompt("");
      setNewExpected("");
      onUpdate();
    } else {
      showToast("Failed to add prompt", "error");
    }
  }

  async function deletePrompt(promptId: string) {
    const res = await fetch(`/api/suites/${suiteId}/prompts/${promptId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onUpdate();
    } else {
      showToast("Failed to delete", "error");
    }
  }

  return (
    <div className="space-y-3">
      {/* Existing prompts table */}
      <div className="rounded-lg border border-zinc-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 border-b border-zinc-200">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium text-zinc-600 w-10">#</th>
              <th className="text-left px-4 py-2.5 font-medium text-zinc-600">Prompt</th>
              <th className="text-left px-4 py-2.5 font-medium text-zinc-600">Expected Output</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {prompts.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-8 text-zinc-400 text-sm">
                  No prompts yet. Add one below or upload a CSV.
                </td>
              </tr>
            )}
            {prompts.map((p, i) => (
              <tr key={p.id} className="hover:bg-zinc-50">
                <td className="px-4 py-2.5 text-zinc-400 tabular-nums">{i + 1}</td>
                <td className="px-4 py-2.5 text-zinc-800 max-w-xs">
                  <p className="line-clamp-2">{p.prompt}</p>
                </td>
                <td className="px-4 py-2.5 text-zinc-500 max-w-xs">
                  <p className="line-clamp-2">{p.expected || "—"}</p>
                </td>
                <td className="px-2 py-2.5">
                  <button
                    onClick={() => deletePrompt(p.id)}
                    className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add new row */}
      <div className="flex gap-2 items-start">
        <input
          value={newPrompt}
          onChange={(e) => setNewPrompt(e.target.value)}
          placeholder="Enter prompt text..."
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && addPrompt()}
        />
        <input
          value={newExpected}
          onChange={(e) => setNewExpected(e.target.value)}
          placeholder="Expected output (optional)..."
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none"
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && addPrompt()}
        />
        <button
          onClick={addPrompt}
          disabled={adding || !newPrompt.trim()}
          className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}
