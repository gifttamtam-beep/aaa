import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import DashboardLayout from "@/layouts/DashboardLayout";
import Dashboard from "@/pages/Dashboard";
import DomainListPage from "@/pages/DomainListPage";
import ManualCheckerPage from "@/pages/ManualCheckerPage";
import MonitoringPage from "@/pages/MonitoringPage";
import HistoryPage from "@/pages/HistoryPage";
import NotificationsPage from "@/pages/NotificationsPage";
import TelegramBotPage from "@/pages/TelegramBotPage";
import SettingsPage from "@/pages/SettingsPage";
import { SidebarProvider } from "@/context/SidebarContext";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/lib/protected-route";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={HomePage} />
      <Route path="/auth" component={AuthPage} />
      
      {/* Protected routes */}
      <ProtectedRoute path="/dashboard" component={Dashboard} />
      <ProtectedRoute path="/domains" component={DomainListPage} />
      <ProtectedRoute path="/checker" component={ManualCheckerPage} />
      <ProtectedRoute path="/monitoring" component={MonitoringPage} />
      <ProtectedRoute path="/history" component={HistoryPage} />
      <ProtectedRoute path="/notifications" component={NotificationsPage} />
      <ProtectedRoute path="/telegram" component={TelegramBotPage} />
      <ProtectedRoute path="/settings" component={SettingsPage} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Toaster />
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AppContent() {
  const { user, isLoading } = useAuth();
  
  // If loading auth state, show a loading spinner
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  // Public routes (Homepage and Auth page) don't use the sidebar layout
  if (!user || window.location.pathname === "/" || window.location.pathname === "/auth") {
    return <Router />;
  }
  
  // Protected routes use the dashboard layout with sidebar
  return (
    <SidebarProvider>
      <TooltipProvider>
        <DashboardLayout>
          <Router />
        </DashboardLayout>
      </TooltipProvider>
    </SidebarProvider>
  );
}

export default App;
