import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { calculatePlan, calculateSellingPrice } from "./calc.ts";
import type { Item } from "./types.ts";

const itemsPath = path.join(process.cwd(), "data", "items.json");
const items: Item[] = JSON.parse(fs.readFileSync(itemsPath, "utf-8"));

describe("ROB RUN calculation engine (unlock + item base prices + rent)", () => {
  it("1. Legendary AP Scalar Mk3 from nothing = 2,975,000 unlocks + 115,000 item = $3,090,000", () => {
    const result = calculatePlan(items, ["legendary-ap-scalar-mk3"], [], "T3");

    assert.equal(result.unlockTotal, 2_975_000);
    assert.equal(result.purchaseTotal, 115_000);
    assert.equal(result.rentTotal, 0);
    assert.equal(result.grandTotal, 3_090_000);
    assert.equal(result.unlockCount, 5);
    assert.equal(result.requiredDistrictLevel, 3);
    assert.equal(result.requiredJailYears, null);
  });

  it("2. Exotic Buletti Soltempra = 2,750,000 unlocks + 10,000,000 item = $12,750,000", () => {
    const result = calculatePlan(
      items,
      ["exotic-buletti-soltempra"],
      [],
      "T3",
    );

    assert.equal(result.unlockTotal, 2_750_000);
    assert.equal(result.purchaseTotal, 10_000_000);
    assert.equal(result.grandTotal, 12_750_000);
  });

  it("3. Both together = $15,840,000, and at $3 per 1M total price = $47.52", () => {
    const result = calculatePlan(
      items,
      ["legendary-ap-scalar-mk3", "exotic-buletti-soltempra"],
      [],
      "T3",
    );

    assert.equal(result.grandTotal, 15_840_000);
    assert.equal(calculateSellingPrice(result.grandTotal, 3), 47.52);
  });

  it("4. With purchase price toggle OFF, both together = $5,725,000 and $17.175", () => {
    const result = calculatePlan(
      items,
      ["legendary-ap-scalar-mk3", "exotic-buletti-soltempra"],
      [],
      "T3",
      { includePurchasePrice: false },
    );

    assert.equal(result.unlockTotal, 5_725_000);
    assert.equal(result.grandTotal, 5_725_000);
    assert.equal(calculateSellingPrice(result.grandTotal, 3), 17.175);
  });

  it("5. Legendary Steel Plate (Armors) = 110,000 unlocks + 5,000 item = $115,000", () => {
    const result = calculatePlan(items, ["legendary-steel-plate"], [], "T3");

    assert.equal(result.unlockTotal, 110_000);
    assert.equal(result.purchaseTotal, 5_000);
    assert.equal(result.grandTotal, 115_000);
  });

  it("6. Legendary Land Plot Title from No base = 1,250,000 unlocks + 2,000,000 item = $3,250,000", () => {
    const result = calculatePlan(
      items,
      ["legendary-land-plot-title"],
      [],
      "none",
    );

    assert.equal(result.unlockTotal, 1_250_000);
    assert.equal(result.purchaseTotal, 2_000_000);
    assert.equal(result.unlockTotal + result.purchaseTotal, 3_250_000);
  });

  it("7. Scalar Mk2 and Mk3 together: weapon price charged once (115,000), not twice", () => {
    const result = calculatePlan(
      items,
      ["legendary-ap-scalar-mk2", "legendary-ap-scalar-mk3"],
      [],
      "T3",
    );

    assert.equal(result.purchaseTotal, 115_000);
  });

  it("8. A target without a base price is listed as unavailable, not counted as 0", () => {
    const withMissingPrice: Item[] = [
      ...items,
      {
        id: "test-missing-price",
        name: "Test Unavailable Item",
        rarity: "Epic",
        category: "Tools",
        cost: 10_000,
        requires: null,
        districtLevel: 2,
        jailYears: null,
        basePrice: null,
        basePriceSource: null,
      },
    ];
    const result = calculatePlan(
      withMissingPrice,
      ["test-missing-price"],
      [],
      "T3",
    );

    assert.equal(result.purchaseTotal, 0);
    assert.equal(result.unavailablePriceItems.length, 1);
    assert.equal(result.unavailablePriceItems[0].id, "test-missing-price");
    assert.ok(result.unavailablePriceWarning !== null);

    // Verify Epic Code Tablet now has its ToolsBasePrice.txt price ($20,000)
    const codeTablet = calculatePlan(items, ["epic-code-tablet"], [], "T3");
    assert.equal(codeTablet.purchaseTotal, 20_000);
  });

  it("9. Prerequisites are never charged an item price (Scalar Mk3 does not include MC-10's $3,500)", () => {
    const result = calculatePlan(items, ["legendary-ap-scalar-mk3"], [], "T3");

    assert.equal(result.purchaseTotal, 115_000);
    assert.equal(result.targetBreakdowns.length, 1);
    assert.equal(result.targetBreakdowns[0].effectiveBasePrice, 115_000);
  });

  it("10. Quantity multiplier scales target purchase price without scaling unlock costs", () => {
    const result = calculatePlan(
      items,
      ["exotic-buletti-soltempra"],
      [],
      "T3",
      { quantities: { "exotic-buletti-soltempra": 2 } },
    );

    assert.equal(result.unlockTotal, 2_750_000);
    assert.equal(result.purchaseTotal, 20_000_000);
    assert.equal(result.grandTotal, 22_750_000);
  });

  it("11. Scalar Mk3 with MC-10 Mk1 owned = 2,960,000 unlocks + 115,000 item", () => {
    const result = calculatePlan(
      items,
      ["legendary-ap-scalar-mk3"],
      ["uncommon-mc-10-mk1"],
      "T3",
    );

    assert.equal(result.unlockTotal, 2_960_000);
    assert.equal(result.purchaseTotal, 115_000);
    assert.equal(result.grandTotal, 3_075_000);
  });

  it("12. DRM-14 Mk3 gives 1,000 jail years (max, not sum)", () => {
    const result = calculatePlan(items, ["legendary-drm-14-mk3"], [], "T3");

    assert.equal(result.requiredDistrictLevel, 3);
    assert.equal(result.requiredJailYears, 1_000);
  });

  it("13. Rent is always $0 with no rent rows or warnings for any base tier (none, T1, T2, T3)", () => {
    for (const tier of ["none", "T1", "T2", "T3"] as const) {
      const result = calculatePlan(
        items,
        ["legendary-ap-scalar-mk3"],
        [],
        tier,
        { rentPrices: { 1: 100_000, 2: 400_000, 3: 1_000_000 } },
      );

      assert.equal(result.rentTotal, 0);
      assert.deepEqual(result.rentLines, []);
      assert.deepEqual(result.unavailableRentTiers, []);
      assert.equal(result.rentWarning, null);
      assert.equal(result.grandTotal, 3_090_000);
    }
  });

  it("14. Auto-own: Base = T2, target = Legendary Land Plot Title -> no rent row, Uncommon & Epic auto-owned, Total = $3,000,000", () => {
    const result = calculatePlan(
      items,
      ["legendary-land-plot-title"],
      [],
      "T2",
    );

    assert.equal(result.rentTotal, 0);
    assert.deepEqual(result.rentLines, []);
    assert.equal(result.rentWarning, null);
    assert.deepEqual(result.autoOwnedIds, [
      "uncommon-land-plot-title",
      "epic-land-plot-title",
    ]);
    assert.equal(result.unlockTotal, 1_000_000);
    assert.equal(result.purchaseTotal, 2_000_000);
    assert.equal(result.grandTotal, 3_000_000);
  });

  it("15. Auto-own: Base = T1, target = Legendary Land Plot Title -> Uncommon auto-owned, Epic charged, no rent row", () => {
    const result = calculatePlan(
      items,
      ["legendary-land-plot-title"],
      [],
      "T1",
    );

    assert.equal(result.rentTotal, 0);
    assert.deepEqual(result.rentLines, []);
    assert.equal(result.rentWarning, null);
    assert.deepEqual(result.autoOwnedIds, ["uncommon-land-plot-title"]);
    assert.equal(result.unlockTotal, 1_200_000);
    assert.equal(result.purchaseTotal, 2_000_000);
    assert.equal(result.grandTotal, 3_200_000);
  });

  it("16. Auto-own: Base = T2, target = Epic Land Plot Title -> target is auto-owned ($0)", () => {
    const result = calculatePlan(
      items,
      ["epic-land-plot-title"],
      [],
      "T2",
    );

    assert.deepEqual(result.autoOwnedIds, [
      "uncommon-land-plot-title",
      "epic-land-plot-title",
    ]);
    assert.equal(result.unlockTotal, 0);
    assert.equal(result.purchaseTotal, 0);
    assert.equal(result.grandTotal, 0);
  });

  it("17. Auto-own: Base = T3, target = Legendary Land Plot Title -> all three auto-owned, total = $0", () => {
    const result = calculatePlan(
      items,
      ["legendary-land-plot-title"],
      [],
      "T3",
    );

    assert.deepEqual(result.autoOwnedIds, [
      "uncommon-land-plot-title",
      "epic-land-plot-title",
      "legendary-land-plot-title",
    ]);
    assert.equal(result.unlockTotal, 0);
    assert.equal(result.purchaseTotal, 0);
    assert.equal(result.grandTotal, 0);
  });
});
