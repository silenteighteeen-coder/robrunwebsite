import type { TargetBreakdown } from "@/lib/calc";
import { formatDirtyCash, RARITY_STYLES } from "./rarityStyles";

interface TargetsBarProps {
  targetBreakdowns: TargetBreakdown[];
  includePurchasePrice: boolean;
  onToggleIncludePurchasePrice: (value: boolean) => void;
  onChangeQuantity: (id: string, quantity: number) => void;
  onRemoveTarget: (id: string) => void;
  onClearAll: () => void;
}

export function TargetsBar({
  targetBreakdowns,
  includePurchasePrice,
  onToggleIncludePurchasePrice,
  onChangeQuantity,
  onRemoveTarget,
  onClearAll,
}: TargetsBarProps) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-zinc-100">
          My Targets ({targetBreakdowns.length})
        </h2>

        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-300">
            <input
              type="checkbox"
              checked={includePurchasePrice}
              onChange={(e) => onToggleIncludePurchasePrice(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-red-600"
            />
            <span>Include item purchase price</span>
          </label>

          {targetBreakdowns.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-red-500/60 hover:bg-red-950/40 hover:text-red-200"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {targetBreakdowns.length === 0 ? (
        <p className="text-sm text-zinc-400">No targets yet</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {targetBreakdowns.map(
            ({ item, quantity, effectiveBasePrice, usesFamilyPrice }) => (
              <div
                key={item.id}
                className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-medium text-zinc-100"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${RARITY_STYLES[item.rarity].dot}`}
                />
                <span>
                  {item.rarity} {item.name}
                </span>
                <span className="text-zinc-400">({item.category})</span>

                {effectiveBasePrice === null ? (
                  <span className="rounded border border-amber-700/50 bg-amber-950/70 px-1.5 py-0.5 text-[11px] text-amber-300">
                    Price unavailable
                  </span>
                ) : usesFamilyPrice ? (
                  <span className="text-[11px] text-zinc-400">
                    ({formatDirtyCash(effectiveBasePrice)} · Price of the Mk1
                    weapon)
                  </span>
                ) : null}

                <div className="inline-flex items-center rounded border border-zinc-800 bg-zinc-900">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeQuantity(item.id, Math.max(1, quantity - 1))
                    }
                    aria-label={`Decrease quantity for ${item.name}`}
                    className="px-2 py-1 text-zinc-400 hover:text-white disabled:opacity-40"
                    disabled={quantity <= 1}
                  >
                    −
                  </button>
                  <span className="min-w-6 px-1 text-center font-mono text-[11px] text-zinc-200">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(item.id, quantity + 1)}
                    aria-label={`Increase quantity for ${item.name}`}
                    className="px-2 py-1 text-zinc-400 hover:text-white"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveTarget(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="ml-0.5 rounded px-1.5 py-0.5 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-red-400"
                >
                  ×
                </button>
              </div>
            ),
          )}
        </div>
      )}
    </section>
  );
}
