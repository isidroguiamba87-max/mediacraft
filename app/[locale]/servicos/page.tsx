import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/config/i18n";
import { buildMetadata } from "@/lib/seo";
import { ServicesOrbit } from "@/components/showcase/ServicesOrbit";
import { ServicePillars } from "@/components/services/ServicePillars";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.services" });
  return buildMetadata({
    locale: locale as Locale,
    path: "/servicos",
    title: t("title"),
    description: t("description"),
  });
}

export default async function ServicesPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Client 2026-12-14: opens with the same "O que fazemos" banner as the
  // home page, then the three full service texts one under the other.
  return (
    <>
      <ServicesOrbit />
      <ServicePillars />
    </>
  );
}
