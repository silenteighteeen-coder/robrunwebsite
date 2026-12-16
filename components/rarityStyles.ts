import type { RentTier } from "@/data/rent";
import type { Rarity } from "@/lib/types";

export const RARITY_STYLES: Record<
  Rarity,
  { badge: string; tile: string; dot: string }
> = {
  Common: {
    badge: "bg-zinc-800 text-zinc-300 border-zinc-700",
    tile: "bg-zinc-800/80 text-zinc-200 border-zinc-700",
    dot: "bg-zinc-400",
  },
  Uncommon: {
    badge: "bg-emerald-950/80 text-emerald-300 border-emerald-800/80",
    tile: "bg-emerald-950/70 text-emerald-300 border-emerald-700/70",
    dot: "bg-emerald-400",
  },
  Epic: {
    badge: "bg-purple-950/80 text-purple-300 border-purple-800/80",
    tile: "bg-purple-950/70 text-purple-300 border-purple-700/70",
    dot: "bg-purple-400",
  },
  Legendary: {
    badge: "bg-amber-950/80 text-amber-300 border-amber-700/80",
    tile: "bg-amber-950/70 text-amber-300 border-amber-600/70",
    dot: "bg-amber-400",
  },
  Exotic: {
    badge: "bg-red-950/80 text-red-300 border-red-700/80",
    tile: "bg-red-950/70 text-red-300 border-red-600/70",
    dot: "bg-red-500",
  },
};

export function formatDirtyCash(amount: number): string {
  if (amount === 0) return "$0";
  return `$${amount.toLocaleString("en-US")}`;
}

export function formatPrice(amount: number): string {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })}`;
}

export function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function formatIncompleteRentSuffix(tiers: RentTier[]): string | null {
  if (tiers.length === 0) return null;
  const labels = tiers.map((t) => `T${t}`).join(", ");
  return `+ ${labels} rent (price not set)`;
}
