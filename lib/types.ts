export type Rarity = "Common" | "Uncommon" | "Epic" | "Legendary" | "Exotic";

export type BaseTier = "none" | "T1" | "T2" | "T3";

export type BasePriceSource = "matched" | "tiebreak" | "family" | null;

export interface Item {
  id: string;
  name: string;
  rarity: Rarity;
  category: string;
  cost: number;
  requires: string | null;
  districtLevel: number | null;
  jailYears: number | null;
  basePrice: number | null;
  basePriceSource: BasePriceSource;
  purchaseFromId?: string | null;
  imageUrl?: string;
}

export interface UnresolvedPrerequisite {
  itemId: string;
  itemName: string;
  category: string;
  rawRequirement: string;
  reason: "not_found" | "ambiguous";
  candidates?: string[];
}

export interface DuplicateNameEntry {
  name: string;
  occurrences: Array<{
    id: string;
    rarity: Rarity;
    category: string;
  }>;
}

export interface UnparsedLine {
  file: string;
  lineNumber: number;
  line: string;
  reason: string;
}

export interface JailCrossCheckMismatch {
  name: string;
  expectedJailYears: number;
  actualJailYears: number | null;
  note: string;
}

export interface TieBreakEntry {
  category: string;
  name: string;
  districtLevel: number | null;
  pairs: Array<{
    itemId: string;
    rarity: Rarity;
    basePrice: number;
  }>;
}

export interface DistrictLevelMismatch {
  file: string;
  itemId: string;
  itemName: string;
  baseFileDistrictLevel: number | null;
  itemDistrictLevel: number | null;
}

export interface UnmatchedBaseRow {
  file: string;
  lineNumber: number;
  name: string;
  districtLevel: number | null;
  basePrice: number;
}

export interface ParseReport {
  countsPerFile: Record<string, number>;
  totalItems: number;
  unresolvedPrerequisites: UnresolvedPrerequisite[];
  duplicateNames: DuplicateNameEntry[];
  unparsedLines: UnparsedLine[];
  jailCrossCheck: {
    checkedCount: number;
    mismatches: JailCrossCheckMismatch[];
  };
  basePriceMatchedPerFile: Record<string, number>;
  itemsWithoutBasePrice: Array<{
    id: string;
    name: string;
    rarity: Rarity;
    category: string;
  }>;
  unmatchedBaseRows: UnmatchedBaseRow[];
  districtLevelMismatches: DistrictLevelMismatch[];
  tieBreaks: TieBreakEntry[];
}
