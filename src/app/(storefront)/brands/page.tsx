import type { Metadata } from "next";
import { BrandsView } from "@/app/(storefront)/brands/_components/BrandsView";
import { absoluteUrl, languageAlternates } from "@/lib/seo/site-url";
import { getMessages } from "@/i18n/messages";
import { getRequestLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  const m = getMessages(locale).brandsPage;
  return {
    title: m.title,
    description: m.subtitle,
    alternates: { canonical: absoluteUrl("/brands"), languages: languageAlternates("/brands") },
    openGraph: { title: m.title, description: m.subtitle, url: absoluteUrl("/brands"), type: "website" },
  };
}

export default function BrandsPage() {
  return <BrandsView />;
}
