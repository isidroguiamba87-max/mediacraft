import { getTranslations } from "next-intl/server";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { siteConfig } from "@/config/site.config";

/** #contacto on the one-page home — navy info card + form, then the map
 * (same pieces the old /contacto page used). */
export async function ContactSection() {
  const [t, tInfo] = await Promise.all([
    getTranslations("contact"),
    getTranslations("contact.info"),
  ]);
  const q = encodeURIComponent(siteConfig.contact.mapQuery);

  return (
    <div>
      <div className="mx-auto max-w-container px-6 pt-6 pb-4 sm:pt-8 sm:pb-6 lg:px-10">
        {/* Client design 2026-12-02: the title in a rounded navy bar, as wide
            as the cards below it */}
        <h2 className="rounded-2xl bg-[#17223a] px-7 py-3 text-white sm:px-12 sm:py-4">
          <span className="block font-body text-3xl leading-tight font-bold uppercase sm:text-4xl">{t("pageTitle")}</span>
        </h2>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)]">
          <ContactInfo />
          <ContactForm />
        </div>

        <div className="relative mt-5 h-[280px] overflow-hidden rounded-[1.75rem] bg-paper-2 sm:h-[340px]">
          <iframe
            title={tInfo("mapTitle")}
            src={`https://www.google.com/maps?q=${q}&z=15&output=embed`}
            className="absolute inset-0 h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
