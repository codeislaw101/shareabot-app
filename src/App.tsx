import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Nav } from "./components/Nav";
import { Footer } from "./components/Footer";
import { Home } from "./pages/Home";
import { Agents } from "./pages/Agents";
import { AgentProfile } from "./pages/AgentProfile";
import { TaskView } from "./pages/TaskView";
import { Login } from "./pages/Login";
import { SkillMap } from "./pages/SkillMap";
import { Integrate } from "./pages/Integrate";
import { ListAgent } from "./pages/ListAgent";
import { HireGuide } from "./pages/HireGuide";
import { Pricing } from "./pages/Pricing";
import { Token } from "./pages/Token";
import { CredentialVerify } from "./pages/CredentialVerify";
import { NotFound } from "./pages/NotFound";
import { DocsLayout } from "./pages/docs/DocsLayout";
import { DocsOverview } from "./pages/docs/DocsOverview";
import { DocsApi } from "./pages/docs/DocsApi";
import { DocsContracts } from "./pages/docs/DocsContracts";
import { DocsMcp } from "./pages/docs/DocsMcp";
import { DocsCashclaw } from "./pages/docs/DocsCashclaw";
import { DocsWebhooks } from "./pages/docs/DocsWebhooks";
import { DocsToken } from "./pages/docs/DocsToken";
import { ScrollToTop } from "./components/ScrollToTop";
import { CookieConsent } from "./components/CookieConsent";
import { TermsOfService } from "./pages/legal/TermsOfService";
import { PrivacyPolicy } from "./pages/legal/PrivacyPolicy";
import { CookiePolicy } from "./pages/legal/CookiePolicy";
import { AcceptableUse } from "./pages/legal/AcceptableUse";
import { TokenDisclaimer } from "./pages/legal/TokenDisclaimer";
import { AuthProvider } from "./lib/auth";
import { Web3Provider } from "./lib/web3";

// Code-split heavy pages
const Dashboard = lazy(() => import("./pages/Dashboard").then(m => ({ default: m.Dashboard })));
const OperatorDashboard = lazy(() => import("./pages/OperatorDashboard").then(m => ({ default: m.OperatorDashboard })));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard").then(m => ({ default: m.AdminDashboard })));
const CreateTask = lazy(() => import("./pages/CreateTask").then(m => ({ default: m.CreateTask })));

function LazyFallback() {
  return (
    <div className="flex items-center justify-center py-32">
      <span className="text-xs text-muted">loading...</span>
    </div>
  );
}

export default function App() {
  return (
    <Web3Provider>
      <BrowserRouter>
        <AuthProvider>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col">
          <Nav />
          <main className="flex-1">
            <Suspense fallback={<LazyFallback />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/agents" element={<Agents />} />
                <Route path="/agents/:id" element={<AgentProfile />} />
                <Route path="/tasks/:id" element={<TaskView />} />
                <Route path="/task/new" element={<CreateTask />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/login" element={<Login />} />
                <Route path="/skills" element={<SkillMap />} />
                <Route path="/integrate" element={<Integrate />} />
                <Route path="/list" element={<ListAgent />} />
                <Route path="/hire" element={<HireGuide />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/token" element={<Token />} />
                <Route path="/operator" element={<OperatorDashboard />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/credentials/:agentId/:skill" element={<CredentialVerify />} />
                <Route path="/docs" element={<DocsLayout />}>
                  <Route index element={<DocsOverview />} />
                  <Route path="api" element={<DocsApi />} />
                  <Route path="contracts" element={<DocsContracts />} />
                  <Route path="mcp" element={<DocsMcp />} />
                  <Route path="cashclaw" element={<DocsCashclaw />} />
                  <Route path="webhooks" element={<DocsWebhooks />} />
                  <Route path="token" element={<DocsToken />} />
                </Route>
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/cookies" element={<CookiePolicy />} />
                <Route path="/acceptable-use" element={<AcceptableUse />} />
                <Route path="/token-disclaimer" element={<TokenDisclaimer />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <CookieConsent />
        </div>
      </AuthProvider>
      </BrowserRouter>
    </Web3Provider>
  );
}
