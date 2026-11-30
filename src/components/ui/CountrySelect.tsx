"use client";

import { useMemo } from "react";
import { Select } from "@/components/ui/Select";
import { COUNTRY_CODES, countryName, countrySearchText, flagSrc } from "@/lib/countries";
import { useTranslations } from "@/i18n/use-translations";

type Props = {
  value: string;
  onChange: (code: string) => void;
  "aria-label"?: string;
  emptyLabel: string;
  className?: string;
};

/** Searchable country picker with flags. Search matches English, Persian and Arabic names and the ISO code. */
export function CountrySelect({ value, onChange, emptyLabel, className, "aria-label": ariaLabel }: Props) {
  const { locale } = useTranslations();
  const options = useMemo(
    () =>
      COUNTRY_CODES.map((code) => ({ code, name: countryName(code, locale), search: countrySearchText(code) })).sort(
        (a, b) => a.name.localeCompare(b.name, locale),
      ),
    [locale],
  );

  return (
    <Select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
    >
      <option value="">{emptyLabel}</option>
      {options.map((o) => (
        <option key={o.code} value={o.code} data-search={o.search}>
          <span className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG flag */}
            <img src={flagSrc(o.code)} alt="" width={22} height={16} loading="lazy" className="h-4 w-[22px] shrink-0 rounded-[2px] object-cover ring-1 ring-black/10" />
            <span className="truncate">{o.name}</span>
          </span>
        </option>
      ))}
    </Select>
  );
}
