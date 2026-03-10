"use client";

import { diffWords } from "diff";

interface DiffViewProps {
  expected: string;
  actual: string;
}

export function DiffView({ expected, actual }: DiffViewProps) {
  const changes = diffWords(expected, actual);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-1.5">Expected</p>
          <div className="bg-zinc-50 rounded-lg p-3 text-sm leading-relaxed border border-zinc-200 min-h-[60px] whitespace-pre-wrap">
            {expected || <span className="text-zinc-400 italic">No expected output</span>}
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-1.5">Actual</p>
          <div className="bg-zinc-50 rounded-lg p-3 text-sm leading-relaxed border border-zinc-200 min-h-[60px] whitespace-pre-wrap">
            {actual || <span className="text-zinc-400 italic">No output</span>}
          </div>
        </div>
      </div>

      {expected && actual && (
        <div>
          <p className="text-xs font-medium text-zinc-500 mb-1.5">Diff</p>
          <div className="bg-white rounded-lg p-3 text-sm leading-relaxed border border-zinc-200 whitespace-pre-wrap">
            {changes.map((part, i) => (
              <span
                key={i}
                className={
                  part.added
                    ? "bg-emerald-100 text-emerald-800"
                    : part.removed
                      ? "bg-red-100 text-red-800 line-through"
                      : "text-zinc-700"
                }
              >
                {part.value}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
