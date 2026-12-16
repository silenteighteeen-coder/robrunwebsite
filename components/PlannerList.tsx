import { resolveEffectivePurchase, type UnlockStep } from "@/lib/calc";
import type { Item } from "@/lib/types";
import { ItemTile } from "./ItemTile";
import { RarityBadge } from "./RarityBadge";
import { formatDirtyCash } from "./rarityStyles";

interface PlannerListProps {
  fullSteps: UnlockStep[];
  itemMap: Map<string, Item>;
  remainingStepIds: Set<string>;
  targetIds: Set<string>;
  ownedIds: Set<string>;
  autoOwnedIds: Set<string>;
  quantities: Record<string, number>;
  includePurchasePrice: boolean;
  unlockTotal: number;
  purchaseTotal: number;
  grandTotal: number;
  onToggleOwned: (id: string) => void;
  onRemoveTarget: (id: string) => void;
}

export function PlannerList({
  fullSteps,
  itemMap,
  remainingStepIds,
  targetIds,
  ownedIds,
  autoOwnedIds,
  quantities,
  includePurchasePrice,
  unlockTotal,
  purchaseTotal,
  grandTotal,
  onToggleOwned,
  onRemoveTarget,
}: PlannerListProps) {
  const effectiveItemTotal = includePurchasePrice ? purchaseTotal : 0;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-zinc-100">
          Unlock Planner
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Ordered prerequisites first. Click any row you already own to mark its
          shipment unlock as free.
        </p>
      </div>

      {fullSteps.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 p-8 text-center text-sm text-zinc-400">
          Add one or more targets above to see the full unlock chain.
        </div>
      ) : (
        <>
          <ol className="divide-y divide-zinc-800/80 rounded-lg border border-zinc-800 bg-zinc-950/80">
            {fullSteps.map((step, index) => {
              const { item } = step;
              const isTarget = targetIds.has(item.id);
              const isRemaining = remainingStepIds.has(item.id);
              const isAutoOwned = autoOwnedIds.has(item.id);
              const isDirectlyOwned = ownedIds.has(item.id);
              const isFreeByPrereq =
                !isRemaining && !isDirectlyOwned && !isAutoOwned;

              const { effectiveBasePrice, usesFamilyPrice } =
                resolveEffectivePurchase(item, itemMap);
              const qty = isTarget ? Math.max(1, quantities[item.id] ?? 1) : 1;

              return (
                <li
                  key={item.id}
                  role={isAutoOwned ? undefined : "button"}
                  tabIndex={isAutoOwned ? undefined : 0}
                  aria-pressed={
                    isAutoOwned ? undefined : isDirectlyOwned || isFreeByPrereq
                  }
                  onClick={
                    isAutoOwned ? undefined : () => onToggleOwned(item.id)
                  }
                  onKeyDown={
                    isAutoOwned
                      ? undefined
                      : (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onToggleOwned(item.id);
                          }
                        }
                  }
                  className={`flex flex-col gap-3 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    !isRemaining ? "bg-zinc-950/40" : ""
                  } ${
                    isAutoOwned
                      ? ""
                      : "cursor-pointer hover:bg-zinc-900/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 font-mono text-xs font-semibold text-zinc-300">
                      {index + 1}
                    </span>

                    <ItemTile item={item} size="md" />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            !isRemaining
                              ? "text-zinc-400 line-through"
                              : "text-zinc-100"
                          }`}
                        >
                          {item.name}
                        </span>
                        <RarityBadge rarity={item.rarity} />
                        {isAutoOwned && (
                          <span className="rounded border border-emerald-600/60 bg-emerald-950/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                            Owned
                          </span>
                        )}
                        {isTarget && (
                          <span className="rounded border border-red-500/40 bg-red-600/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-300">
                            target
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                        <span>{item.category}</span>
                        {item.districtLevel !== null && (
                          <>
                            <span aria-hidden="true">•</span>
                            <span>District Lv {item.districtLevel}</span>
                          </>
                        )}
                        {item.jailYears !== null && (
                          <>
                            <span aria-hidden="true">•</span>
                            <span>
                              {item.jailYears.toLocaleString("en-US")} yrs jail
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                    <div className="space-y-1 text-left font-mono text-xs sm:text-right">
                      <div
                        className={
                          !isRemaining
                            ? "text-zinc-500 line-through"
                            : "text-zinc-200"
                        }
                      >
                        Shipment {formatDirtyCash(step.cost)}
                      </div>

                      {effectiveBasePrice === null ? (
                        <div className="text-amber-400">
                          Item price unavailable
                        </div>
                      ) : isAutoOwned ? (
                        <div className="text-zinc-500 line-through">
                          Item {formatDirtyCash(effectiveBasePrice)}
                        </div>
                      ) : isTarget && includePurchasePrice ? (
                        <div className="font-semibold text-red-300">
                          {qty > 1
                            ? `Item ${formatDirtyCash(effectiveBasePrice)} × ${qty} = ${formatDirtyCash(effectiveBasePrice * qty)}`
                            : `Item ${formatDirtyCash(effectiveBasePrice)}`}
                          {usesFamilyPrice ? " (price of Mk1 weapon)" : ""}
                        </div>
                      ) : (
                        <div
                          className="text-zinc-400"
                          title={
                            isTarget
                              ? "Item purchase price toggle is off"
                              : "Prerequisites only need the shipment unlocked, you don't buy these items"
                          }
                        >
                          Item {formatDirtyCash(effectiveBasePrice)} (not
                          charged)
                        </div>
                      )}
                    </div>

                    {isAutoOwned ? (
                      <span className="shrink-0 rounded-lg border border-emerald-600/60 bg-emerald-950/70 px-3 py-1.5 text-xs font-medium text-emerald-300">
                        Owned
                      </span>
                    ) : (
                      <span
                        title={
                          isFreeByPrereq
                            ? "Included for free because a later item is owned"
                            : "Click row to toggle whether you already own this item"
                        }
                        className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isDirectlyOwned
                            ? "border-emerald-600/70 bg-emerald-950/70 text-emerald-300"
                            : isFreeByPrereq
                              ? "border-emerald-800/50 bg-emerald-950/30 text-emerald-400/80"
                              : "border-zinc-700 bg-zinc-900 text-zinc-300"
                        }`}
                      >
                        {isDirectlyOwned
                          ? "Owned"
                          : isFreeByPrereq
                            ? "Owned (prereq)"
                            : "Owned?"}
                      </span>
                    )}

                    {isTarget ? (
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        title="Remove"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveTarget(item.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                          }
                        }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-base leading-none text-zinc-400 transition-colors hover:bg-red-950/60 hover:text-red-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70"
                      >
                        ×
                      </button>
                    ) : (
                      <span aria-hidden="true" className="h-7 w-7 shrink-0" />
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-4 py-3 font-mono text-xs text-zinc-300">
            <span>Shipments {formatDirtyCash(unlockTotal)}</span>
            <span className="text-zinc-500">+</span>
            <span>Item price {formatDirtyCash(effectiveItemTotal)}</span>
            <span className="text-zinc-500">=</span>
            <span className="text-sm font-bold text-white">
              {formatDirtyCash(grandTotal)}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
