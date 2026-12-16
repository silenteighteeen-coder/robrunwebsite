import type { BaseTier } from "@/lib/types";

const BASE_OPTIONS: Array<{
  value: BaseTier;
  label: string;
  subtext: string;
}> = [
  { value: "none", label: "No base", subtext: "No Land Plot Titles owned" },
  { value: "T1", label: "T1", subtext: "Owns Uncommon Land Plot" },
  { value: "T2", label: "T2", subtext: "Owns Uncommon + Epic" },
  { value: "T3", label: "T3", subtext: "Owns Uncommon + Epic + Legendary" },
];

interface BaseSelectorProps {
  value: BaseTier;
  onChange: (tier: BaseTier) => void;
}

export function BaseSelector({ value, onChange }: BaseSelectorProps) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-zinc-100">Base Tier</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Select your current base tier to automatically mark owned Land Plot
          Titles.
        </p>
      </div>

      <div
        role="group"
        aria-label="Base tier selector"
        className="grid grid-cols-2 gap-4 md:grid-cols-4"
      >
        {BASE_OPTIONS.map((opt) => {
          const active = value === opt.value;

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={active}
              className={`flex min-h-[88px] flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                active
                  ? "border-red-500 bg-red-950/25 shadow-[0_0_20px_-4px_rgba(239,68,68,0.45)]"
                  : "border-zinc-800 bg-zinc-950/80 hover:border-zinc-700 hover:bg-zinc-900"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-lg font-bold tracking-tight text-white">
                  {opt.label}
                </span>
                {active && (
                  <span className="rounded-full border border-red-500/40 bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-300">
                    Selected
                  </span>
                )}
              </div>

              <div className="mt-2">
                <span className="text-xs text-zinc-400">{opt.subtext}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
