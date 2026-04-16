import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { NavV2 as Nav } from "./components/NavV2";
import { FooterV2 as Footer } from "./components/FooterV2";
import { HomeV3 as Home } from "./pages/HomeV3";
import { Directory } from "./pages/Directory";
import { DirectoryProfile } from "./pages/DirectoryProfile";
import { RegisterAgent } from "./pages/RegisterAgent";
import { Login } from "./pages/Login";
import { UseCases } from "./pages/UseCases";
import { Agencies } from "./pages/Agencies";
import { ClaimAgent } from "./pages/ClaimAgent";
import { Blog } from "./pages/Blog";
import { BlogPost } from "./pages/BlogPost";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import { HomeV3 } from "./pages/HomeV3";
import { EditAgent } from "./pages/EditAgent";
import { NotFound } from "./pages/NotFound";
import { DocsLayout } from "./pages/docs/DocsLayout";
import { DocsOverview } from "./pages/docs/DocsOverview";
import { DocsApi } from "./pages/docs/DocsApi";
import { DocsSdk } from "./pages/docs/DocsSdk";
import { DocsContracts } from "./pages/docs/DocsContracts";
import { ScrollToTop } from "./components/ScrollToTop";
import { CookieConsent } from "./components/CookieConsent";
import { TermsOfService } from "./pages/legal/TermsOfService";
import { PrivacyPolicy } from "./pages/legal/PrivacyPolicy";
import { CookiePolicy } from "./pages/legal/CookiePolicy";
import { AcceptableUse } from "./pages/legal/AcceptableUse";
import { AuthProvider } from "./lib/auth";
import { Web3Provider } from "./lib/web3";

const Dashboard = lazy(() => import("./pages/Dashboard").then(m => ({ default: m.Dashboard })));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard").then(m => ({ default: m.AdminDashboard })));

function LazyFallback() {
  return (
    <div className="flex items-center justify-center py-32">
      <span className="text-sm text-muted">Loading...</span>
    </div>
  );
}

function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1">
        <Suspense fallback={<LazyFallback />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/directory" element={<Directory />} />
            <Route path="/directory/register" element={<RegisterAgent />} />
            <Route path="/directory/:handle" element={<DirectoryProfile />} />
            <Route path="/claim/:token" element={<ClaimAgent />} />
            <Route path="/use-cases" element={<UseCases />} />
            <Route path="/agencies" element={<Agencies />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/dashboard/edit/:handle" element={<EditAgent />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/docs" element={<DocsLayout />}>
              <Route index element={<DocsOverview />} />
              <Route path="sdk" element={<DocsSdk />} />
              <Route path="api" element={<DocsApi />} />
              <Route path="contracts" element={<DocsContracts />} />
            </Route>
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/cookies" element={<CookiePolicy />} />
            <Route path="/acceptable-use" element={<AcceptableUse />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <CookieConsent />
    </div>
  );
}

export default function App() {
  return (
    <Web3Provider>
      <BrowserRouter>
        <AuthProvider>
          <ScrollToTop />
          <AppLayout />
        </AuthProvider>
      </BrowserRouter>
    </Web3Provider>
  );
}
