import type { Item } from "@/lib/types";
import { getInitials, RARITY_STYLES } from "./rarityStyles";

interface ItemTileProps {
  item: Item;
  size?: "sm" | "md";
}

export function ItemTile({ item, size = "md" }: ItemTileProps) {
  const sizeClass = size === "sm" ? "h-9 w-9 text-xs" : "h-10 w-10 text-xs";
  const style = RARITY_STYLES[item.rarity];

  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={`${item.rarity} ${item.name}`}
        className={`${sizeClass} shrink-0 rounded-lg border object-cover ${style.tile}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-lg border font-bold tracking-wider ${style.tile}`}
    >
      {getInitials(item.name)}
    </div>
  );
}
