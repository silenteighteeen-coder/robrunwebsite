import fs from "node:fs";
import path from "node:path";
import type {
  DistrictLevelMismatch,
  DuplicateNameEntry,
  Item,
  JailCrossCheckMismatch,
  ParseReport,
  Rarity,
  TieBreakEntry,
  UnmatchedBaseRow,
  UnparsedLine,
  UnresolvedPrerequisite,
} from "./types.ts";

const VALID_RARITIES: readonly Rarity[] = [
  "Common",
  "Uncommon",
  "Epic",
  "Legendary",
  "Exotic",
];

const RARITY_ORDER: Record<Rarity, number> = {
  Common: 0,
  Uncommon: 1,
  Epic: 2,
  Legendary: 3,
  Exotic: 4,
};

/**
 * Explicit mapping from base-price raw files to item categories.
 */
export const BASE_PRICE_FILES: Record<string, string> = {
  "WeaponBasePrice.txt": "Weapons",
  "VehiclesBasePrice.txt": "Vehicles",
  "ArmorsBasePrice.txt": "Armors",
  "BaseItemsBasePrice.txt": "BaseItems",
  "CarUpgradesBasePrice.txt": "CarUpgrades",
  "GrenadesBasePrice.txt": "Grenades",
  "MedicineBasePrice.txt": "Medicine",
  "PoliceItemsBasePrice.txt": "PoliceItems",
  "ToolsBasePrice.txt": "Tools",
};

/**
 * Setting: Weapon Mk2 and Mk3 items inherit their purchase price from their
 * corresponding Mk1 weapon via purchaseFromId.
 */
export const WEAPON_MK_FAMILY_ENABLED = true;

const RARITY_PREFIX_RE = /^(Common|Uncommon|Epic|Legendary|Exotic)\s+(.+)$/i;
const COST_RE = /^\$([\d,]+)$/;
const AFTER_RE = /^after\s+(.+)$/i;
const DISTRICT_RE = /^level\s+(\d+)\s+district$/i;
const JAIL_RE = /^([\d,]+)\s+years?\s+in\s+jail$/i;
const JAIL_SECTION_DETAIL_RE =
  /^([\d,]+)\s+years?\s+of\s+jail\s+time,\s*(Common|Uncommon|Epic|Legendary|Exotic)$/i;
const BASE_NEEDS_DISTRICT_RE = /level\s+(\d+)\s+district/i;
const WEAPON_MK_SUFFIX_RE = /^(.+?)\s+Mk([23])$/i;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeRarity(raw: string): Rarity {
  const found = VALID_RARITIES.find(
    (r) => r.toLowerCase() === raw.toLowerCase(),
  );
  if (!found) {
    throw new Error(`Unexpected rarity: ${raw}`);
  }
  return found;
}

function parseNumberWithCommas(raw: string): number {
  return Number.parseInt(raw.replace(/,/g, ""), 10);
}

interface RawParsedItem {
  item: Item;
  afterRaw: string | null;
}

interface JailCrossCheckEntry {
  name: string;
  rarity: Rarity;
  jailYears: number;
}

interface BasePriceRow {
  lineNumber: number;
  name: string;
  districtLevel: number | null;
  basePrice: number;
}

function parseHeaderLine(
  line: string,
): { rarity: Rarity; name: string } | null {
  const match = line.match(RARITY_PREFIX_RE);
  if (!match) return null;
  return {
    rarity: normalizeRarity(match[1]),
    name: match[2].trim(),
  };
}

function parseDetailsLine(
  line: string,
  file: string,
  lineNumber: number,
  unparsedLines: UnparsedLine[],
): {
  cost: number | null;
  afterRaw: string | null;
  districtLevel: number | null;
  jailYears: number | null;
} {
  let cost: number | null = null;
  let afterRaw: string | null = null;
  let districtLevel: number | null = null;
  let jailYears: number | null = null;

  const parts = line
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  // Rejoin numbers split by commas inside "$160,000" or "1,000 years in jail"
  const tokens: string[] = [];
  for (const part of parts) {
    if (
      tokens.length > 0 &&
      /^\d{3}(\s+years?\s+in\s+jail)?$/i.test(part) &&
      /^(\$[\d,]+|[\d,]+)$/.test(tokens[tokens.length - 1])
    ) {
      tokens[tokens.length - 1] = `${tokens[tokens.length - 1]},${part}`;
    } else {
      tokens.push(part);
    }
  }

  for (const token of tokens) {
    if (/^no\s+cost$/i.test(token)) {
      cost = 0;
      continue;
    }

    const costMatch = token.match(COST_RE);
    if (costMatch) {
      cost = parseNumberWithCommas(costMatch[1]);
      continue;
    }

    const afterMatch = token.match(AFTER_RE);
    if (afterMatch) {
      afterRaw = afterMatch[1].trim();
      continue;
    }

    const districtMatch = token.match(DISTRICT_RE);
    if (districtMatch) {
      districtLevel = Number.parseInt(districtMatch[1], 10);
      continue;
    }

    const jailMatch = token.match(JAIL_RE);
    if (jailMatch) {
      jailYears = parseNumberWithCommas(jailMatch[1]);
      continue;
    }

    unparsedLines.push({
      file,
      lineNumber,
      line: token,
      reason: `Unrecognized detail token in "${line}"`,
    });
  }

  return { cost, afterRaw, districtLevel, jailYears };
}

function parseJailSection(
  lines: Array<{ lineNumber: number; text: string }>,
  file: string,
  unparsedLines: UnparsedLine[],
): JailCrossCheckEntry[] {
  const entries: JailCrossCheckEntry[] = [];
  let i = 0;

  while (i < lines.length) {
    const current = lines[i];
    if (current.text === "") {
      i += 1;
      continue;
    }

    if (current.text.startsWith("The game's Authority screen")) {
      i += 1;
      continue;
    }

    const second = lines[i + 1];
    const third = lines[i + 2];
    if (!second || !third) {
      unparsedLines.push({
        file,
        lineNumber: current.lineNumber,
        line: current.text,
        reason: "Incomplete 3-line block in jail cross-check section",
      });
      break;
    }

    if (current.text !== second.text) {
      unparsedLines.push({
        file,
        lineNumber: second.lineNumber,
        line: second.text,
        reason: `Expected repeated name "${current.text}" in jail cross-check section`,
      });
      i += 1;
      continue;
    }

    const detailMatch = third.text.match(JAIL_SECTION_DETAIL_RE);
    if (!detailMatch) {
      unparsedLines.push({
        file,
        lineNumber: third.lineNumber,
        line: third.text,
        reason: "Unrecognized detail line in jail cross-check section",
      });
      i += 3;
      continue;
    }

    entries.push({
      name: current.text,
      rarity: normalizeRarity(detailMatch[2]),
      jailYears: parseNumberWithCommas(detailMatch[1]),
    });
    i += 3;
  }

  return entries;
}

function parseBasePriceFile(
  filePath: string,
  fileName: string,
  unparsedLines: UnparsedLine[],
): BasePriceRow[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split(/\r?\n/);
  const rows: BasePriceRow[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNumber = idx + 1;
    const raw = lines[idx].trim();
    if (!raw) continue;
    if (idx === 0 && /^item\tneeds\tbase price$/i.test(raw)) continue;

    const cols = raw.split("\t").map((c) => c.trim());
    if (cols.length < 3) {
      unparsedLines.push({
        file: fileName,
        lineNumber,
        line: raw,
        reason: "Expected 3 tab-separated columns (Item, Needs, Base price)",
      });
      continue;
    }

    const [name, needs, priceStr] = cols;
    const priceMatch = priceStr.match(COST_RE);
    if (!priceMatch) {
      unparsedLines.push({
        file: fileName,
        lineNumber,
        line: raw,
        reason: `Invalid base price "${priceStr}"`,
      });
      continue;
    }

    const districtMatch = needs.match(BASE_NEEDS_DISTRICT_RE);
    const districtLevel = districtMatch
      ? Number.parseInt(districtMatch[1], 10)
      : null;

    rows.push({
      lineNumber,
      name,
      districtLevel,
      basePrice: parseNumberWithCommas(priceMatch[1]),
    });
  }

  return rows;
}

export function parseRawFiles(rawDir: string): {
  items: Item[];
  report: ParseReport;
} {
  const files = fs
    .readdirSync(rawDir)
    .filter((f) => f.endsWith(".txt") && !f.endsWith("BasePrice.txt"))
    .sort();

  const rawItems: RawParsedItem[] = [];
  const countsPerFile: Record<string, number> = {};
  const unparsedLines: UnparsedLine[] = [];
  let jailCrossCheckEntries: JailCrossCheckEntry[] = [];
  const usedIds = new Set<string>();

  for (const file of files) {
    const category = path.basename(file, ".txt");
    const content = fs.readFileSync(path.join(rawDir, file), "utf-8");
    const rawLines = content.split(/\r?\n/).map((text, idx) => ({
      lineNumber: idx + 1,
      text: text.trim(),
    }));

    let mainLines = rawLines;
    if (file === "Weapons.txt") {
      const markerIdx = rawLines.findIndex(
        (l) => l.text.toLowerCase() === "unlocks that need jail time",
      );
      if (markerIdx !== -1) {
        mainLines = rawLines.slice(0, markerIdx);
        jailCrossCheckEntries = parseJailSection(
          rawLines.slice(markerIdx + 1),
          file,
          unparsedLines,
        );
      }
    }

    let fileCount = 0;
    let i = 0;
    while (i < mainLines.length) {
      const first = mainLines[i];
      if (first.text === "") {
        i += 1;
        continue;
      }

      const second = mainLines[i + 1];
      const third = mainLines[i + 2];

      if (!second || !third) {
        unparsedLines.push({
          file,
          lineNumber: first.lineNumber,
          line: first.text,
          reason: "Incomplete 3-line item block",
        });
        break;
      }

      if (first.text !== second.text) {
        unparsedLines.push({
          file,
          lineNumber: second.lineNumber,
          line: second.text,
          reason: `Expected repeated item name "${first.text}"`,
        });
        i += 1;
        continue;
      }

      const header = parseHeaderLine(first.text);
      if (!header) {
        unparsedLines.push({
          file,
          lineNumber: first.lineNumber,
          line: first.text,
          reason: "Item name does not start with a valid rarity",
        });
        i += 3;
        continue;
      }

      const details = parseDetailsLine(
        third.text,
        file,
        third.lineNumber,
        unparsedLines,
      );

      if (details.cost === null) {
        unparsedLines.push({
          file,
          lineNumber: third.lineNumber,
          line: third.text,
          reason: "Missing cost ($N or No cost)",
        });
      }

      let id = `${slugify(header.rarity)}-${slugify(header.name)}`;
      if (usedIds.has(id)) {
        id = `${id}-${slugify(category)}`;
      }
      usedIds.add(id);

      rawItems.push({
        item: {
          id,
          name: header.name,
          rarity: header.rarity,
          category,
          cost: details.cost ?? 0,
          requires: null,
          districtLevel: details.districtLevel,
          jailYears: details.jailYears,
          basePrice: null,
          basePriceSource: null,
        },
        afterRaw: details.afterRaw,
      });

      fileCount += 1;
      i += 3;
    }

    countsPerFile[file] = fileCount;
  }

  // Resolve prerequisites across all items
  const items = rawItems.map((entry) => entry.item);
  const unresolvedPrerequisites: UnresolvedPrerequisite[] = [];

  for (const entry of rawItems) {
    if (!entry.afterRaw) continue;

    const reqRarityMatch = entry.afterRaw.match(RARITY_PREFIX_RE);
    let matches: Item[];

    if (reqRarityMatch) {
      const reqRarity = normalizeRarity(reqRarityMatch[1]);
      const reqName = reqRarityMatch[2].trim().toLowerCase();
      matches = items.filter(
        (candidate) =>
          candidate.rarity === reqRarity &&
          candidate.name.toLowerCase() === reqName,
      );
    } else {
      const reqName = entry.afterRaw.toLowerCase();
      matches = items.filter(
        (candidate) => candidate.name.toLowerCase() === reqName,
      );
    }

    if (matches.length === 1) {
      entry.item.requires = matches[0].id;
    } else if (matches.length === 0) {
      unresolvedPrerequisites.push({
        itemId: entry.item.id,
        itemName: `${entry.item.rarity} ${entry.item.name}`,
        category: entry.item.category,
        rawRequirement: entry.afterRaw,
        reason: "not_found",
      });
    } else {
      unresolvedPrerequisites.push({
        itemId: entry.item.id,
        itemName: `${entry.item.rarity} ${entry.item.name}`,
        category: entry.item.category,
        rawRequirement: entry.afterRaw,
        reason: "ambiguous",
        candidates: matches.map((m) => `${m.id} (${m.category})`),
      });
    }
  }

  // Match base price files to items in the same category
  const basePriceMatchedPerFile: Record<string, number> = {};
  const unmatchedBaseRows: UnmatchedBaseRow[] = [];
  const districtLevelMismatches: DistrictLevelMismatch[] = [];
  const tieBreaks: TieBreakEntry[] = [];

  for (const [baseFile, category] of Object.entries(BASE_PRICE_FILES)) {
    const filePath = path.join(rawDir, baseFile);
    if (!fs.existsSync(filePath)) continue;

    const rows = parseBasePriceFile(filePath, baseFile, unparsedLines);
    const categoryItems = items.filter((it) => it.category === category);

    // Group rows and items by lowercase name
    const rowsByName = new Map<string, BasePriceRow[]>();
    for (const row of rows) {
      const key = row.name.toLowerCase();
      const list = rowsByName.get(key) ?? [];
      list.push(row);
      rowsByName.set(key, list);
    }

    const itemsByName = new Map<string, Item[]>();
    for (const item of categoryItems) {
      const key = item.name.toLowerCase();
      const list = itemsByName.get(key) ?? [];
      list.push(item);
      itemsByName.set(key, list);
    }

    let matchedInFile = 0;

    for (const [nameKey, nameRows] of rowsByName) {
      const candidates = itemsByName.get(nameKey) ?? [];

      if (candidates.length === 0) {
        for (const row of nameRows) {
          unmatchedBaseRows.push({
            file: baseFile,
            lineNumber: row.lineNumber,
            name: row.name,
            districtLevel: row.districtLevel,
            basePrice: row.basePrice,
          });
        }
        continue;
      }

      // Single row & single item: pair directly and check district level mismatch
      if (nameRows.length === 1 && candidates.length === 1) {
        const row = nameRows[0];
        const item = candidates[0];
        item.basePrice = row.basePrice;
        item.basePriceSource = "matched";
        matchedInFile += 1;

        if (row.districtLevel !== item.districtLevel) {
          districtLevelMismatches.push({
            file: baseFile,
            itemId: item.id,
            itemName: `${item.rarity} ${item.name}`,
            baseFileDistrictLevel: row.districtLevel,
            itemDistrictLevel: item.districtLevel,
          });
        }
        continue;
      }

      // Multiple rows or multiple items: match by districtLevel first
      const rowsByLevel = new Map<string, BasePriceRow[]>();
      for (const row of nameRows) {
        const lvlKey = row.districtLevel === null ? "null" : String(row.districtLevel);
        const list = rowsByLevel.get(lvlKey) ?? [];
        list.push(row);
        rowsByLevel.set(lvlKey, list);
      }

      const itemsByLevel = new Map<string, Item[]>();
      for (const item of candidates) {
        const lvlKey = item.districtLevel === null ? "null" : String(item.districtLevel);
        const list = itemsByLevel.get(lvlKey) ?? [];
        list.push(item);
        itemsByLevel.set(lvlKey, list);
      }

      for (const [lvlKey, levelRows] of rowsByLevel) {
        const levelItems = itemsByLevel.get(lvlKey) ?? [];

        if (levelItems.length === 0) {
          for (const row of levelRows) {
            unmatchedBaseRows.push({
              file: baseFile,
              lineNumber: row.lineNumber,
              name: row.name,
              districtLevel: row.districtLevel,
              basePrice: row.basePrice,
            });
          }
          continue;
        }

        if (levelRows.length === 1 && levelItems.length === 1) {
          levelItems[0].basePrice = levelRows[0].basePrice;
          levelItems[0].basePriceSource = "matched";
          matchedInFile += 1;
          continue;
        }

        // Tie-break: sort rows by price ascending, items by rarity ascending
        const sortedRows = [...levelRows].sort(
          (a, b) => a.basePrice - b.basePrice,
        );
        const sortedItems = [...levelItems].sort(
          (a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity],
        );

        const pairCount = Math.min(sortedRows.length, sortedItems.length);
        const pairs: TieBreakEntry["pairs"] = [];

        for (let p = 0; p < pairCount; p++) {
          const row = sortedRows[p];
          const item = sortedItems[p];
          item.basePrice = row.basePrice;
          item.basePriceSource = "tiebreak";
          matchedInFile += 1;
          pairs.push({
            itemId: item.id,
            rarity: item.rarity,
            basePrice: row.basePrice,
          });
        }

        tieBreaks.push({
          category,
          name: sortedItems[0].name,
          districtLevel: sortedRows[0].districtLevel,
          pairs,
        });

        for (let p = pairCount; p < sortedRows.length; p++) {
          const row = sortedRows[p];
          unmatchedBaseRows.push({
            file: baseFile,
            lineNumber: row.lineNumber,
            name: row.name,
            districtLevel: row.districtLevel,
            basePrice: row.basePrice,
          });
        }
      }
    }

    basePriceMatchedPerFile[baseFile] = matchedInFile;
  }

  // Link Weapon Mk2 / Mk3 items to their Mk1 weapon purchase source
  if (WEAPON_MK_FAMILY_ENABLED) {
    const weaponItems = items.filter((it) => it.category === "Weapons");
    for (const weapon of weaponItems) {
      const mkMatch = weapon.name.match(WEAPON_MK_SUFFIX_RE);
      if (!mkMatch) continue;

      const familyName = `${mkMatch[1]} Mk1`.toLowerCase();
      const mk1 = weaponItems.find(
        (candidate) => candidate.name.toLowerCase() === familyName,
      );
      if (mk1) {
        weapon.purchaseFromId = mk1.id;
        weapon.basePriceSource = "family";
      }
    }
  }

  const itemsWithoutBasePrice = items
    .filter((it) => it.basePrice === null && !it.purchaseFromId)
    .map((it) => ({
      id: it.id,
      name: it.name,
      rarity: it.rarity,
      category: it.category,
    }));

  // Detect duplicate item names
  const byName = new Map<string, Item[]>();
  for (const item of items) {
    const key = item.name.toLowerCase();
    const list = byName.get(key) ?? [];
    list.push(item);
    byName.set(key, list);
  }

  const duplicateNames: DuplicateNameEntry[] = [];
  for (const [, group] of byName) {
    if (group.length > 1) {
      duplicateNames.push({
        name: group[0].name,
        occurrences: group.map((g) => ({
          id: g.id,
          rarity: g.rarity,
          category: g.category,
        })),
      });
    }
  }

  // Cross-check jail values from Weapons.txt section
  const jailMismatches: JailCrossCheckMismatch[] = [];
  for (const entry of jailCrossCheckEntries) {
    const normalizedName = entry.name
      .replace(/\s*\(car upgrade\)$/i, "")
      .trim()
      .toLowerCase();

    const matched = items.find(
      (item) =>
        item.rarity === entry.rarity &&
        item.name.toLowerCase() === normalizedName,
    );

    if (!matched) {
      jailMismatches.push({
        name: `${entry.rarity} ${entry.name}`,
        expectedJailYears: entry.jailYears,
        actualJailYears: null,
        note: "Item not found in parsed catalog",
      });
    } else if (matched.jailYears !== entry.jailYears) {
      jailMismatches.push({
        name: `${entry.rarity} ${entry.name}`,
        expectedJailYears: entry.jailYears,
        actualJailYears: matched.jailYears,
        note: "Jail years mismatch",
      });
    }
  }

  return {
    items,
    report: {
      countsPerFile,
      totalItems: items.length,
      unresolvedPrerequisites,
      duplicateNames,
      unparsedLines,
      jailCrossCheck: {
        checkedCount: jailCrossCheckEntries.length,
        mismatches: jailMismatches,
      },
      basePriceMatchedPerFile,
      itemsWithoutBasePrice,
      unmatchedBaseRows,
      districtLevelMismatches,
      tieBreaks,
    },
  };
}
