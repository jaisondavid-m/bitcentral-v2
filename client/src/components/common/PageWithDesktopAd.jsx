import React from "react";
import DesktopSideAd from "./DesktopSideAd.jsx";

/**
 * PageWithDesktopAd - Wraps page content with a dedicated right-section ad on desktop/laptop views.
 *
 * - Mobile / Tablet (< 1280px): Right ad is completely hidden (`hidden xl:block`), content takes 100% width.
 * - Desktop / Laptop (>= 1280px): Content sits on the left with full responsiveness (`flex-1 min-w-0`), and a dedicated 280px DesktopSideAd sits on the right.
 * - Each page gets its own unique ad instance that unmounts and remounts with route changes (no shared layout state).
 */
export default function PageWithDesktopAd({
  children,
  className = "",
  adClassName = "hidden xl:block",
  adSticky = true,
  adWidth = "280px",
  adHeight = "calc(100vh - 7.5rem)",
}) {
  return (
    <div className={`flex flex-col xl:flex-row items-start gap-6 ${className}`}>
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
