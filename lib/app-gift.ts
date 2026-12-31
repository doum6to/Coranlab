/**
 * Until Ramadan 2027 starts, the 85% guide comes with lifetime access to the
 * app. The sales page and the checkout both read this date, so the banner and
 * what the buyer actually gets always change together.
 */
export const APP_GIFT_ENDS_AT = new Date("2027-02-08T00:00:00+01:00");

export function isAppGiftActive(now: Date = new Date()): boolean {
  return now.getTime() < APP_GIFT_ENDS_AT.getTime();
}
