import { useEffect, useRef } from "react";
import { ARE_ADS_DISABLED } from "@/config/ads.js";

const ADSENSE_SCRIPT_URL =
  "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3448484444007213";

function ensureAdSenseScript() {
  window.adsbygoogle = window.adsbygoogle || [];

  if (!document.querySelector('script[src*="/pagead/js/adsbygoogle.js"]')) {
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = ADSENSE_SCRIPT_URL;
    document.head.appendChild(script);
  }
}

export default function useAdSensePush(insRef, enabled = true) {
  const pushedRef = useRef(false);

  useEffect(() => {
    const insEl = insRef.current;
    if (ARE_ADS_DISABLED || !enabled || !insEl) return undefined;

    let timer;
    let intersectionObserver;

    const pushAd = () => {
      if (
        pushedRef.current ||
        !insEl.isConnected ||
        insEl.getClientRects().length === 0 ||
        insEl.getAttribute("data-adsbygoogle-status")
      ) {
        return;
      }

      try {
        ensureAdSenseScript();
        window.adsbygoogle.push({});
        pushedRef.current = true;
      } catch (error) {
        console.debug("AdSense unit push error:", error?.message);
      }
    };

    if (typeof window.IntersectionObserver === "function") {
      intersectionObserver = new window.IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        intersectionObserver.disconnect();
        timer = window.setTimeout(pushAd, 60);
      }, { rootMargin: "300px 0px" });
      intersectionObserver.observe(insEl.parentElement || insEl);
    } else {
      timer = window.setTimeout(pushAd, 60);
    }

    return () => {
      window.clearTimeout(timer);
      intersectionObserver?.disconnect();
    };
  }, [enabled, insRef]);
}
