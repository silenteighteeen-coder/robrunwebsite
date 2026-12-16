import type { CalculationResult } from "@/lib/calc";
import { formatDirtyCash } from "./rarityStyles";

interface SummaryCardsProps {
  plan: CalculationResult;
  includePurchasePrice: boolean;
}

export function SummaryCards({
  plan,
  includePurchasePrice,
}: SummaryCardsProps) {
  const effectivePurchaseTotal = includePurchasePrice ? plan.purchaseTotal : 0;

  return (
    <section className="space-y-4">
      {plan.unavailablePriceWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/50 bg-amber-950/30 px-4 py-3 text-sm font-medium text-amber-200"
        >
          Warning: {plan.unavailablePriceWarning}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5">
          <div className="text-xs font-medium text-zinc-400">Unlock cost</div>
          <div className="mt-1.5 font-mono text-base font-bold text-zinc-100 sm:text-lg">
            {formatDirtyCash(plan.unlockTotal)}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5">
          <div className="text-xs font-medium text-zinc-400">Item price</div>
          <div className="mt-1.5 font-mono text-base font-bold text-zinc-100 sm:text-lg">
            {formatDirtyCash(effectivePurchaseTotal)}
          </div>
        </div>

        <div className="rounded-xl border border-red-500/40 bg-zinc-900/90 p-5">
          <div className="text-xs font-medium text-red-300">
            Total Dirty Cash
          </div>
          <div className="mt-1.5 font-mono text-base font-bold text-white sm:text-lg">
            {formatDirtyCash(plan.grandTotal)}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5">
          <div className="text-xs font-medium text-zinc-400">Unlocks</div>
          <div className="mt-1.5 font-mono text-base font-bold text-zinc-100 sm:text-lg">
            {plan.unlockCount}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5">
          <div className="text-xs font-medium text-zinc-400">
            District level
          </div>
          <div className="mt-1.5 font-mono text-base font-bold text-zinc-100 sm:text-lg">
            {plan.requiredDistrictLevel !== null
              ? `Level ${plan.requiredDistrictLevel}`
              : "None"}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5">
          <div className="text-xs font-medium text-zinc-400">Jail</div>
          <div className="mt-1.5 font-mono text-base font-bold text-zinc-100 sm:text-lg">
            {plan.requiredJailYears !== null
              ? `${plan.requiredJailYears.toLocaleString("en-US")} yrs`
              : "None"}
          </div>
        </div>
      </div>
    </section>
  );
}
