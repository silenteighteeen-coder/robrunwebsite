import fs from "node:fs";
import path from "node:path";
import { RobRunCalculator } from "@/components/RobRunCalculator";
import type { Item } from "@/lib/types";

export default function HomePage() {
  const itemsPath = path.join(process.cwd(), "data", "items.json");
  const items: Item[] = JSON.parse(fs.readFileSync(itemsPath, "utf-8"));

  return <RobRunCalculator items={items} />;
}
