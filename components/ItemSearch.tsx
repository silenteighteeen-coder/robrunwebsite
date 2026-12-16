"use client";

import { useMemo, useState } from "react";
import { resolveEffectivePurchase } from "@/lib/calc";
import type { Item } from "@/lib/types";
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

  const targetSet = useMemo(() => new Set(targetIds), [targetIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.rarity.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        `${item.rarity} ${item.name}`.toLowerCase().includes(q)
      );
    });
  }, [items, query, selectedCategory]);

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

        <div className="slim-scrollbar h-[480px] overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/80 p-2">
          {filtered.length === 0 ? (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-zinc-400">
              No items match &ldquo;{query}&rdquo;.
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
