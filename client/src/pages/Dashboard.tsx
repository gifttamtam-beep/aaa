import StatsOverview from "@/components/StatsOverview";
import RecentBlockedDomains from "@/components/RecentBlockedDomains";
import QuickDomainCheck from "@/components/QuickDomainCheck";
import MonitoringStatus from "@/components/MonitoringStatus";
import { Helmet } from "react-helmet";

const Dashboard = () => {
  return (
    <>
      <Helmet>
        <title>Dashboard - Nawala Checker</title>
        <meta name="description" content="Monitor domains against Indonesia's Internet Positif filtering system with real-time alerts and Telegram notifications." />
      </Helmet>
      
      {/* Stats Overview */}
      <StatsOverview />
      
      {/* Dashboard Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Blocked Domains */}
        <RecentBlockedDomains />
        
        {/* Quick Domain Check */}
        <QuickDomainCheck />
      </div>
      
      {/* Monitoring Status */}
      <MonitoringStatus />
    </>
  );
};

export default Dashboard;
