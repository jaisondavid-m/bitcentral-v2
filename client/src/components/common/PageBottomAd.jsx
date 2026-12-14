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

  const allSlots = [...desktopSlotIds, mobileSlotId];
  const visibleSlots = isDesktop ? desktopSlotIds : [mobileSlotId];
  if (visibleSlots.every((slotId) => unfilledSlots[slotId])) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={`relative left-1/2 my-8 w-screen max-w-none -translate-x-1/2 px-0 lg:static lg:left-auto lg:w-full lg:translate-x-0 lg:px-4 ${className}`}
    >
      <div className="mx-auto w-full max-w-4xl overflow-visible text-center">
        <span className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
          Advertisement
        </span>
        <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
          {allSlots.map((slotId) => {
            const isVisible = visibleSlots.includes(slotId);
            return (
              <AdSenseUnit
                key={slotId}
                slotId={slotId}
                enabled={isVisible}
                insClassName="!ml-0 !mr-0"
                onUnfilled={handleUnfilled}
                className={`${isVisible ? "flex" : "hidden"} min-h-[250px] w-full items-center justify-center overflow-visible rounded-xl border border-dashed border-zinc-300/70 bg-white/60 p-0 dark:border-zinc-800 dark:bg-zinc-900/40 lg:p-2`}
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
}
