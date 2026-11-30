import { COUNTRY_CODES as CODES } from "@/lib/country-codes";

/** ISO 3166-1 alpha-2 codes that have a flag file in /public/flags. */
export const COUNTRY_CODES: readonly string[] = CODES;
const SUPPORTED = new Set<string>(CODES);

export function isCountryCode(value: string | null | undefined): value is string {
  return Boolean(value && SUPPORTED.has(value.toUpperCase()));
}

export function flagSrc(code: string) {
  return `/flags/${code.toUpperCase()}.svg`;
}

const displayNames = new Map<string, Intl.DisplayNames>();
function names(locale: string) {
  let n = displayNames.get(locale);
  if (!n) {
    n = new Intl.DisplayNames([locale], { type: "region" });
    displayNames.set(locale, n);
  }
  return n;
}

/** Country name in the given UI locale ("fa" | "ar" | "en"); falls back to the code. */
export function countryName(code: string, locale: string): string {
  try {
    return names(locale).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

function normalise(text: string) {
  return text.trim().toLowerCase().replace(/[ً-ٟ]/g, "").replace(/\s+/g, " ");
}

// name (en/fa/ar, normalised) → code; built once on first use, then O(1) lookups.
let byName: Map<string, string> | null = null;
function nameIndex() {
  if (!byName) {
    byName = new Map();
    for (const lang of ["en", "fa", "ar"]) {
      for (const code of CODES) byName.set(normalise(countryName(code, lang)), code);
    }
  }
  return byName;
}

/** "Saudi Arabia" / "عربستان سعودی" / "السعودية" / "SA" → "SA" (null when unknown). */
export function countryCodeFromName(value: string | null | undefined): string | null {
  if (!value) return null;
  const raw = value.trim();
  if (/^[A-Za-z]{2}$/.test(raw) && SUPPORTED.has(raw.toUpperCase())) return raw.toUpperCase();
  return nameIndex().get(normalise(raw)) ?? null;
}

const searchText = new Map<string, string>();
/** Code plus the country's name in all three site languages, for search boxes. */
export function countrySearchText(code: string) {
  let text = searchText.get(code);
  if (!text) {
    text = [code, countryName(code, "en"), countryName(code, "fa"), countryName(code, "ar")].join(" ");
    searchText.set(code, text);
  }
  return text;
}
