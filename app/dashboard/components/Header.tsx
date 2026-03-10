import { FlaskConical } from "lucide-react";

export function Header() {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-6">
        <FlaskConical className="h-5 w-5 text-indigo-600" />
        <h1 className="text-base font-semibold tracking-tight text-zinc-900">
          LLM Evals Dashboard
        </h1>
      </div>
    </header>
  );
}
