import React from "react";
import PageBottomAd from "@/components/common/PageBottomAd.jsx";
import PageWithDesktopAd from "@/components/common/PageWithDesktopAd.jsx";

export default function AdminLayout({ children }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] dark:bg-[#090d16] text-zinc-900 dark:text-zinc-50 transition-colors pb-12">
      {/* Main Content Area */}
      <main className="mx-auto max-w-[1720px] px-3 sm:px-6 lg:px-8 py-6">
        <PageWithDesktopAd>
          {children}
          <PageBottomAd />
        </PageWithDesktopAd>
      </main>
    </div>
  );
}
