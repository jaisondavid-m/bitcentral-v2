import React, { Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import FullScreenLoader from "@/components/common/FullScreenLoader.jsx";
import SEO from "@/components/common/SEO.jsx";
import NetworkStatusToast from "@/components/common/NetworkStatusToast.jsx";
import FloatingMenu from "@/components/layout/FloatingMenu.jsx";
import ErrorBoundary from "@/components/common/ErrorBoundary.jsx";
import { lazyWithRetry } from "@/utils/lazyWithRetry.js";
import { getRouteSeo } from "@/seo/routeSeo.js";
import { getCurrentUser } from "@/config/auth.js";
import { isAllowedEmail } from "@/services/authRules.js";

const Login = lazyWithRetry(() => import("@/pages/public/Login.jsx"));
const LandingPage = lazyWithRetry(() => import("@/pages/public/LandingPage.jsx"));
const Dashboard = lazyWithRetry(() => import("@/pages/student/Dashboard.jsx"));
const ProfileV2 = lazyWithRetry(() => import("@/pages/student/ProfileV2.jsx"));
const Home = lazyWithRetry(() => import("@/pages/student/Home.jsx"));
const About = lazyWithRetry(() => import("@/pages/public/About.jsx"));
const Developer = lazyWithRetry(() => import("@/pages/public/Developer.jsx"));
const Features = lazyWithRetry(() => import("@/pages/public/Features.jsx"));
const FAQ = lazyWithRetry(() => import("@/pages/public/FAQ.jsx"));
const Contact = lazyWithRetry(() => import("@/pages/public/Contact.jsx"));
const PrivacyPolicy = lazyWithRetry(() => import("@/pages/public/PrivacyPolicy.jsx"));
const Terms = lazyWithRetry(() => import("@/pages/public/Terms.jsx"));
const Disclaimer = lazyWithRetry(() => import("@/pages/public/Disclaimer.jsx"));
const GuidesIndex = lazyWithRetry(() => import("@/pages/public/GuidesIndex.jsx"));
const GuideDetail = lazyWithRetry(() => import("@/pages/public/GuideDetail.jsx"));
const Rpsite = lazyWithRetry(() => import("@/pages/student/Rpsite.jsx"));
const MessMenu = lazyWithRetry(() => import("@/pages/student/MessMenu.jsx"));
const PCDP = lazyWithRetry(() => import("@/pages/student/PCDP.jsx"));
const NotFound = lazyWithRetry(() => import("@/pages/NotFound.jsx"));
const LeaveDetails = lazyWithRetry(() => import("@/pages/student/LeaveDetails.jsx"));
const ExamHall = lazyWithRetry(() => import("@/pages/student/ExamHall.jsx"));
const ExamHallDownload = lazyWithRetry(() => import("@/pages/student/ExamHallDownload.jsx"));
const ExamHallMembers = lazyWithRetry(() => import("@/pages/student/ExamHallMembers.jsx"));
const SupportDev = lazyWithRetry(() => import("@/pages/student/SupportDev.jsx"));
const WifiDetails = lazyWithRetry(() => import("@/pages/student/WifiDetails.jsx"));
const FacultyDirectory = lazyWithRetry(() => import("@/pages/student/FacultyDirectory.jsx"));
const FAQQuestions = lazyWithRetry(() => import("@/pages/student/FAQQuestions.jsx"));

const AuthScope = lazyWithRetry(() => import("../routes/AuthScope.jsx"));
const ProtectedRoute = lazyWithRetry(() => import("../routes/ProtectedRoute.jsx"));
const AdminRoute = lazyWithRetry(() => import("../routes/AdminRoute.jsx"));
const ProtectedLayout = lazyWithRetry(() => import("../routes/ProtectedLayout.jsx"));

const AdminDashboard = lazyWithRetry(() => import("@/pages/admin/AdminDashboard.jsx"));

function App() {
  const location = useLocation();

  const currentMeta = getRouteSeo(location.pathname);
  const storedUser = getCurrentUser();
  const isLoggedIn = Boolean(storedUser && isAllowedEmail(storedUser?.email));

  const protectedRoutePrefixes = [
    "/home",
    "/faq-questions",
    "/dashboard",
    "/admin",
    "/profile",
    "/faculty-directory",
    "/rpsite",
    "/pcdp",
    "/exam-hall",
    "/exam-hall-manual",
    "/leavedetails",
    "/mess",
    "/support-dev",
    ...(isLoggedIn ? ["/about"] : []),
  ];
  const isProtectedRoute = protectedRoutePrefixes.some(
    (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
  );
  const isPublicUiRoute = !isProtectedRoute;

  // useEffect(() => {
  //   const handleKeyDown = (e) => {
  //     const key = (e.key || "").toLowerCase();

  //     // Block F12
  //     if (e.key === "F12") {
  //       e.preventDefault();
  //       e.stopPropagation();
  //       return false;
  //     }

  //     // Block Ctrl/Cmd + Shift + [I/J/C/K]
  //     if ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === "i" || key === "j" || key === "c" || key === "k")) {
  //       e.preventDefault();
  //       e.stopPropagation();
  //       return false;
  //     }

  //     // Block Ctrl/Cmd + U (view source) and Ctrl/Cmd + S (save)
  //     if ((e.ctrlKey || e.metaKey) && (key === "u" || key === "s")) {
  //       e.preventDefault();
  //       e.stopPropagation();
  //       return false;
  //     }
  //   };

  //   const handleContext = (e) => {
  //     e.preventDefault();
  //     e.stopPropagation();
  //     return false;
  //   };

  //   // Best-effort devtools detection by measuring window sizes
  //   const checkDevTools = () => {
  //     try {
  //       const threshold = 160; // heuristic
  //       const widthDiff = window.outerWidth - window.innerWidth;
  //       const heightDiff = window.outerHeight - window.innerHeight;
  //       if (widthDiff > threshold || heightDiff > threshold) {
  //         // alert("Developer tools detected. Please close it to continue.");
  //       }
  //     } catch (err) {
  //       // ignore
  //     }
  //   };

  //   document.addEventListener("keydown", handleKeyDown, true);
  //   document.addEventListener("contextmenu", handleContext, true);
  //   window.addEventListener("resize", checkDevTools);
  //   const intervalId = setInterval(checkDevTools, 1500);

  //   return () => {
  //     document.removeEventListener("keydown", handleKeyDown, true);
  //     document.removeEventListener("contextmenu", handleContext, true);
  //     window.removeEventListener("resize", checkDevTools);
  //     clearInterval(intervalId);
  //   };
  // }, []);

  return (
    <>
      <SEO pathname={location.pathname} meta={currentMeta} />
      <ErrorBoundary>
        <Suspense fallback={<FullScreenLoader />}>
          <div className={`app-ui${isPublicUiRoute ? " public-ui" : ""}`}>
            <Routes>
            {/* Public */}
            <Route
              path="/login"
              element={
                <AuthScope>
                  <Login />
                </AuthScope>
              }
            />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
            <Route path="/guides" element={<GuidesIndex />} />
            <Route path="/guides/:slug" element={<GuideDetail />} />
            <Route path="/wifi-details" element={<WifiDetails />} />
            <Route
              path="/"  
              element={
                <AuthScope>
                  <LandingPage />
                </AuthScope>
              }
            />
            <Route
              path="/about"
              element={
                <AuthScope>
                  <About />
                </AuthScope>
              }
            />
            <Route path="/developer" element={<Developer />} />
            <Route path="/features" element={<Features />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/contact" element={<Contact />} />

            {/* Protected Layout */}
            <Route
              element={
                <AuthScope>
                  <ProtectedRoute>
                    <ProtectedLayout />
                  </ProtectedRoute>
                </AuthScope>
              }
            >
              <Route path="/home" element={<Home />} />
              <Route path="/faq-questions" element={<FAQQuestions />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/audit-logs"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/user-directory"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/directory-management"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/sponsors"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/cards"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/mess"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/leaves"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/lost-found"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/feedback"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/mail"
                element={
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                }
              />
              <Route path="/profile" element={<ProfileV2 />} />
              <Route path="/faculty-directory" element={<FacultyDirectory />} />
              <Route path="/rpsite" element={<Rpsite />} />
              <Route path="/pcdp" element={<PCDP />} />
              <Route path="/exam-hall" element={<ExamHallDownload />} />
              <Route path="/exam-hall-manual" element={<ExamHall />} />
              <Route path="/exam-hall/members" element={<ExamHallMembers />} />
              <Route path="/leavedetails" element={<LeaveDetails />} />
              <Route path="/mess" element={<MessMenu />} />
              <Route path="/support-dev" element={<SupportDev />} />

              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </Suspense>
      </ErrorBoundary>
      <NetworkStatusToast />
      <FloatingMenu />
    </>
  );
}

export default App;
