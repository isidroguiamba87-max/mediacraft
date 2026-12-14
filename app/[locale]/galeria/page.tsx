import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/config/i18n";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { GallerySection } from "@/components/onepage/GallerySection";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.galeria" });
  return buildMetadata({
    locale: locale as Locale,
    path: "/galeria",
    title: t("title"),
    description: t("description"),
  });
}

/**
 * Galeria, its own page with its own nav button (client 2026-12-14): one
 * album per event, in the client's order; each opens /galeria/[eventId]
 * with all of that event's photos.
 */
export default async function GalleryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("galeria");

  return (
    <div className="bg-white pt-4 pb-10 sm:pt-6 sm:pb-14">
      <JsonLd data={breadcrumbSchema(locale as Locale, [{ name: t("title"), path: "/galeria" }])} />
      <GallerySection />
    </div>
  );
}
