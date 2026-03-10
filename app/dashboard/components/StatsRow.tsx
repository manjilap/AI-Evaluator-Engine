"use client";

import { CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";

interface StatsRowProps {
  total: number;
  completed: number;
  passed: number;
  avgScore: number;
  status: string;
}

export function StatsRow({ total, completed, passed, avgScore, status }: StatsRowProps) {
  const failed = completed - passed;
  const isRunning = status === "running";

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <StatCard
        icon={<Clock className="h-4 w-4 text-blue-500" />}
        label="Status"
        value={status.charAt(0).toUpperCase() + status.slice(1)}
        accent={isRunning ? "text-blue-600" : status === "completed" ? "text-emerald-600" : "text-zinc-600"}
      />
      <StatCard
        icon={<AlertCircle className="h-4 w-4 text-zinc-400" />}
        label="Progress"
        value={`${completed} / ${total}`}
      />
      <StatCard
        icon={<CheckCircle className="h-4 w-4 text-emerald-500" />}
        label="Passed"
        value={String(passed)}
        accent="text-emerald-600"
      />
      <StatCard
        icon={<XCircle className="h-4 w-4 text-red-500" />}
        label="Failed"
        value={String(failed)}
        accent={failed > 0 ? "text-red-600" : "text-zinc-600"}
      />
      <StatCard
        icon={<AlertCircle className="h-4 w-4 text-indigo-500" />}
        label="Avg Score"
        value={`${avgScore.toFixed(1)}%`}
        accent={avgScore >= 70 ? "text-emerald-600" : avgScore >= 40 ? "text-amber-600" : "text-red-600"}
      />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  accent = "text-zinc-900",
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3">
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <span className="text-xs text-zinc-500">{label}</span>
      </div>
      <p className={`text-lg font-semibold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}
