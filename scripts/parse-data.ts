import fs from "node:fs";
import path from "node:path";
import { parseRawFiles } from "../lib/parser.ts";

const rawDir = path.join(process.cwd(), "data", "raw");
const outPath = path.join(process.cwd(), "data", "items.json");

const { items, report } = parseRawFiles(rawDir);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(items, null, 2)}\n`, "utf-8");

console.log("=== ROB RUN DATA PARSE REPORT ===");
console.log(`Output written to: ${outPath}`);
console.log(`Total items parsed: ${report.totalItems}\n`);

console.log("Item count per unlock file:");
for (const [file, count] of Object.entries(report.countsPerFile)) {
  console.log(`  - ${file}: ${count}`);
}

console.log("\nBase price matches per file:");
for (const [file, count] of Object.entries(report.basePriceMatchedPerFile)) {
  console.log(`  - ${file}: ${count}`);
}

console.log(
  `\nTie-break pairs (${report.tieBreaks.length}):`,
);
if (report.tieBreaks.length === 0) {
  console.log("  None");
} else {
  for (const tb of report.tieBreaks) {
    const lvl = tb.districtLevel === null ? "none" : `level ${tb.districtLevel}`;
    const pairs = tb.pairs
      .map((p) => `${p.rarity} (${p.itemId}) -> $${p.basePrice.toLocaleString("en-US")}`)
      .join(" | ");
    console.log(`  - [${tb.category}] ${tb.name} (${lvl}): ${pairs}`);
  }
}

console.log(
  `\nDistrict level mismatches between base file and item (${report.districtLevelMismatches.length}):`,
);
if (report.districtLevelMismatches.length === 0) {
  console.log("  None");
} else {
  for (const m of report.districtLevelMismatches) {
    console.log(
      `  - [${m.file}] ${m.itemName} (${m.itemId}): base file=${m.baseFileDistrictLevel ?? "none"}, item=${m.itemDistrictLevel ?? "none"}`,
    );
  }
}

console.log(
  `\nBase price rows that matched nothing (${report.unmatchedBaseRows.length}):`,
);
if (report.unmatchedBaseRows.length === 0) {
  console.log("  None");
} else {
  for (const u of report.unmatchedBaseRows) {
    console.log(
      `  - ${u.file}:${u.lineNumber}: ${u.name} (district=${u.districtLevel ?? "none"}, $${u.basePrice.toLocaleString("en-US")})`,
    );
  }
}

console.log(
  `\nItems without a base price (${report.itemsWithoutBasePrice.length}):`,
);
if (report.itemsWithoutBasePrice.length === 0) {
  console.log("  None");
} else {
  for (const it of report.itemsWithoutBasePrice) {
    console.log(`  - [${it.category}] ${it.rarity} ${it.name} (${it.id})`);
  }
}

console.log(
  `\nUnresolved prerequisites (${report.unresolvedPrerequisites.length}):`,
);
if (report.unresolvedPrerequisites.length === 0) {
  console.log("  None");
} else {
  for (const u of report.unresolvedPrerequisites) {
    const extra = u.candidates ? ` -> candidates: ${u.candidates.join(", ")}` : "";
    console.log(
      `  - [${u.reason}] ${u.itemName} (${u.category}) requires "${u.rawRequirement}"${extra}`,
    );
  }
}

console.log(`\nDuplicate names (${report.duplicateNames.length}):`);
if (report.duplicateNames.length === 0) {
  console.log("  None");
} else {
  for (const d of report.duplicateNames) {
    const occ = d.occurrences
      .map((o) => `${o.rarity} [${o.category}]`)
      .join(", ");
    console.log(`  - ${d.name}: ${occ}`);
  }
}

console.log(
  `\nJail time cross-check (${report.jailCrossCheck.checkedCount} entries checked, ${report.jailCrossCheck.mismatches.length} mismatches):`,
);
if (report.jailCrossCheck.mismatches.length === 0) {
  console.log("  All jail time values match!");
} else {
  for (const m of report.jailCrossCheck.mismatches) {
    console.log(
      `  - ${m.name}: expected ${m.expectedJailYears}, got ${m.actualJailYears} (${m.note})`,
    );
  }
}

console.log(`\nUnparsed lines (${report.unparsedLines.length}):`);
if (report.unparsedLines.length === 0) {
  console.log("  None");
} else {
  for (const line of report.unparsedLines) {
    console.log(
      `  - ${line.file}:${line.lineNumber}: "${line.line}" (${line.reason})`,
    );
  }
}
