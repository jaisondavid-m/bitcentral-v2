import React, { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";

/**
 * Standard single-cell ad card matching BitCentral's neo-brutalist card size.
 * Fits into a single grid cell alongside other cards (1-col on mobile, 1-col on desktop).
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
      className="group flex flex-col justify-between h-full overflow-hidden rounded-xl sm:rounded-2xl border border-zinc-900 bg-white p-3.5 sm:p-4.5 md:p-5 shadow-[2px_2px_0px_#18181b] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[2px_2px_0px_#ffffff] dark:hover:shadow-[4px_4px_0px_#ffffff]"
    >
      <div className="flex-1 flex flex-col">
        {/* Top Header: Badge & Ad label */}
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-900 bg-amber-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-zinc-900 shadow-[1.5px_1.5px_0px_#18181b] dark:border-white dark:bg-amber-400 dark:shadow-[1.5px_1.5px_0px_#ffffff]">
            <Sparkles className="h-3 w-3 stroke-[2.5]" />
            Sponsored
          </span>
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest dark:text-zinc-500">
            Ad
          </span>
        </div>

        {/* Ad container inside the card */}
        <div className="flex-1 flex items-center justify-center w-full min-h-[140px] sm:min-h-[180px] overflow-hidden rounded-xl border border-dashed border-zinc-300/80 bg-zinc-50/70 p-1 dark:border-zinc-700/80 dark:bg-zinc-900/60 my-1">
          <ins
            className="adsbygoogle"
            style={{ display: "block", width: "100%", height: "100%", minHeight: "130px", textAlign: "center" }}
            data-ad-client="ca-pub-3448484444007213"
            data-ad-slot={slotId}
            data-ad-format="rectangle, auto"
            data-full-width-responsive="true"
          />
        </div>
      </div>

      {/* Bottom Footer Note */}
      <div className="mt-2 text-center">
        <span className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500">
          Partner Promotion
        </span>
      </div>
    </article>
  );
}

export default HomeAdCard;
