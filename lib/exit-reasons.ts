/** What a visitor can answer when they close the payment, in the order shown. */
export const EXIT_REASONS = ["free", "price", "doubt", "trust", "bug", "later"] as const;
export type ExitReason = (typeof EXIT_REASONS)[number];
