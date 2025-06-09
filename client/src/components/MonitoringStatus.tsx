import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Power, PowerOff } from "lucide-react";
import StatusDistributionChart from "@/components/StatusDistributionChart";
import ActivityTimeline from "@/components/ActivityTimeline";
import { CheckHistoryWithDomain } from "@/types";

const MonitoringStatus = () => {
  const [isMonitoringActive, setIsMonitoringActive] = useState<boolean>(false);
  
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/dashboard/stats'],
  });
  
  const { data: recentChecks, isLoading: checksLoading } = useQuery<CheckHistoryWithDomain[]>({
    queryKey: ['/api/history/recent'],
  });
  
  const isLoading = statsLoading || checksLoading;

  // Load monitoring status from localStorage
  useEffect(() => {
    const savedMonitoringStatus = localStorage.getItem('monitoring-active');
    if (savedMonitoringStatus) {
      setIsMonitoringActive(savedMonitoringStatus === 'true');
    }
  }, []);

  // Format time to Jakarta timezone
  const formatJakartaTime = (date: Date) => {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(date);
  };
  
  // Calculate time since last check
  const getLastCheckTime = () => {
    if (!recentChecks || recentChecks.length === 0) {
      return "Belum pernah";
    }
    
    const lastCheck = new Date(recentChecks[0].checkedAt);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - lastCheck.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return "Baru saja";
    if (diffMinutes === 1) return "1 menit yang lalu";
    return `${diffMinutes} menit yang lalu`;
  };

  return (
    <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Auto Monitoring</h2>
          <Badge 
            variant={isMonitoringActive ? "default" : "destructive"}
            className="flex items-center gap-1"
          >
            {isMonitoringActive ? (
              <Power className="h-3 w-3" />
            ) : (
              <PowerOff className="h-3 w-3" />
            )}
            {isMonitoringActive ? "AKTIF" : "MATI"}
          </Badge>
        </div>
        <Link href="/monitoring" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Kelola monitoring
        </Link>
      </div>
      
      {/* Monitoring header with status */}
      <div className={`px-6 py-4 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 ${
        isMonitoringActive 
          ? 'bg-green-50 dark:bg-green-900/20' 
          : 'bg-red-50 dark:bg-red-900/20'
      }`}>
        <div className="flex items-center">
          <span className={`h-3 w-3 rounded-full ${
            isMonitoringActive 
              ? 'bg-green-500 status-pulse' 
              : 'bg-red-500'
          }`}></span>
          <span className="ml-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            {isMonitoringActive ? 'Monitoring aktif' : 'Monitoring tidak aktif'} untuk {isLoading ? "..." : stats?.monitoringActive || 0} domain
          </span>
        </div>
        <div className="text-right">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            Cek terakhir: {isLoading ? "..." : getLastCheckTime()}
          </div>
          <div className="text-xs text-gray-400 dark:text-gray-500">
            {formatJakartaTime(new Date())} WIB
          </div>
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
