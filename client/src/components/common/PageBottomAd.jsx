import React, { useEffect, useRef, useState } from "react";

/**
 * UX-Safe Reusable Bottom-of-Page Ad Component.
 *
 * Requirements fulfilled:
 * 1. Exact AdSense credentials (ca-pub-3448484444007213 / slot 7753092731).
 * 2. Non-blocking SPA mount: Asynchronously pushes adsbygoogle in a timer to keep route changes
 *    instant and prevent duplicate TagErrors.
 * 3. Zero layout shift (CLS = 0): Reserves fixed minimum container height (min-h-[100px] sm:min-h-[90px]).
 * 4. Clean unfilled state: MutationObserver monitors `data-ad-status` attribute. If AdSense returns
 *    "unfilled", the container collapses completely so no blank space is shown.
 * 5. Comfortable visual separation: Generous margins/padding (my-8 px-4) with a subtle "Advertisement"
 *    label, keeping ads well away from interactive buttons and pagination.
 * 6. Responsive width containment: max-w-4xl mx-auto overflow-hidden prevents iframe horizontal scrolling.
 */
export default function PageBottomAd({ slotId = "7753092731", className = "" }) {
  const insRef = useRef(null);
  const pushedRef = useRef(false);
  const [isUnfilled, setIsUnfilled] = useState(false);

  useEffect(() => {
    const insEl = insRef.current;
    if (!insEl) return;

    // Check if already marked as unfilled
    if (insEl.getAttribute("data-ad-status") === "unfilled") {
      setIsUnfilled(true);
      return;
    }

    // Observe changes to data-ad-status to collapse immediately when AdSense returns unfilled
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

    // Asynchronous non-blocking SPA mount so route transitions complete smoothly
    const timer = setTimeout(() => {
      if (pushedRef.current) return;

      try {
        if (typeof window !== "undefined") {
          const isDone = insEl.getAttribute("data-adsbygoogle-status");
          if (!isDone) {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
            pushedRef.current = true;
          }
        }
      } catch (err) {
        console.debug("AdSense PageBottomAd push error:", err?.message);
      }
    }, 60);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  if (isUnfilled) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`w-full my-8 px-4 ${className}`}
    >
      <div className="mx-auto max-w-4xl overflow-hidden text-center">
        {/* Subtle, policy-compliant label */}
        <span className="mb-2 block text-[10px] font-bold tracking-widest text-zinc-400 uppercase dark:text-zinc-500">
          Advertisement
        </span>

        {/* Ad frame with fixed minimum height to prevent Cumulative Layout Shift */}
        <div className="flex min-h-[100px] sm:min-h-[90px] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-zinc-300/70 bg-white/60 p-2 dark:border-zinc-800 dark:bg-zinc-900/40">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: "block", width: "100%", textAlign: "center" }}
            data-ad-client="ca-pub-3448484444007213"
            data-ad-slot={slotId}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
}
