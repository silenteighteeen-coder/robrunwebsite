"use client";

import type { RentTier } from "@/data/rent";

interface RentPricesCardProps {
  rentInputs: Record<RentTier, string>;
  onRentChange: (tier: RentTier, value: string) => void;
}

const TIERS: RentTier[] = [1, 2, 3];

export function RentPricesCard({
  rentInputs,
  onRentChange,
}: RentPricesCardProps) {
  return (
    <section
      id="rent-prices"
      className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 sm:p-6"
    >
      <div className="mb-4">
        <h2 className="text-base font-semibold text-zinc-100">Rent Prices</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Set your base rent prices per tier. Leave blank if unknown.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {TIERS.map((tier) => (
          <div key={tier} className="space-y-1.5">
            <label
              htmlFor={`rent-tier-${tier}`}
              className="block text-xs font-semibold text-zinc-300"
            >
              T{tier} Rent price
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-zinc-400">
                $
              </span>
              <input
                id={`rent-tier-${tier}`}
                type="number"
                inputMode="numeric"
                min="0"
                step="any"
                value={rentInputs[tier]}
                onChange={(e) => onRentChange(tier, e.target.value)}
                placeholder="Not set"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 pl-7 pr-3 font-mono text-sm font-semibold text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-red-500 focus:ring-1 focus:ring-red-500"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
