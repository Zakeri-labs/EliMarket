import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BrandProductsView } from "@/app/(storefront)/brands/_components/BrandProductsView";
import { getBrandsAction } from "@/app/_actions/brand-actions";
import { absoluteUrl, languageAlternates } from "@/lib/seo/site-url";
import { getMessages } from "@/i18n/messages";
import { getRequestLocale } from "@/i18n/server";
import { resolveBrandName } from "@/lib/i18n/brand-name";

type Props = { params: Promise<{ slug: string }> };

// One brands fetch per request, shared by generateMetadata and the page.
const brandBySlug = cache(async (slug: string) => {
  const result = await getBrandsAction();
  return result.success ? result.data.find((b) => b.slug === slug) : undefined;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getRequestLocale();
  const m = getMessages(locale).brandsPage;
  const brand = await brandBySlug(slug);
  const title = brand ? resolveBrandName(brand, locale) : m.title;
  const path = `/brands/${slug}`;
  return {
    title,
    description: m.subtitle,
    alternates: { canonical: absoluteUrl(path), languages: languageAlternates(path) },
    openGraph: {
      title,
      url: absoluteUrl(path),
      type: "website",
      images: brand?.logo_url ? [{ url: brand.logo_url }] : undefined,
    },
  };
}

export default async function BrandPage({ params }: Props) {
  const { slug } = await params;
  if (!(await brandBySlug(slug))) notFound();
  return <BrandProductsView slug={slug} />;
}
