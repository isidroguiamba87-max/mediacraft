import Image from "next/image";
import { Link } from "@/config/i18n";
import { Nav } from "./Nav";
import { FollowMenu } from "./FollowMenu";
import { LangSwitcher } from "./LangSwitcher";
import { HeroVideoReplayButton } from "./HeroVideoReplayButton";

export function Header() {
  return (
    // Fixed and always visible on the one-page site (2026-11-11) — the old
    // ScrollFadeHeader (faded out while scrolling) is no longer used here.
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      {/* Same side gutters as the home hero cards (px-6 / sm:px-10 /
          xl:px-16; tighter at lg so all six links fit), so the logo lines up with their left edge and the
          language pill with their right edge at any width. */}
      <div className="relative flex h-20 items-center justify-between gap-3 px-6 sm:px-10 lg:px-6 xl:px-16">
        {/* Navy logo straight on the white bar, the nav pills right after it
            (client design 2026-11-29) */}
        <div className="flex items-center gap-4 xl:gap-7">
        <Link href="/" className="shrink-0" aria-label="Media Craft">
          <Image
            src="/logo/logo-navy.png"
            alt="Media Craft"
            width={3914}
            height={1138}
            priority
            className="h-7 w-auto sm:h-10 lg:h-8 xl:h-10"
          />
        </Link>

        <Nav className="hidden lg:flex" />
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <HeroVideoReplayButton />
          <FollowMenu />
          <LangSwitcher />
        </div>
      </div>
    </header>
  );
}
