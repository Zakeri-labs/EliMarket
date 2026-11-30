import type { Brand } from "@/app/_types/database.types";
import { cn } from "@/app/utils/cn";

/** First meaningful letter of a brand name ("Al-Marai" / "المراعي" → "M" / "م"). */
function initial(brand: Pick<Brand, "name"> & Partial<Pick<Brand, "name_en">>) {
  const name = (brand.name_en?.trim() || brand.name).replace(/^(al[\s-]|ال)/i, "").trim();
  return (name[0] ?? "").toUpperCase();
}

/** Brand logo on a white tile (logos are made for light backgrounds); a quiet letter tile otherwise. */
export function BrandLogo({
  brand,
  className,
}: {
  brand: Pick<Brand, "logo_url" | "name"> & Partial<Pick<Brand, "name_en">>;
  name?: string;
  className?: string;
}) {
  if (brand.logo_url) {
    return (
      <span className={cn("flex items-center justify-center overflow-hidden rounded-xl bg-white", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- brand logos are small uploaded images of any shape */}
        <img src={brand.logo_url} alt="" loading="lazy" className="h-full w-full object-contain p-[12%]" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-xl bg-[var(--skeleton)] text-2xl font-semibold text-muted",
        className,
      )}
    >
      {initial(brand)}
    </span>
  );
}
