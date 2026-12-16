import {
  RENT_MODE,
  RENT_PRICES,
  type RentMode,
  type RentTier,
} from "../data/rent.ts";
import type { BaseTier, Item } from "./types.ts";

/**
 * Assumption: Base tier maps to the base's district level.
 * Change these values here if the game rules or your base mapping changes.
 */
export const BASE_TIER_DISTRICT_LEVEL: Record<BaseTier, number> = {
  none: 0,
  T1: 1,
  T2: 2,
  T3: 3,
};

export const OWNED_RENT_TIERS: Record<BaseTier, readonly RentTier[]> = {
  none: [],
  T1: [1],
  T2: [1, 2],
  T3: [1, 2, 3],
};

export const AUTO_OWNED_BY_BASE_TIER: Record<BaseTier, readonly string[]> = {
  none: [],
  T1: ["uncommon-land-plot-title"],
  T2: ["uncommon-land-plot-title", "epic-land-plot-title"],
  T3: [
    "uncommon-land-plot-title",
    "epic-land-plot-title",
    "legendary-land-plot-title",
  ],
};

export interface UnlockStep {
  item: Item;
  cost: number;
  belongsToTargets: string[];
}

export interface TargetBreakdown {
  item: Item;
  quantity: number;
  chainUnlockCost: number;
  effectiveBasePrice: number | null;
  purchaseSourceItem: Item | null;
  usesFamilyPrice: boolean;
}

export interface RentLine {
  tier: RentTier;
  price: number | null;
  owned: boolean;
  unavailable: boolean;
}

export interface CalculationOptions {
  quantities?: Record<string, number>;
  includePurchasePrice?: boolean;
  rentPrices?: Record<RentTier, number | null>;
  rentMode?: RentMode;
}

export interface CalculationResult {
  steps: UnlockStep[];
  autoOwnedIds: string[];
  unlockTotal: number;
  purchaseTotal: number;
  rentTotal: number;
  grandTotal: number;
  totalDirtyCash: number;
  unlockCount: number;
  requiredDistrictLevel: number | null;
  requiredJailYears: number | null;
  rentLines: RentLine[];
  unavailableRentTiers: RentTier[];
  rentWarning: string | null;
  unavailablePriceItems: Item[];
  unavailablePriceWarning: string | null;
  targetBreakdowns: TargetBreakdown[];
  loopDetected: boolean;
  missingTargetIds: string[];
}

function walkChain(
  startId: string,
  itemMap: Map<string, Item>,
): { chain: Item[]; loopDetected: boolean } {
  const reversed: Item[] = [];
  const visited = new Set<string>();
  let currentId: string | null = startId;
  let loopDetected = false;

  while (currentId !== null) {
    if (visited.has(currentId)) {
      loopDetected = true;
      break;
    }
    visited.add(currentId);

    const item = itemMap.get(currentId);
    if (!item) {
      break;
    }
    reversed.push(item);
    currentId = item.requires;
  }

  return { chain: reversed.reverse(), loopDetected };
}

export function resolveEffectivePurchase(
  item: Item,
  itemMap: Map<string, Item>,
): {
  effectiveBasePrice: number | null;
  purchaseSourceItem: Item | null;
  usesFamilyPrice: boolean;
} {
  if (item.purchaseFromId) {
    const source = itemMap.get(item.purchaseFromId) ?? null;
    return {
      effectiveBasePrice: source ? source.basePrice : null,
      purchaseSourceItem: source,
      usesFamilyPrice: true,
    };
  }
  return {
    effectiveBasePrice: item.basePrice,
    purchaseSourceItem: item,
    usesFamilyPrice: false,
  };
}

export function calculatePlan(
  items: Item[],
  targetIds: string[],
  ownedIds: Set<string> | string[],
  baseTier: BaseTier,
  options: CalculationOptions = {},
): CalculationResult {
  const {
    quantities = {},
    includePurchasePrice = true,
    rentPrices = RENT_PRICES,
    rentMode = RENT_MODE,
  } = options;

  const itemMap = new Map<string, Item>();
  for (const item of items) {
    itemMap.set(item.id, item);
  }

  let loopDetected = false;
  const missingTargetIds: string[] = [];

  // Expand owned items (user-toggled + base-tier auto-owned) to include all
  // of their prerequisites.
  const autoOwnedIds = AUTO_OWNED_BY_BASE_TIER[baseTier].filter((id) =>
    itemMap.has(id),
  );
  const autoOwnedSet = new Set(autoOwnedIds);
  const effectivelyOwned = new Set<string>();
  for (const ownedId of [...ownedIds, ...autoOwnedIds]) {
    if (!itemMap.has(ownedId)) continue;
    const { chain, loopDetected: ownedLoop } = walkChain(ownedId, itemMap);
    if (ownedLoop) loopDetected = true;
    for (const item of chain) {
      effectivelyOwned.add(item.id);
    }
  }

  const orderedIds: string[] = [];
  const stepTargets = new Map<string, Set<string>>();
  const targetBreakdowns: TargetBreakdown[] = [];

  const purchaseBySource = new Map<
    string,
    { unitPrice: number; quantity: number }
  >();
  const unavailablePriceItems: Item[] = [];
  const unavailableSeen = new Set<string>();

  let maxTargetDistrictLevel = 0;

  for (const targetId of targetIds) {
    const targetItem = itemMap.get(targetId);
    if (!targetItem) {
      missingTargetIds.push(targetId);
      continue;
    }

    if (targetItem.districtLevel !== null) {
      maxTargetDistrictLevel = Math.max(
        maxTargetDistrictLevel,
        targetItem.districtLevel,
      );
    }

    const { chain, loopDetected: targetLoop } = walkChain(targetId, itemMap);
    if (targetLoop) loopDetected = true;

    let chainUnlockCost = 0;
    for (const item of chain) {
      if (effectivelyOwned.has(item.id)) {
        continue;
      }
      chainUnlockCost += item.cost;

      let targets = stepTargets.get(item.id);
      if (!targets) {
        targets = new Set<string>();
        stepTargets.set(item.id, targets);
        orderedIds.push(item.id);
      }
      targets.add(targetId);
    }

    const rawQty = quantities[targetId];
    const quantity =
      typeof rawQty === "number" && Number.isFinite(rawQty) && rawQty >= 1
        ? Math.floor(rawQty)
        : 1;

    const isAutoOwnedTarget = autoOwnedSet.has(targetItem.id);
    const { effectiveBasePrice, purchaseSourceItem, usesFamilyPrice } =
      resolveEffectivePurchase(targetItem, itemMap);

    targetBreakdowns.push({
      item: targetItem,
      quantity,
      chainUnlockCost,
      effectiveBasePrice: isAutoOwnedTarget ? 0 : effectiveBasePrice,
      purchaseSourceItem,
      usesFamilyPrice,
    });

    if (isAutoOwnedTarget) {
      // Auto-owned target contributes $0 for both shipment and item price.
    } else if (effectiveBasePrice === null) {
      if (!unavailableSeen.has(targetItem.id)) {
        unavailableSeen.add(targetItem.id);
        unavailablePriceItems.push(targetItem);
      }
    } else {
      const sourceId = purchaseSourceItem?.id ?? targetItem.id;
      const existing = purchaseBySource.get(sourceId);
      if (!existing) {
        purchaseBySource.set(sourceId, {
          unitPrice: effectiveBasePrice,
          quantity,
        });
      } else {
        existing.quantity = Math.max(existing.quantity, quantity);
      }
    }
  }

  const steps: UnlockStep[] = orderedIds.map((id) => {
    const item = itemMap.get(id)!;
    return {
      item,
      cost: item.cost,
      belongsToTargets: Array.from(stepTargets.get(id) ?? []),
    };
  });

  let unlockTotal = 0;
  let requiredDistrictLevel: number | null = null;
  let requiredJailYears: number | null = null;

  for (const step of steps) {
    unlockTotal += step.cost;
    if (step.item.districtLevel !== null) {
      requiredDistrictLevel =
        requiredDistrictLevel === null
          ? step.item.districtLevel
          : Math.max(requiredDistrictLevel, step.item.districtLevel);
    }
    if (step.item.jailYears !== null) {
      requiredJailYears =
        requiredJailYears === null
          ? step.item.jailYears
          : Math.max(requiredJailYears, step.item.jailYears);
    }
  }

  let purchaseTotal = 0;
  for (const entry of purchaseBySource.values()) {
    purchaseTotal += entry.unitPrice * entry.quantity;
  }

  // Rent removed: always $0, no rent rows, no rent warnings.
  const neededTier = Math.max(requiredDistrictLevel ?? 0, maxTargetDistrictLevel);
  const rentLines: RentLine[] = [];
  const unavailableRentTiers: RentTier[] = [];
  const rentTotal = 0;

  const effectivePurchaseTotal = includePurchasePrice ? purchaseTotal : 0;
  const grandTotal = unlockTotal + effectivePurchaseTotal;

  const unavailablePriceWarning =
    includePurchasePrice && unavailablePriceItems.length > 0
      ? `Item purchase price unavailable for: ${unavailablePriceItems
          .map((i) => `${i.rarity} ${i.name}`)
          .join(", ")} (excluded from item price total)`
      : null;

  return {
    steps,
    autoOwnedIds,
    unlockTotal,
    purchaseTotal,
    rentTotal,
    grandTotal,
    totalDirtyCash: grandTotal,
    unlockCount: steps.length,
    requiredDistrictLevel: neededTier > 0 ? neededTier : requiredDistrictLevel,
    requiredJailYears,
    rentLines,
    unavailableRentTiers,
    rentWarning: null,
    unavailablePriceItems,
    unavailablePriceWarning,
    targetBreakdowns,
    loopDetected,
    missingTargetIds,
  };
}

export function calculateSellingPrice(
  totalDirtyCash: number,
  pricePerMillion: number,
): number {
  const safeCash =
    Number.isFinite(totalDirtyCash) && totalDirtyCash > 0 ? totalDirtyCash : 0;
  const safeRate =
    Number.isFinite(pricePerMillion) && pricePerMillion > 0
      ? pricePerMillion
      : 0;
  return Number(((safeCash * safeRate) / 1_000_000).toFixed(6));
}
