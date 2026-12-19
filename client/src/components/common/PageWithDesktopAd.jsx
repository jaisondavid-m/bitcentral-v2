import React, { useEffect, useState } from "react";
import DesktopSideAd from "./DesktopSideAd.jsx";
import { useHasPersistentAdLayout } from "./PersistentAdContext.jsx";
import { ARE_ADS_DISABLED } from "@/config/ads.js";

/**
 * PageWithDesktopAd - Wraps page content with a dedicated right-section ad on desktop/laptop views.
 *
 * - Mobile / Tablet (< 1280px): Right ad is completely hidden (`hidden xl:block`), content takes 100% width.
 * - Desktop / Laptop (>= 1280px): Content sits on the left with full responsiveness (`flex-1 min-w-0`), and a dedicated 240px DesktopSideAd sits on the right.
 * - Right Margin: Eliminates excess right-side dead space (`xl:-mr-6`) to keep the ad nicely aligned towards the edge and minimize distraction.
 * - Each page gets its own unique ad instance that unmounts and remounts with route changes (no shared layout state).
 */
export default function PageWithDesktopAd({
  children,
  className = "",
  adClassName = "hidden xl:block",
  adSticky = true,
  adWidth = "240px",
  adHeight = "min(calc(100vh - 11rem), 520px)",
}) {
  const hasPersistentShell = useHasPersistentAdLayout();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    if (ARE_ADS_DISABLED || hasPersistentShell) return undefined;
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);

    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, [hasPersistentShell]);

  if (ARE_ADS_DISABLED || hasPersistentShell) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className="flex flex-col xl:flex-row items-start gap-4 xl:gap-5 xl:-mr-6">
      <div className={`w-full min-w-0 flex-1 ${className}`}>
        {children}
      </div>
      <DesktopSideAd
        className={adClassName}
        sticky={adSticky}
        width={adWidth}
        height={adHeight}
        isEligible={isDesktop}
      />
    </div>
  );
}
