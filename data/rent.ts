export type RentTier = 1 | 2 | 3;
export type RentMode = "highest-only" | "cumulative";

export const RENT_PRICES: Record<RentTier, number | null> = {
  1: null,
  2: null,
  3: null,
};

export const RENT_MODE: RentMode = "highest-only";
