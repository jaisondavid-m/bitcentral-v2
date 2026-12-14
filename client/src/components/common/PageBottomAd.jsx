import { useCallback, useEffect, useState } from "react";
import AdSenseUnit from "./AdSenseUnit.jsx";

const desktopSlotIds = ["1739341970", "4812373661"];
const mobileSlotId = "8057338318";
const desktopMediaQuery = "(min-width: 1024px)";

export default function PageBottomAd({ className = "" }) {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia(desktopMediaQuery).matches
  );
  const [unfilledSlots, setUnfilledSlots] = useState({});

  useEffect(() => {
    const mediaQuery = window.matchMedia(desktopMediaQuery);
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  const handleUnfilled = useCallback((slotId) => {
    setUnfilledSlots((previous) => (
      previous[slotId] ? previous : { ...previous, [slotId]: true }
    ));
  }, []);

  const visibleSlots = isDesktop ? desktopSlotIds : [mobileSlotId];
  if (visibleSlots.every((slotId) => unfilledSlots[slotId])) return null;

  return (
    <aside aria-label="Advertisement" className={`my-8 w-full px-4 ${className}`}>
      <div className="mx-auto max-w-4xl overflow-hidden text-center">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
          Advertisement
        </span>
        <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleSlots.map((slotId) => (
            <AdSenseUnit
              key={slotId}
              slotId={slotId}
              onUnfilled={handleUnfilled}
              className="flex min-h-[250px] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-zinc-300/70 bg-white/60 p-2 dark:border-zinc-800 dark:bg-zinc-900/40"
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
