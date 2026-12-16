import type { Rarity } from "@/lib/types";
import { RARITY_STYLES } from "./rarityStyles";

interface RarityBadgeProps {
  rarity: Rarity;
}

export function RarityBadge({ rarity }: RarityBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${RARITY_STYLES[rarity].badge}`}
    >
      {rarity}
    </span>
  );
}
