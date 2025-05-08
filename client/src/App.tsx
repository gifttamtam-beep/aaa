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

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/domains" component={DomainListPage} />
      <Route path="/checker" component={ManualCheckerPage} />
      <Route path="/monitoring" component={MonitoringPage} />
      <Route path="/history" component={HistoryPage} />
      <Route path="/notifications" component={NotificationsPage} />
      <Route path="/telegram" component={TelegramBotPage} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SidebarProvider>
        <TooltipProvider>
          <DashboardLayout>
            <Toaster />
            <Router />
          </DashboardLayout>
        </TooltipProvider>
      </SidebarProvider>
    </QueryClientProvider>
  );
}

export default App;
