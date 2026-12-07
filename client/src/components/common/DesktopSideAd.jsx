import React, { useEffect, useRef, useState } from "react";

/**
 * DesktopSideAd - A UX-safe right-section ad unit for desktop, laptop, and monitor screens.
 *
 * Characteristics:
 * - Hidden on mobile and small devices (`hidden xl:block` or `hidden lg:block`).
 * - Displays completely without clipping on wide screens.
 * - Non-blocking SPA mount with duplicate push protection.
 * - Zero Layout Shift (CLS = 0) with reserved minimum dimensions.
 * - Auto-collapses via MutationObserver if AdSense returns `data-ad-status="unfilled"`.
 * - Clean neo-brutalist container with policy-compliant "Advertisement" label.
 */
export default function DesktopSideAd({
  slotId = "7753092731",
  format = "auto",
  sticky = true,
  className = "",
  height = "min(calc(100vh - 11rem), 520px)",
  width = "240px",
  isEligible = true,
}) {
  const insRef = useRef(null);
  const pushedRef = useRef(false);
  const [isUnfilled, setIsUnfilled] = useState(false);

  useEffect(() => {
    const insEl = insRef.current;
    if (!insEl) return;

    if (insEl.getAttribute("data-ad-status") === "unfilled") {
      setIsUnfilled(true);
      return;
    }

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.type === "attributes" &&
          mutation.attributeName === "data-ad-status"
        ) {
          const status = insEl.getAttribute("data-ad-status");
          if (status === "unfilled") {
            setIsUnfilled(true);
          }
        }
      }
    });

    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const insEl = insRef.current;
    if (!insEl || !isEligible) return;

    const timer = setTimeout(() => {
      if (pushedRef.current) return;

      try {
        if (
          !insEl.isConnected ||
          insEl.getClientRects().length === 0 ||
          insEl.getAttribute("data-adsbygoogle-status")
        ) return;

        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      } catch (err) {
        console.debug("AdSense DesktopSideAd push error:", err?.message);
      }
    }, 60);

    return () => clearTimeout(timer);
  }, [isEligible]);

  if (isUnfilled) {
    return null;
  }

  return (
    <aside
      aria-label="Sponsored Content"
      className={`shrink-0 ${sticky ? "sticky top-20" : ""} ${className || "hidden xl:block"}`}
      style={{
        width: width === "100%" ? "100%" : width,
        maxHeight: height,
        height: height,
      }}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-900 bg-white p-2.5 shadow-[3px_3px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[3px_3px_0px_#ffffff] text-center">
        <span className="mb-1 shrink-0 block text-[10px] font-bold tracking-widest text-zinc-400 uppercase dark:text-zinc-500">
          Advertisement
        </span>

        <div className="flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-zinc-300/70 bg-zinc-50/60 p-1 dark:border-zinc-800 dark:bg-zinc-900/40">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{
              display: "block",
              width: "100%",
              height: "100%",
              maxHeight: "100%",
              textAlign: "center",
              overflow: "hidden",
            }}
            data-ad-client="ca-pub-3448484444007213"
            data-ad-slot={slotId}
            data-ad-format={format}
            data-full-width-responsive="false"
          />
        </div>
      </div>
    </aside>
  );
}
