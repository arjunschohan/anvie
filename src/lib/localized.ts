/** Hindi value when the page is in Hindi and one exists, otherwise English. */
export function localized(locale: string, en: string | null | undefined, hi?: string | null): string {
  if (locale === "hi" && hi) return hi;
  return en ?? hi ?? "";
}
