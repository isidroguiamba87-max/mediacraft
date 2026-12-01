import Image from "next/image";
import { Link } from "@/config/i18n";
import { Nav } from "./Nav";
import { LangSwitcher } from "./LangSwitcher";
import { HeroVideoReplayButton } from "./HeroVideoReplayButton";

export function Header() {
  return (
    // Fixed and always visible on the one-page site (2026-11-11) — the old
    // ScrollFadeHeader (faded out while scrolling) is no longer used here.
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      {/* Same side gutters as the home hero cards (px-6 / sm:px-10 /
          lg:px-16), so the logo lines up with their left edge and the
          language pill with their right edge at any width. */}
      <div className="relative flex h-20 items-center justify-between px-6 sm:px-10 lg:px-16">
        {/* Navy logo straight on the white bar, the nav pills right after it
            (client design 2026-11-29) */}
        <div className="flex items-center gap-8 lg:gap-10">
        <Link href="/" className="shrink-0" aria-label="Media Craft">
          <Image
            src="/logo/logo-navy.png"
            alt="Media Craft"
            width={3914}
            height={1138}
            priority
            className="h-9 w-auto sm:h-10"
          />
        </Link>

        <Nav className="hidden md:flex" />
        </div>

        <div className="flex items-center gap-3">
          <HeroVideoReplayButton />
          <LangSwitcher />
        </div>
      </div>
    </header>
  );
}
