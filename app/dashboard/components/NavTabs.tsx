"use client";

export function NavTabs({
  active,
  onChange,
  tabs,
}: {
  active: string;
  onChange: (tab: string) => void;
  tabs: { id: string; label: string; count?: number }[];
}) {
  return (
    <nav className="flex gap-1 border-b border-zinc-200 px-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`relative px-4 py-2.5 text-sm font-medium transition-colors ${
            active === tab.id
              ? "text-indigo-600"
              : "text-zinc-500 hover:text-zinc-700"
          }`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="ml-1.5 text-xs text-zinc-400">({tab.count})</span>
          )}
          {active === tab.id && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-t" />
          )}
        </button>
      ))}
    </nav>
  );
}
