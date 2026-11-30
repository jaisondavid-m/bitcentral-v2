import { Outlet } from "react-router-dom";
import Navbar from "@/components/layout/NavBar.jsx";
import Footer from "@/components/layout/Footer.jsx";
import DesktopSideAd from "@/components/common/DesktopSideAd.jsx";

function ProtectedLayout() {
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
        <div className="mx-auto flex max-w-[1720px] justify-center px-0 2xl:px-4">
          <div className="w-full min-w-0 flex-1">
            <Outlet />
          </div>
          {/* Desktop Right Rail: Only displayed on wide desktop screens (2xl: >= 1536px) so laptops & mobiles maintain 100% spacious layout */}
          <div className="hidden 2xl:block w-[300px] shrink-0 pl-4 pt-6 pb-12">
            <DesktopSideAd className="block" sticky width="280px" minHeight="600px" />
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default ProtectedLayout;
