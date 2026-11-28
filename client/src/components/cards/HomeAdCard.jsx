import React, { useEffect, useRef } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";

/**
 * Native in-grid ad card strictly bounded to standard card dimensions.
 * Uses `data-ad-format="rectangle"` and `data-full-width-responsive="false"`
 * to prevent Google from serving oversized 600px skyscrapers.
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
      className="group flex flex-col justify-between h-full max-h-[290px] sm:max-h-[380px] overflow-hidden rounded-xl sm:rounded-2xl border border-zinc-900 bg-white p-3.5 sm:p-4.5 md:p-5 shadow-[2px_2px_0px_#18181b] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#18181b] dark:border-white dark:bg-[#111827] dark:shadow-[2px_2px_0px_#ffffff] dark:hover:shadow-[4px_4px_0px_#ffffff]"
    >
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Ad display frame - bounded height so it cannot stretch the row */}
        <div className="relative w-full h-36 sm:h-44 md:h-48 lg:h-52 max-h-[144px] sm:max-h-[208px] mx-auto overflow-hidden rounded-xl border border-zinc-900 bg-zinc-100 dark:border-white dark:bg-zinc-800/60 shadow-[1.5px_1.5px_0px_#18181b] dark:shadow-[1.5px_1.5px_0px_#ffffff] mb-2 sm:mb-3 shrink-0 flex items-center justify-center p-0.5">
          <ins
            className="adsbygoogle"
            style={{
              display: "inline-block",
              width: "100%",
              height: "100%",
              maxHeight: "100%",
              textAlign: "center",
              overflow: "hidden",
            }}
            data-ad-client="ca-pub-3448484444007213"
            data-ad-slot={slotId}
            data-ad-format="rectangle"
            data-full-width-responsive="false"
          />
        </div>

        {/* Feature Title */}
        <div className="flex items-center justify-between gap-1.5 min-h-[2rem] sm:min-h-0">
          <h3 className="line-clamp-1 text-xs font-black sm:text-base tracking-tight text-zinc-900 dark:text-zinc-50">
            Featured Partner
          </h3>
          <span className="shrink-0 inline-flex items-center gap-0.5 rounded border border-zinc-900 bg-amber-300 px-1.5 py-0.5 text-[9px] font-black uppercase text-zinc-900 shadow-[1px_1px_0px_#18181b] dark:border-white dark:bg-amber-400 dark:shadow-[1px_1px_0px_#ffffff]">
            <Sparkles className="h-2.5 w-2.5 stroke-[2.5]" />
            Ad
          </span>
        </div>

        {/* Description */}
        <p className="hidden sm:block mt-1 line-clamp-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Relevant tools and offers curated for students.
        </p>
      </div>

      {/* Action Button */}
      <div className="mt-2.5 sm:mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg sm:rounded-xl border border-zinc-900 bg-blue-600 px-3 py-2 sm:py-2.5 text-xs sm:text-sm font-black text-white shadow-[2px_2px_0px_#18181b] transition-all hover:bg-blue-700 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none dark:border-white dark:shadow-[2px_2px_0px_#ffffff] cursor-pointer shrink-0">
        <span>Sponsored</span>
        <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 stroke-[2.5]" />
      </div>
    </article>
  );
}

export default HomeAdCard;
