import { useEffect, useRef, useState } from "react";

export default function AdSenseUnit({
  slotId,
  format = "auto",
  fullWidthResponsive = true,
  className = "",
  insClassName = "",
  onUnfilled,
}) {
  const insRef = useRef(null);
  const pushedRef = useRef(false);
  const [isUnfilled, setIsUnfilled] = useState(false);

  useEffect(() => {
    const insEl = insRef.current;
    if (!insEl) return undefined;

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

    const timer = setTimeout(() => {
      if (
        pushedRef.current ||
        !insEl.isConnected ||
        insEl.getClientRects().length === 0 ||
        insEl.getAttribute("data-adsbygoogle-status")
      ) return;

      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      } catch (error) {
        console.debug("AdSense unit push error:", error?.message);
      }
    }, 60);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [onUnfilled, slotId]);

  if (isUnfilled) return null;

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
