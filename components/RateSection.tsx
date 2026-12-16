"use client";

import { useState } from "react";
import { formatDirtyCash, formatPrice } from "./rarityStyles";

interface RateSectionProps {
  grandTotal: number;
  rateInput: string;
  parsedRate: number;
  totalPrice: number;
  onRateChange: (value: string) => void;
  onCopySummary: () => Promise<void>;
}

export function RateSection({
  grandTotal,
  rateInput,
  parsedRate,
  totalPrice,
  onRateChange,
  onCopySummary,
}: RateSectionProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await onCopySummary();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section className="rounded-xl border border-red-500/40 bg-gradient-to-br from-zinc-900 via-zinc-900 to-red-950/30 p-5 shadow-lg shadow-red-950/10 sm:p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <label
            htmlFor="price-per-million"
            className="block text-sm font-semibold text-zinc-100"
          >
            Price per 1M dirty cash
          </label>
          <div className="relative w-full max-w-[200px]">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center font-mono text-sm text-zinc-400">
              $
            </span>
            <input
              id="price-per-million"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={rateInput}
              onChange={(e) => onRateChange(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 pl-7 pr-3 font-mono text-base font-semibold text-zinc-100 outline-none transition focus:border-red-500 focus:ring-1 focus:ring-red-500"
            />
          </div>
        </div>

        <div className="space-y-2 text-sm sm:text-right">
          <div className="flex items-center justify-between gap-6 sm:justify-end">
            <span className="text-zinc-400">Total Dirty Cash</span>
            <span className="font-mono font-semibold text-zinc-100">
              {formatDirtyCash(grandTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-6 sm:justify-end">
            <span className="text-zinc-400">Price per 1M</span>
            <span className="font-mono font-semibold text-zinc-200">
              {formatPrice(parsedRate)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-6 border-t border-zinc-800 pt-2.5 sm:justify-end">
            <span className="font-bold tracking-wide text-red-400">
              TOTAL PRICE
            </span>
            <span className="font-mono text-2xl font-extrabold text-white">
              {formatPrice(totalPrice)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex justify-end border-t border-zinc-800/80 pt-4">
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-lg border border-zinc-700 bg-zinc-950 px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-red-500/60 hover:text-white"
        >
          {copied ? "Copied!" : "Copy summary"}
        </button>
      </div>
    </section>
  );
}
