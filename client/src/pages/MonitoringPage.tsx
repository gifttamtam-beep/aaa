import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import { useAudioNotification } from "@/hooks/useAudioNotification";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, Clock, ListFilter, AlertTriangle, PieChart, LineChart, RefreshCw, Power, PowerOff } from "lucide-react";
import { PieChart as RechartsDonutChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { Domain } from "@/types";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import { useToast } from "@/hooks/use-toast";

const MonitoringPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [checkInterval, setCheckInterval] = useState<string>("30"); // Default 30 minutes
  const [nextCheckMinutes, setNextCheckMinutes] = useState<number>(28);
  const [isMonitoringActive, setIsMonitoringActive] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>("");
  const { toast } = useToast();
  const { playBlockedAlert } = useAudioNotification();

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

  // Real-time clock update
  useEffect(() => {
    const updateClock = () => {
      setCurrentTime(formatJakartaTime(new Date()));
    };
    
    updateClock(); // Initial update
    const interval = setInterval(updateClock, 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedInterval = localStorage.getItem('monitoring-check-interval');
    const savedMonitoringStatus = localStorage.getItem('monitoring-active');
    const savedNextCheck = localStorage.getItem('monitoring-next-check');
    
    if (savedInterval) {
      setCheckInterval(savedInterval);
    }
    
    if (savedMonitoringStatus) {
      setIsMonitoringActive(savedMonitoringStatus === 'true');
    }
    
    if (savedNextCheck && savedMonitoringStatus === 'true') {
      const nextCheckTime = new Date(savedNextCheck);
      const now = new Date();
      const diffMinutes = Math.floor((nextCheckTime.getTime() - now.getTime()) / (1000 * 60));
      setNextCheckMinutes(Math.max(0, diffMinutes));
    }
  }, []);

  // Countdown timer for next check
  useEffect(() => {
    if (!isMonitoringActive) return;
    
    const timer = setInterval(() => {
      setNextCheckMinutes(prev => {
        if (prev <= 0) {
          // Reset to interval when countdown reaches 0
          const intervalMinutes = parseInt(checkInterval);
          return intervalMinutes;
        }
        return prev - 1;
      });
    }, 60000); // Update every minute
    
    return () => clearInterval(timer);
  }, [isMonitoringActive, checkInterval]);

  // Update localStorage when interval changes
  useEffect(() => {
    localStorage.setItem('monitoring-check-interval', checkInterval);
  }, [checkInterval]);

  // Update localStorage when monitoring status changes
  useEffect(() => {
    localStorage.setItem('monitoring-active', isMonitoringActive.toString());
    if (isMonitoringActive) {
      const nextCheckTime = new Date();
      nextCheckTime.setMinutes(nextCheckTime.getMinutes() + parseInt(checkInterval));
      localStorage.setItem('monitoring-next-check', nextCheckTime.toISOString());
    } else {
      localStorage.removeItem('monitoring-next-check');
    }
  }, [isMonitoringActive, checkInterval]);
  
  const { data: domains, isLoading, error } = useQuery<Domain[]>({
    queryKey: ['/api/domains'],
  });
  
  const monitoredDomains = domains?.filter(domain => domain.isMonitored) || [];
  
  // Filter domains by search term and status
  const filteredDomains = monitoredDomains
    .filter(domain => domain.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(domain => filterStatus === "all" || domain.status === filterStatus);
  
  // Calculate status distribution for chart
  const statusCounts = monitoredDomains.reduce(
    (acc: Record<string, number>, domain) => {
      acc[domain.status] = (acc[domain.status] || 0) + 1;
      return acc;
    },
    {}
  );
  
  const chartData = Object.entries(statusCounts).map(([status, count]) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1),
    value: count,
  }));
  
  // Chart colors
  const COLORS: Record<string, string> = {
    Accessible: 'var(--chart-3)',
    Blocked: 'var(--chart-2)',
    Unknown: 'var(--chart-4)',
    Error: 'var(--chart-5)',
  };
  
  const handleRunMonitoring = () => {
    const newStatus = !isMonitoringActive;
    setIsMonitoringActive(newStatus);
    
    if (newStatus) {
      const intervalMinutes = parseInt(checkInterval);
      setNextCheckMinutes(intervalMinutes);
      toast({
        title: "Monitoring dimulai",
        description: `Monitoring aktif dengan interval ${getScheduleLabel(checkInterval)}.`,
      });
    } else {
      toast({
        title: "Monitoring dihentikan",
        description: "Auto monitoring telah dinonaktifkan.",
        variant: "destructive",
      });
    }
  };

  // Monitor for newly blocked domains
  useEffect(() => {
    if (domains) {
      const blockedDomains = domains.filter(domain => domain.status === 'blocked' && domain.isMonitored);
      
      // Store previous blocked count to detect changes
      const previousBlockedCount = parseInt(localStorage.getItem('previous-blocked-count') || '0');
      
      if (blockedDomains.length > previousBlockedCount) {
        // New domains have been blocked - play sound notification
        const newlyBlocked = blockedDomains.length - previousBlockedCount;
        playBlockedAlert();
        
        toast({
          title: "🚨 Nawala Alert!",
          description: `${newlyBlocked} domain(s) telah diblokir oleh Internet Positif`,
          variant: "destructive",
        });
      }
      
      localStorage.setItem('previous-blocked-count', blockedDomains.length.toString());
    }
  }, [domains, playBlockedAlert, toast]);
  
  const handleScheduleChange = (schedule: string) => {
    setCheckInterval(schedule);
    
    if (isMonitoringActive) {
      const intervalMinutes = parseInt(schedule);
      setNextCheckMinutes(intervalMinutes);
    }
    
    toast({
      title: "Jadwal diperbarui",
      description: `Interval monitoring diubah ke ${getScheduleLabel(schedule)}.`,
    });
  };

  const getScheduleLabel = (value: string) => {
    switch(value) {
      case "15": return "15 menit";
      case "30": return "30 menit";
      case "60": return "1 jam";
      case "360": return "6 jam";
      case "720": return "12 jam";
      case "1440": return "24 jam";
      default: return "30 menit";
    }
  };

  return (
    <>
      <Helmet>
        <title>Auto Monitoring - Nawala Checker</title>
        <meta name="description" content="Set up automatic monitoring for your domains against Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        {/* Monitoring Overview */}
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <CardTitle>Auto Monitoring</CardTitle>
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
                <CardDescription>
                  Monitor your domains automatically and get notified when they are blocked
                </CardDescription>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Waktu Jakarta: {currentTime}
                </div>
              </div>
              <div className="flex space-x-2">
                <Select value={checkInterval} onValueChange={handleScheduleChange}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Schedule" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 menit</SelectItem>
                    <SelectItem value="30">30 menit</SelectItem>
                    <SelectItem value="60">1 jam</SelectItem>
                    <SelectItem value="360">6 jam</SelectItem>
                    <SelectItem value="720">12 jam</SelectItem>
                    <SelectItem value="1440">24 jam</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  onClick={handleRunMonitoring}
                  variant={isMonitoringActive ? "destructive" : "default"}
                >
                  {isMonitoringActive ? (
                    <>
                      <PowerOff className="h-4 w-4 mr-2" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Power className="h-4 w-4 mr-2" />
                      Start
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className={`p-4 border rounded-md flex items-center ${
              isMonitoringActive 
                ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            }`}>
              <div className="flex-shrink-0 mr-4">
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                  isMonitoringActive 
                    ? 'bg-green-100 dark:bg-green-900/20' 
                    : 'bg-red-100 dark:bg-red-900/20'
                }`}>
                  <Clock className={`h-4 w-4 ${
                    isMonitoringActive 
                      ? 'text-green-600 dark:text-green-400' 
                      : 'text-red-600 dark:text-red-400'
                  }`} />
                </div>
              </div>
              <div>
                <p className="font-medium">
                  {isMonitoringActive ? 'Monitoring Aktif' : 'Monitoring Tidak Aktif'}
                </p>
                {isMonitoringActive ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Cek berikutnya dalam: <span className="font-mono">{nextCheckMinutes} menit</span>
                  </p>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Klik tombol Start untuk mengaktifkan monitoring
                  </p>
                )}
              </div>
              <div className="ml-auto">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Interval: {getScheduleLabel(checkInterval)}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  {formatJakartaTime(new Date())}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Monitoring Dashboard */}
        <Tabs defaultValue="list">
          <TabsList className="grid w-full grid-cols-2 max-w-md mb-4">
            <TabsTrigger value="list" className="flex items-center">
              <ListFilter className="h-4 w-4 mr-2" />
              Domain List
            </TabsTrigger>
            <TabsTrigger value="stats" className="flex items-center">
              <PieChart className="h-4 w-4 mr-2" />
              Statistics
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="list">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                  <CardTitle>Monitored Domains</CardTitle>
                  <div className="flex space-x-2">
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500 dark:text-gray-400" />
                      <Input
                        type="search"
                        placeholder="Search domains..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="blocked">Blocked</SelectItem>
                        <SelectItem value="accessible">Accessible</SelectItem>
                        <SelectItem value="unknown">Unknown</SelectItem>
                        <SelectItem value="error">Error</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="p-8 flex items-center justify-center">
                    <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  </div>
                ) : error ? (
                  <div className="p-8 text-center text-red-500 dark:text-red-400">
                    <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                    <p>Error loading monitoring data</p>
                  </div>
                ) : monitoredDomains.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                    <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-20" />
                    <p>No domains are currently being monitored</p>
                    <p className="mt-2 text-sm">Go to the Domain List page to add domains to monitoring</p>
                  </div>
                ) : filteredDomains.length === 0 ? (
                  <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                    <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-20" />
                    <p>No domains match your filter criteria</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredDomains.map((domain) => (
                      <div key={domain.id} className="py-4 flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="font-mono font-medium">{domain.name}</div>
                          <DomainStatusBadge status={domain.status} className="ml-3" />
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            Cek terakhir: {domain.lastChecked 
                              ? formatJakartaTime(new Date(domain.lastChecked))
                              : 'Belum pernah'}
                          </div>
                          <div className="flex items-center">
                            <Label htmlFor={`monitoring-switch-${domain.id}`} className="sr-only">
                              Monitoring
                            </Label>
                            <Switch id={`monitoring-switch-${domain.id}`} checked={domain.isMonitored} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="stats">
            <Card>
              <CardHeader>
                <CardTitle>Monitoring Statistics</CardTitle>
                <CardDescription>
                  Overview of your monitored domains and their status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Status Distribution Chart */}
                  <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">Domain Status Distribution</h3>
                    <div className="h-64 flex items-center justify-center">
                      {monitoredDomains.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsDonutChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              fill="#8884d8"
                              paddingAngle={5}
                              dataKey="value"
                              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            >
                              {chartData.map((entry, index) => (
                                <Cell 
                                  key={`cell-${index}`} 
                                  fill={COLORS[entry.name] || '#ccc'} 
                                />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value) => [`${value} domains`, 'Count']} />
                            <Legend />
                          </RechartsDonutChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="text-center">
                          <p className="text-gray-500 dark:text-gray-400">No domains to display</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Monitoring Status */}
                  <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">Monitoring Status</h3>
                    
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                        <div className="flex items-center">
                          <div className="h-2 w-2 bg-green-500 rounded-full mr-2 status-pulse"></div>
                          <span className="font-medium">Monitoring Active</span>
                        </div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {monitoredDomains.length} domains
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 text-blue-500 mr-2" />
                          <span className="font-medium">Check Frequency</span>
                        </div>
                        <span className="text-sm font-medium">{getScheduleLabel(checkInterval)}</span>
                      </div>
                      
                      <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                        <div className="flex items-center">
                          <LineChart className="h-4 w-4 text-blue-500 mr-2" />
                          <span className="font-medium">Uptime Score</span>
                        </div>
                        <span className="text-sm font-medium">
                          {monitoredDomains.length > 0
                            ? `${Math.round((1 - (statusCounts.blocked || 0) / monitoredDomains.length) * 100)}%`
                            : "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
};

// Import directly to prevent TypeScript errors
const Search = ({ className }: { className: string }) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
};

export default MonitoringPage;
