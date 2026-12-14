/**
 * Turning stored prices into the strings each page shows.
 *
 * The same number appears three ways across the site — "$18 - ALL SIZES" on the
 * prices page, "STARTING AT $18" on services, and "Self-serve from $18" on the
 * home page. Storing prose would mean editing it in three places, which is the
 * problem this whole feature exists to remove, so a number is stored once and
 * these derive the rest.
 *
 * Dependency-free and pure, so it is unit-tested in plain Node.
 */

export type PricedService = {
  price_from: number;
  price_to: number | null;
  price_text_override: string;
};

/** 18 -> "$18". Whole dollars, which is how every price on the site is written. */
export function formatPrice(amount: number): string {
  return `$${Math.round(amount)}`;
}

/** "$35 - $85", or just "$18" when there is no upper bound. */
export function priceRangeText(from: number, to: number | null): string {
  return to === null || to === from
    ? formatPrice(from)
    : `${formatPrice(from)} - ${formatPrice(to)}`;
}

/**
 * What the prices page shows. The override exists for copy a range cannot
 * express, like "$18 - ALL SIZES".
 */
export function priceDisplay(service: PricedService): string {
  return service.price_text_override.trim() || priceRangeText(service.price_from, service.price_to);
}

/** The services-page pill, e.g. "STARTING AT $18". */
export function startingAtText(from: number): string {
  return `STARTING AT ${formatPrice(from)}`;
}
