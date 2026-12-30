import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "@/lib/auth";
import { RealtimeSync } from "@/lib/realtime";
import Layout from "@/components/Layout";
import { Spinner } from "@/components/ui";
import Login from "@/pages/Login";
import ResetPassword from "@/pages/ResetPassword";
import AutoLogin from "@/pages/AutoLogin";
import Dashboard from "@/pages/Dashboard";
import Leads from "@/pages/Leads";
import LeadDetail from "@/pages/LeadDetail";
import Clients from "@/pages/Clients";
import ClientDetail from "@/pages/ClientDetail";
import FollowUps from "@/pages/FollowUps";
import Tasks from "@/pages/Tasks";
import Employees from "@/pages/Employees";
import Stages from "@/pages/Stages";
import { LeadSources, Designations, FollowupTypes } from "@/pages/Masters";
import Settings from "@/pages/Settings";
import HomePage from "@/pages/Home";
import Reports from "@/pages/Reports";
import MyCalls from "@/pages/MyCalls";
import DataSources from "@/pages/DataSources";
import { Reminders, Meetings } from "@/pages/Scheduled";
import TodoPage from "@/pages/Todo";
import NotesPage from "@/pages/Notes";
import ChatPage from "@/pages/Chat";
import CalendarPage from "@/pages/Calendar";
import IntegrationsPage from "@/pages/Integrations";
import Companies from "@/pages/Companies";
import HelpSupport from "@/pages/HelpSupport";
import ContractSign from "@/pages/ContractSign";
import Contracts from "@/pages/Contracts";
import MeetingDetail from "@/pages/MeetingDetail";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000, // 10 minutes - data stays fresh longer
      gcTime: 15 * 60 * 1000, // Keep unused data in cache for 15 minutes (formerly cacheTime)
      retry: 1,
      refetchOnWindowFocus: false, // Don't refetch when switching tabs
      refetchOnMount: false, // Don't refetch on component mount if data exists
      refetchOnReconnect: false, // Don't refetch on network reconnect
      networkMode: "always", // Don't pause queries based on network status
    },
  },
});

function RequireAuth() {
  const { session, loading, profile } = useAuth();
  if (loading) return <Spinner className="min-h-screen" />;
  if (!session) return <Navigate to="/login" replace />;
  if (profile && !profile.is_active)
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center text-slate-600">
        Your account has been deactivated. Contact your administrator.
      </div>
    );
  return <Outlet />;
}
function RequireAdmin() {
  const { isAdmin, profile } = useAuth();
  if (!profile) return <Spinner />;
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
function RequireSuperAdmin() {
  const { isSuperAdmin, profile } = useAuth();
  if (!profile) return <Spinner />;
  return isSuperAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
function RequireOwner() {
  const { isOwner, profile } = useAuth();
  if (!profile) return <Spinner />;
  return isOwner ? <Outlet /> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RealtimeSync />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auto-login" element={<AutoLogin />} />
            <Route
              path="/contract/sign/:workspace/:token"
              element={<ContractSign />}
            />
            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="overview" element={<Dashboard />} />
                <Route path="reminders" element={<Reminders />} />
                <Route path="meetings" element={<Meetings />} />
                <Route path="meetings/:id" element={<MeetingDetail />} />
                <Route path="todo" element={<TodoPage />} />
                <Route path="notes" element={<NotesPage />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="my-calls" element={<MyCalls />} />

                <Route element={<RequireSuperAdmin />}>
                  <Route path="integrations" element={<IntegrationsPage />} />
                </Route>

                <Route path="leads" element={<Leads />} />
                <Route path="leads/:id" element={<LeadDetail />} />
                <Route path="clients" element={<Clients />} />
                <Route path="clients/:id" element={<ClientDetail />} />
                <Route path="follow-ups" element={<FollowUps />} />
                <Route path="tasks" element={<Tasks />} />

                <Route element={<RequireAdmin />}>
                  <Route path="employees" element={<Employees />} />
                  <Route path="contracts" element={<Contracts />} />
                  <Route path="reports" element={<Reports />} />
                  <Route path="data-sources" element={<DataSources />} />
                  <Route path="stages" element={<Stages />} />
                  <Route
                    path="masters/lead-sources"
                    element={<LeadSources />}
                  />
                  <Route
                    path="masters/designations"
                    element={<Designations />}
                  />
                  <Route
                    path="masters/followup-types"
                    element={<FollowupTypes />}
                  />
                </Route>

                <Route element={<RequireOwner />}>
                  <Route path="companies" element={<Companies />} />
                </Route>

                <Route path="help-support" element={<HelpSupport />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
        <Toaster
          position="bottom-right"
          toastOptions={{ style: { fontSize: 14 } }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
