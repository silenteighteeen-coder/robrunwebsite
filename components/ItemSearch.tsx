"use client";

import { useMemo, useState } from "react";
import { resolveEffectivePurchase } from "@/lib/calc";
import type { Item, Rarity } from "@/lib/types";
import { ItemTile } from "./ItemTile";
import { RarityBadge } from "./RarityBadge";
import { formatDirtyCash } from "./rarityStyles";

const CATEGORIES = [
  "All",
  "Weapons",
  "Vehicles",
  "CarUpgrades",
  "Armors",
  "BaseItems",
  "Medicine",
  "Tools",
  "Grenades",
  "PoliceItems",
] as const;

const RARITIES: readonly Rarity[] = [
  "Common",
  "Uncommon",
  "Epic",
  "Legendary",
  "Exotic",
];

const RARITY_PILL_STYLES: Record<
  Rarity,
  { unchecked: string; checked: string; checkbox: string }
> = {
  Common: {
    unchecked:
      "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200",
    checked:
      "border-zinc-400 bg-zinc-800/70 text-zinc-100 shadow-[0_0_16px_-4px_rgba(161,161,170,0.45)]",
    checkbox: "accent-zinc-400",
  },
  Uncommon: {
    unchecked:
      "border-zinc-800 bg-zinc-950 text-emerald-400/80 hover:border-emerald-800/80 hover:text-emerald-300",
    checked:
      "border-emerald-500 bg-emerald-950/40 text-emerald-200 shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)]",
    checkbox: "accent-emerald-500",
  },
  Epic: {
    unchecked:
      "border-zinc-800 bg-zinc-950 text-purple-400/80 hover:border-purple-800/80 hover:text-purple-300",
    checked:
      "border-purple-500 bg-purple-950/40 text-purple-200 shadow-[0_0_16px_-4px_rgba(168,85,247,0.45)]",
    checkbox: "accent-purple-500",
  },
  Legendary: {
    unchecked:
      "border-zinc-800 bg-zinc-950 text-amber-400/80 hover:border-amber-800/80 hover:text-amber-300",
    checked:
      "border-amber-500 bg-amber-950/40 text-amber-200 shadow-[0_0_16px_-4px_rgba(245,158,11,0.45)]",
    checkbox: "accent-amber-500",
  },
  Exotic: {
    unchecked:
      "border-zinc-800 bg-zinc-950 text-red-400/80 hover:border-red-800/80 hover:text-red-300",
    checked:
      "border-red-500 bg-red-950/40 text-red-200 shadow-[0_0_16px_-4px_rgba(239,68,68,0.45)]",
    checkbox: "accent-red-500",
  },
};

interface ItemSearchProps {
  items: Item[];
  itemMap: Map<string, Item>;
  targetIds: string[];
  onToggleTarget: (id: string) => void;
}

export function ItemSearch({
  items,
  itemMap,
  targetIds,
  onToggleTarget,
}: ItemSearchProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedRarities, setSelectedRarities] = useState<Rarity[]>([]);

  const targetSet = useMemo(() => new Set(targetIds), [targetIds]);
  const selectedRaritySet = useMemo(
    () => new Set(selectedRarities.map((r) => r.toLowerCase())),
    [selectedRarities],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (selectedRaritySet.size > 0) {
        const itemRarity = String(item.rarity ?? "").trim().toLowerCase();
        if (!selectedRaritySet.has(itemRarity)) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.rarity.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        `${item.rarity} ${item.name}`.toLowerCase().includes(q)
      );
    });
  }, [items, query, selectedCategory, selectedRaritySet]);

  function handleToggleRarity(rarity: Rarity) {
    setSelectedRarities((prev) =>
      prev.includes(rarity)
        ? prev.filter((r) => r !== rarity)
        : [...prev, rarity],
    );
  }

  function handleClearAllFilters() {
    setQuery("");
    setSelectedCategory("All");
    setSelectedRarities([]);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && filtered.length > 0) {
      e.preventDefault();
      onToggleTarget(filtered[0].id);
    }
  }

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 sm:p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-zinc-100">
            Search &amp; Add Items
          </h2>
          <span className="text-xs font-medium text-zinc-400">
            {filtered.length} {filtered.length === 1 ? "item" : "items"}
          </span>
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search by name, rarity, or category (press Enter to toggle first)..."
          aria-label="Search items"
          className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-red-500 focus:ring-1 focus:ring-red-500"
        />

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-red-500 bg-red-600/20 text-red-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Filter by rarity"
          className="flex flex-wrap items-center gap-2"
        >
          {RARITIES.map((rarity) => {
            const checked = selectedRarities.includes(rarity);
            const pillStyle = RARITY_PILL_STYLES[rarity];
            return (
              <label
                key={rarity}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all focus-within:ring-2 focus-within:ring-red-500/70 ${
                  checked ? pillStyle.checked : pillStyle.unchecked
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleToggleRarity(rarity)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleToggleRarity(rarity);
                    }
                  }}
                  className={`h-3.5 w-3.5 cursor-pointer rounded border-zinc-600 bg-zinc-900 ${pillStyle.checkbox}`}
                />
                <span>{rarity}</span>
              </label>
            );
          })}

          {selectedRarities.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedRarities([])}
              className="ml-1 text-xs font-medium text-zinc-400 underline underline-offset-2 transition-colors hover:text-zinc-100"
            >
              Clear
            </button>
          )}
        </div>

        <div className="slim-scrollbar h-[480px] overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/80 p-2">
          {filtered.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-zinc-400">
              <p>No items match these filters</p>
              <button
                type="button"
                onClick={handleClearAllFilters}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-red-500/60 hover:text-white"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {filtered.map((item) => {
                const isAdded = targetSet.has(item.id);
                const { effectiveBasePrice, usesFamilyPrice } =
                  resolveEffectivePurchase(item, itemMap);

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isAdded}
                    onClick={() => onToggleTarget(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onToggleTarget(item.id);
                      }
                    }}
                    className={`flex min-h-[72px] cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-4 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/70 ${
                      isAdded
                        ? "border-red-500 bg-red-950/25 shadow-[0_0_20px_-4px_rgba(239,68,68,0.45)]"
                        : "border-transparent hover:bg-zinc-900/70"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <ItemTile item={item} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-medium text-zinc-100">
                            {item.name}
                          </span>
                          <RarityBadge rarity={item.rarity} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                          <span>{item.category}</span>
                          <span aria-hidden="true">•</span>
                          <span className="font-mono text-zinc-300">
                            Shipment:{" "}
                            {item.cost === 0
                              ? "No cost"
                              : formatDirtyCash(item.cost)}
                          </span>
                          <span aria-hidden="true">•</span>
                          {effectiveBasePrice === null ? (
                            <span className="text-amber-400">
                              Price unavailable
                            </span>
                          ) : (
                            <span className="font-mono text-zinc-300">
                              Item: {formatDirtyCash(effectiveBasePrice)}
                              {usesFamilyPrice ? " (Mk1)" : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isAdded && (
                      <span className="shrink-0 rounded-full border border-red-500/40 bg-red-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-red-300">
                        Added
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
