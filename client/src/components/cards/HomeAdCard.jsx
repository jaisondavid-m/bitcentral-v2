import React, { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";

/**
 * Responsive in-grid ad banner matching BitCentral's neo-brutalist theme.
 * Uses `col-span-full` so it spans across the entire grid row after the 6th card.
 * This prevents squishing the ad or stretching sibling cards in the grid.
 */
export function HomeAdCard({ slotId = "1109848676" }) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (pushedRef.current) return;
    try {
      if (typeof window !== "undefined") {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      }
    } catch (err) {
      console.debug("AdSense HomeCard push:", err?.message);
    }
  }, []);

  return (
    <article
      aria-label="Sponsored Content"
      className="col-span-full group relative flex flex-col justify-between overflow-hidden rounded-xl sm:rounded-2xl border border-zinc-900 bg-amber-50/40 p-3 sm:p-4 shadow-[2px_2px_0px_#18181b] transition-all dark:border-white dark:bg-[#111827] dark:shadow-[2px_2px_0px_#ffffff] my-1 sm:my-2"
    >
      {/* Top Header: Badge & Sparkle */}
      <div className="flex items-center justify-between mb-2">
        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-900 bg-amber-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-zinc-900 shadow-[1.5px_1.5px_0px_#18181b] dark:border-white dark:bg-amber-400 dark:shadow-[1.5px_1.5px_0px_#ffffff]">
          <Sparkles className="h-3 w-3 stroke-[2.5]" />
          Sponsored
        </span>
        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest dark:text-zinc-500">
          Partner Promotion
        </span>
      </div>

      {/* Ad Content Area - full width horizontal responsive */}
      <div className="flex items-center justify-center w-full min-h-[90px] sm:min-h-[100px] overflow-hidden rounded-lg sm:rounded-xl border border-dashed border-zinc-300 bg-white/70 p-1 dark:border-zinc-700 dark:bg-zinc-900/60">
        <ins
          className="adsbygoogle"
          style={{ display: "block", width: "100%", textAlign: "center" }}
          data-ad-client="ca-pub-3448484444007213"
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </article>
  );
}

export default HomeAdCard;
