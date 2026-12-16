"use client";

import { useEffect, useMemo, useState } from "react";
import { calculatePlan, calculateSellingPrice } from "@/lib/calc";
import type { BaseTier, Item } from "@/lib/types";
import { BaseSelector } from "./BaseSelector";
import { ItemSearch } from "./ItemSearch";
import { PlannerList } from "./PlannerList";
import { RateSection } from "./RateSection";
import { formatDirtyCash, formatPrice } from "./rarityStyles";
import { SummaryCards } from "./SummaryCards";
import { TargetsBar } from "./TargetsBar";

const STORAGE_KEY = "rob-run-calc-state-v3";

interface SavedState {
  targetIds: string[];
  ownedIds: string[];
  baseTier: BaseTier;
  rateInput: string;
  quantities: Record<string, number>;
  includePurchasePrice: boolean;
}

interface RobRunCalculatorProps {
  items: Item[];
}

export function RobRunCalculator({ items }: RobRunCalculatorProps) {
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [baseTier, setBaseTier] = useState<BaseTier>("none");
  const [rateInput, setRateInput] = useState<string>("3");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [includePurchasePrice, setIncludePurchasePrice] = useState<boolean>(true);
  const [hydrated, setHydrated] = useState(false);

  // Load saved selections after mount to avoid SSR/hydration mismatches
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedState>;
        if (Array.isArray(parsed.targetIds)) {
          setTargetIds(parsed.targetIds.filter((id) => typeof id === "string"));
        }
        if (Array.isArray(parsed.ownedIds)) {
          setOwnedIds(parsed.ownedIds.filter((id) => typeof id === "string"));
        }
        if (
          parsed.baseTier === "none" ||
          parsed.baseTier === "T1" ||
          parsed.baseTier === "T2" ||
          parsed.baseTier === "T3"
        ) {
          setBaseTier(parsed.baseTier);
        }
        if (typeof parsed.rateInput === "string") {
          setRateInput(parsed.rateInput);
        }
        if (
          parsed.quantities &&
          typeof parsed.quantities === "object" &&
          !Array.isArray(parsed.quantities)
        ) {
          const cleanQty: Record<string, number> = {};
          for (const [k, v] of Object.entries(parsed.quantities)) {
            if (typeof v === "number" && Number.isFinite(v) && v >= 1) {
              cleanQty[k] = Math.floor(v);
            }
          }
          setQuantities(cleanQty);
        }
        if (typeof parsed.includePurchasePrice === "boolean") {
          setIncludePurchasePrice(parsed.includePurchasePrice);
        }
      }
    } catch {
      // Ignore malformed localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const state: SavedState = {
        targetIds,
        ownedIds,
        baseTier,
        rateInput,
        quantities,
        includePurchasePrice,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [
    hydrated,
    targetIds,
    ownedIds,
    baseTier,
    rateInput,
    quantities,
    includePurchasePrice,
  ]);

  const itemMap = useMemo(() => {
    const map = new Map<string, Item>();
    for (const item of items) {
      map.set(item.id, item);
    }
    return map;
  }, [items]);

  const targetSet = useMemo(() => new Set(targetIds), [targetIds]);
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);

  // Full chain (without owned or base auto-owned filters) keeps all steps
  // visible in the planner so owned/auto-owned rows render struck through.
  const fullPlan = useMemo(
    () =>
      calculatePlan(items, targetIds, [], "none", {
        quantities,
        includePurchasePrice,
      }),
    [items, targetIds, quantities, includePurchasePrice],
  );

  const actualPlan = useMemo(
    () =>
      calculatePlan(items, targetIds, ownedIds, baseTier, {
        quantities,
        includePurchasePrice,
      }),
    [items, targetIds, ownedIds, baseTier, quantities, includePurchasePrice],
  );

  const remainingStepIds = useMemo(
    () => new Set(actualPlan.steps.map((s) => s.item.id)),
    [actualPlan.steps],
  );

  const autoOwnedSet = useMemo(
    () => new Set(actualPlan.autoOwnedIds),
    [actualPlan.autoOwnedIds],
  );

  const parsedRate = useMemo(() => {
    const num = Number.parseFloat(rateInput);
    if (!Number.isFinite(num) || num < 0) return 0;
    return num;
  }, [rateInput]);

  const totalPrice = useMemo(
    () => calculateSellingPrice(actualPlan.grandTotal, parsedRate),
    [actualPlan.grandTotal, parsedRate],
  );

  function handleToggleTarget(id: string) {
    setTargetIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id],
    );
  }

  function handleRemoveTarget(id: string) {
    setTargetIds((prev) => prev.filter((itemId) => itemId !== id));
  }

  function handleClearTargets() {
    setTargetIds([]);
  }

  function handleChangeQuantity(id: string, quantity: number) {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(1, Math.floor(quantity)),
    }));
  }

  function handleToggleOwned(id: string) {
    setOwnedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleCopySummary() {
    const baseLabel = baseTier === "none" ? "No base" : baseTier;
    const targetsLabel =
      actualPlan.targetBreakdowns.length > 0
        ? actualPlan.targetBreakdowns
            .map((t) =>
              t.quantity > 1
                ? `${t.item.rarity} ${t.item.name} x${t.quantity}`
                : `${t.item.rarity} ${t.item.name}`,
            )
            .join(", ")
        : "None";

    const effectivePurchaseTotal = includePurchasePrice
      ? actualPlan.purchaseTotal
      : 0;

    const lines = [
      `Base: ${baseLabel}`,
      `Targets: ${targetsLabel}`,
      `Unlock Cost: ${formatDirtyCash(actualPlan.unlockTotal)}`,
      `Item Price: ${formatDirtyCash(effectivePurchaseTotal)}`,
      `Total Dirty Cash: ${formatDirtyCash(actualPlan.grandTotal)}`,
      `Rate: ${formatPrice(parsedRate)} / 1M`,
      `Total Price: ${formatPrice(totalPrice)}`,
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-8 lg:px-10">
      <header className="flex items-center justify-between border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            ROB RUN <span className="text-red-500">Calculator</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Unlock chain planner &amp; dirty cash converter
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-8">
        <BaseSelector value={baseTier} onChange={setBaseTier} />

        <ItemSearch
          items={items}
          itemMap={itemMap}
          targetIds={targetIds}
          onToggleTarget={handleToggleTarget}
        />

        <TargetsBar
          targetBreakdowns={actualPlan.targetBreakdowns}
          includePurchasePrice={includePurchasePrice}
          onToggleIncludePurchasePrice={setIncludePurchasePrice}
          onChangeQuantity={handleChangeQuantity}
          onRemoveTarget={handleRemoveTarget}
          onClearAll={handleClearTargets}
        />

        <PlannerList
          fullSteps={fullPlan.steps}
          itemMap={itemMap}
          remainingStepIds={remainingStepIds}
          targetIds={targetSet}
          ownedIds={ownedSet}
          autoOwnedIds={autoOwnedSet}
          quantities={quantities}
          includePurchasePrice={includePurchasePrice}
          unlockTotal={actualPlan.unlockTotal}
          purchaseTotal={actualPlan.purchaseTotal}
          grandTotal={actualPlan.grandTotal}
          onToggleOwned={handleToggleOwned}
          onRemoveTarget={handleRemoveTarget}
        />

        <SummaryCards
          plan={actualPlan}
          includePurchasePrice={includePurchasePrice}
        />

        <RateSection
          grandTotal={actualPlan.grandTotal}
          rateInput={rateInput}
          parsedRate={parsedRate}
          totalPrice={totalPrice}
          onRateChange={setRateInput}
          onCopySummary={handleCopySummary}
        />
      </main>

      <footer className="border-t border-zinc-800/80 pt-5 text-center text-xs text-zinc-400">
        Data collected from the ROB RUN community wiki
      </footer>
    </div>
  );
}
