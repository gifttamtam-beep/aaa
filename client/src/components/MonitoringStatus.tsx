import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import StatusDistributionChart from "@/components/StatusDistributionChart";
import ActivityTimeline from "@/components/ActivityTimeline";
import { CheckHistoryWithDomain } from "@/types";

const MonitoringStatus = () => {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/dashboard/stats'],
  });
  
  const { data: recentChecks, isLoading: checksLoading } = useQuery<CheckHistoryWithDomain[]>({
    queryKey: ['/api/history/recent'],
  });
  
  const isLoading = statsLoading || checksLoading;
  
  // Calculate time since last check
  const getLastCheckTime = () => {
    if (!recentChecks || recentChecks.length === 0) {
      return "Never";
    }
    
    const lastCheck = new Date(recentChecks[0].checkedAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastCheck.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return "Just now";
    if (diffMinutes === 1) return "1 minute ago";
    return `${diffMinutes} minutes ago`;
  };

  return (
    <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white">Active Monitoring</h2>
        <Link href="/monitoring" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Manage monitoring
        </Link>
      </div>
      
      {/* Monitoring header with status */}
      <div className="px-6 py-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
        <div className="flex items-center">
          <span className="h-3 w-3 bg-green-500 rounded-full status-pulse"></span>
          <span className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            Monitoring active for {isLoading ? "..." : stats?.monitoringActive || 0} domains
          </span>
        </div>
        <div>
          <span className="text-xs text-gray-500 dark:text-gray-400">Last check: {isLoading ? "..." : getLastCheckTime()}</span>
        </div>
      </div>
      
      {/* Monitoring visualization */}
      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution Chart */}
          <StatusDistributionChart />
          
          {/* Recent Activity Timeline */}
          <ActivityTimeline />
        </div>
      </div>
    </div>
  );
};

export default MonitoringStatus;
