import React, { useEffect, useRef } from "react";

/**
 * Full-width pre-footer responsive AdSense banner.
 * Designed with:
 * - Fixed min-height to prevent Cumulative Layout Shift (CLS)
 * - Clear "Advertisement" disclosure per Google policy
 * - Seamless light & dark mode styling matching BitCentral
 * - Error boundary protection (safe with ad-blockers)
 */
export default function FooterAd({ slotId }) {
  const adRef = useRef(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    // Only push once per mount and ensure adsbygoogle exists
    if (pushedRef.current) return;

    try {
      if (typeof window !== "undefined") {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      }
    } catch (err) {
      // Gracefully catch ad-blocker or duplicate push errors
      console.debug("AdSense push:", err?.message);
    }
  }, []);

  return (
    <aside
      aria-label="Sponsored Content"
      className="w-full border-t border-zinc-200/80 bg-slate-50/70 py-4 transition-colors dark:border-zinc-800/80 dark:bg-[#0c1222]"
    >
      <div className="mx-auto max-w-7xl px-4 text-center">
        {/* Subtle, policy-compliant label */}
        <span className="mb-2 block text-[10px] font-bold tracking-widest text-zinc-400 uppercase dark:text-zinc-500">
          Advertisement
        </span>

        {/* Ad container with minimum height to prevent layout shifts */}
        <div
          ref={adRef}
          className="mx-auto flex min-h-[90px] w-full max-w-5xl items-center justify-center overflow-hidden rounded-xl border border-dashed border-zinc-300/70 bg-white/60 p-2 dark:border-zinc-700/60 dark:bg-zinc-900/40"
        >
          <ins
            className="adsbygoogle"
            style={{ display: "block", width: "100%", textAlign: "center" }}
            data-ad-client="ca-pub-3448484444007213"
            data-ad-slot={slotId || "7753092731"}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
}
