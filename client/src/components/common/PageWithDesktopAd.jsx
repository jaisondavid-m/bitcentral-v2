import React from "react";
import DesktopSideAd from "./DesktopSideAd.jsx";

/**
 * PageWithDesktopAd - Wraps page content with a dedicated right-section ad on desktop/laptop views.
 *
 * - Mobile / Tablet (< 1280px): Right ad is completely hidden (`hidden xl:block`), content takes 100% width.
 * - Desktop / Laptop (>= 1280px): Content sits on the left with full responsiveness (`flex-1 min-w-0`), and a dedicated 240px DesktopSideAd sits on the right.
 * - Right Margin: Eliminates excess right-side dead space (`xl:-mr-7`) to keep the ad nicely aligned towards the edge and minimize distraction.
 * - Each page gets its own unique ad instance that unmounts and remounts with route changes (no shared layout state).
 */
export default function PageWithDesktopAd({
  children,
  className = "",
  adClassName = "hidden xl:block",
  adSticky = true,
  adWidth = "240px",
  adHeight = "min(calc(100vh - 9.5rem), 560px)",
}) {
  return (
    <div className={`flex flex-col xl:flex-row items-start gap-4 xl:gap-5 xl:-mr-7 ${className}`}>
      <div className="w-full min-w-0 flex-1">
        {children}
      </div>
      <DesktopSideAd
        className={adClassName}
        sticky={adSticky}
        width={adWidth}
        height={adHeight}
      />
    </div>
  );
}
