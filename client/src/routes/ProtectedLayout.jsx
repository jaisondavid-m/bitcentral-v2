import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Navbar from "@/components/layout/NavBar.jsx";
import Footer from "@/components/layout/Footer.jsx";
import DesktopSideAd from "@/components/common/DesktopSideAd.jsx";
import PageBottomAd from "@/components/common/PageBottomAd.jsx";
import { PersistentAdLayoutProvider } from "@/components/common/PersistentAdContext.jsx";
import { ARE_ADS_DISABLED } from "@/config/ads.js";

function ProtectedLayout() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1280px)").matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1280px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-blue-700"
      >
        Skip to main content
      </a>
      <Navbar />
      <div id="main-content" role="main" className="min-h-[calc(100vh-14rem)] bg-[#f8fafc] dark:bg-[#090d16] text-zinc-900 dark:text-zinc-50 transition-colors">
        <PersistentAdLayoutProvider>
          <div className={`mx-auto w-full ${ARE_ADS_DISABLED ? "max-w-7xl" : "max-w-[1600px] xl:px-4"}`}>
            <div className="flex flex-col xl:flex-row items-start gap-4 xl:gap-5">
              <div className="w-full min-w-0 flex-1">
                <Outlet />
                <PageBottomAd isShell />
              </div>
              {!ARE_ADS_DISABLED && (
                <DesktopSideAd
                  className="hidden xl:block mt-6"
                  sticky={true}
                  width="240px"
                  height="min(calc(100vh - 11rem), 520px)"
                  isEligible={isDesktop}
                />
              )}
            </div>
          </div>
        </PersistentAdLayoutProvider>
      </div>
      <Footer />
    </>
  );
}

export default ProtectedLayout;
