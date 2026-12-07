import { getTranslations } from "next-intl/server";
import { ArrowUpRight, Images } from "lucide-react";
import { cn } from "@/lib/utils";

/** "Ver todas as fotos" (client 2026-12-07): the event's full gallery lives
 * on another site; this button leads there, in a new tab. */
export async function SeeAllPhotos({ url, tone = "light", className }: { url: string; tone?: "light" | "dark"; className?: string }) {
  const t = await getTranslations("galeria");
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red",
        tone === "dark"
          ? "bg-white text-brand-navy hover:bg-brand-red hover:text-white"
          : "bg-brand-red text-white hover:bg-brand-navy",
        className,
      )}
    >
      <Images aria-hidden size={16} />
      {t("seeAll")}
      <ArrowUpRight aria-hidden size={16} />
    </a>
  );
}
