import { useEffect, useRef, useState } from "react";
import useAdSensePush from "./useAdSensePush.js";
import { ARE_ADS_DISABLED } from "@/config/ads.js";

export default function AdSenseUnit({
  slotId,
  format = "auto",
  fullWidthResponsive = true,
  enabled = true,
  className = "",
  insClassName = "",
  onUnfilled,
}) {
  const insRef = useRef(null);
  const [isUnfilled, setIsUnfilled] = useState(false);
  useAdSensePush(insRef, enabled);

  useEffect(() => {
    const insEl = insRef.current;
    if (!enabled || !insEl) return undefined;

    const markUnfilled = () => {
      setIsUnfilled(true);
      onUnfilled?.(slotId);
    };

    if (insEl.getAttribute("data-ad-status") === "unfilled") {
      markUnfilled();
      return undefined;
    }

    const observer = new MutationObserver((mutations) => {
      if (mutations.some((mutation) => mutation.attributeName === "data-ad-status") &&
        insEl.getAttribute("data-ad-status") === "unfilled") {
        markUnfilled();
      }
    });
    observer.observe(insEl, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
    });

    return () => observer.disconnect();
  }, [enabled, onUnfilled, slotId]);

  if (ARE_ADS_DISABLED || isUnfilled) return null;

  return (
    <div className={className}>
      <ins
        ref={insRef}
        className={`adsbygoogle ${insClassName}`}
        style={{ display: "block", width: "100%", textAlign: "center" }}
        data-ad-client="ca-pub-3448484444007213"
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
      />
    </div>
  );
}
