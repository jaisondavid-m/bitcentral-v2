import React from "react";
import { Link } from "react-router-dom";
import PublicNav from "@/components/layout/PublicNav.jsx";
import PublicFooter from "@/components/layout/PublicFooter.jsx";
import PageBottomAd from "@/components/common/PageBottomAd.jsx";
import PageWithDesktopAd from "@/components/common/PageWithDesktopAd.jsx";

const sections = [
  {
    title: "1. Overview",
    content:
      "BIT CENTRAL respects your privacy. This Privacy Policy explains what information we collect, how we use it, and the choices you have when using our website and related services.",
  },
  {
    title: "2. Information We Collect",
    content:
      "We may collect information you provide directly, such as your name, email address, department, batch, login activity, and any message you send through our contact channels. We may also collect limited technical information such as browser type, device information, IP address, and usage data for security, analytics, and service improvement.",
  },
  {
    title: "3. How We Use Information",
    content:
      "We use information to operate and maintain the platform, authenticate users, personalize your experience, respond to inquiries, improve performance, prevent abuse, and comply with legal obligations. We may also use aggregated data to understand general usage trends.",
  },
  {
    title: "4. Third-Party Services",
    content:
      "We may use third-party services for analytics, hosting, authentication, and advertising features. These services are governed by their own terms and privacy practices.",
  },
  {
    title: "5. Cookies & Google AdSense Advertising",
    content:
      "Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to BIT Central or other websites. Google's use of advertising cookies enables it and its partners to serve ads to users based on their visit to our site and/or other sites on the Internet. Users may opt out of personalized advertising by visiting Google Ads Settings (https://www.google.com/settings/ads) or by visiting www.aboutads.info.",
  },
  {
    title: "6. Data Sharing",
    content:
      "We do not sell your personal information. We may share information with trusted service providers that help us run the platform, with legal authorities when required, or in connection with a merger, acquisition, or similar business event.",
  },
  {
    title: "7. Data Retention and Security",
    content:
      "We keep information only as long as necessary for the purposes described in this policy or as required by law. We use reasonable administrative, technical, and organizational safeguards, but no system is completely secure.",
  },
  {
    title: "8. Your Choices & Opt-Outs",
    content:
      "Depending on your location and applicable law, you may have rights to access, correct, delete, or restrict the use of your personal information. You may also opt out of targeted advertising cookies through your browser settings, Google Ad Settings, or your regional digital advertising choice tools.",
  },
  {
    title: "9. Children's Privacy",
    content:
      "Our services are intended for students and related institutional users. We do not knowingly collect personal information from children without appropriate authorization where required by law.",
  },
  {
    title: "10. Changes to This Policy",
    content:
      "We may update this Privacy Policy from time to time. When we do, we will revise the effective date below and post the updated version on this page.",
  },
];

function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-zinc-900 dark:bg-[#090d16] dark:text-zinc-50 transition-colors">
      <PublicNav />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <PageWithDesktopAd>
          <div className="rounded-2xl border border-zinc-900 bg-white p-8 shadow-[4px_4px_0px_#18181b] sm:p-10 dark:border-white dark:bg-[#111827] dark:shadow-[4px_4px_0px_#ffffff]">
          <div className="inline-flex items-center gap-2 rounded-lg border border-zinc-900 bg-blue-600 px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0px_#18181b] dark:border-white dark:shadow-[2px_2px_0px_#ffffff]">
            BIT CENTRAL
          </div>
          <h1 className="mt-4 text-3xl sm:text-4xl font-black text-zinc-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs font-bold text-zinc-500 dark:text-zinc-400">Effective date: August 24, 2026</p>
          <p className="mt-4 text-sm sm:text-base font-semibold leading-relaxed text-zinc-600 dark:text-zinc-300">
            Summary: This policy explains what BIT Central may collect from students and visitors, how the student portal uses that information, and how users can contact the developer about privacy questions.
          </p>
          <p className="mt-3 text-sm sm:text-base font-semibold leading-relaxed text-zinc-600 dark:text-zinc-300">
            BIT Central supports students of Bannari Amman Institute of Technology with academic resources, question banks, answer keys, mess menu information, and protected student tools.
          </p>

          <div className="mt-10 space-y-8">
            {sections.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-black text-zinc-900 dark:text-white">{section.title}</h2>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-zinc-600 dark:text-zinc-300">{section.content}</p>
              </section>
            ))}
          </div>

          <section className="mt-10 rounded-xl border border-zinc-900 bg-blue-50/40 p-6 shadow-[3px_3px_0px_#18181b] dark:border-white dark:bg-zinc-800/80 dark:shadow-[3px_3px_0px_#ffffff]">
            <h2 className="text-lg font-black text-zinc-900 dark:text-white">Contact Us</h2>
            <p className="mt-2 text-sm font-semibold leading-relaxed text-zinc-600 dark:text-zinc-300">
              If you have questions about this Privacy Policy, contact the developer at{" "}
              <a className="font-black text-blue-600 hover:underline dark:text-blue-400" href="mailto:developer@bitsathy.in">
                developer@bitsathy.in
              </a>{" "}
              or visit our{" "}
              <Link className="font-black text-blue-600 hover:underline dark:text-blue-400" to="/contact">
                Contact & Feedback page
              </Link>.
            </p>
          </section>

          <nav className="mt-8 flex flex-wrap gap-4 text-xs font-black uppercase tracking-wider" aria-label="Related public pages">
            <Link className="text-blue-600 hover:underline dark:text-blue-400" to="/about">About</Link>
            <Link className="text-blue-600 hover:underline dark:text-blue-400" to="/features">Features</Link>
            <Link className="text-blue-600 hover:underline dark:text-blue-400" to="/faq">FAQ</Link>
            <Link className="text-blue-600 hover:underline dark:text-blue-400" to="/contact">Contact</Link>
          </nav>
            <PageBottomAd />
          </PageWithDesktopAd>
        </div>
      </div>

      <PublicFooter />
    </main>
  );
}

export default PrivacyPolicy;
