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
import { AlertCircle, Clock, ListFilter, AlertTriangle, PieChart, LineChart, RefreshCw, Play, Pause } from "lucide-react";
import { PieChart as RechartsDonutChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import type { Domain } from "@/types";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import { useToast } from "@/hooks/use-toast";

const MonitoringPage = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [checkInterval, setCheckInterval] = useState<string>("30"); // Default 30 minutes
  const [isMonitoringActive, setIsMonitoringActive] = useState<boolean>(true);
  const [countdownTime, setCountdownTime] = useState<number>(0);
  const [nextCheckTime, setNextCheckTime] = useState<Date | null>(null);
  const [jakartaTime, setJakartaTime] = useState<string>("");
  const { toast } = useToast();
  const { playBlockedAlert } = useAudioNotification();

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedInterval = localStorage.getItem('monitoring-check-interval');
    const savedNextCheck = localStorage.getItem('monitoring-next-check');
    const savedActive = localStorage.getItem('monitoring-active');

    if (savedInterval) {
      setCheckInterval(savedInterval);
    }

    if (savedNextCheck) {
      const nextCheck = new Date(savedNextCheck);
      setNextCheckTime(nextCheck);
    } else {
      // Set initial next check time
      const now = new Date();
      const intervalMinutes = parseInt(savedInterval || "30");
      const nextCheck = new Date(now.getTime() + intervalMinutes * 60 * 1000);
      setNextCheckTime(nextCheck);
      localStorage.setItem('monitoring-next-check', nextCheck.toISOString());
    }

    if (savedActive !== null) {
      setIsMonitoringActive(savedActive === 'true');
    }
  }, []);

  // Update localStorage when interval changes
  useEffect(() => {
    localStorage.setItem('monitoring-check-interval', checkInterval);
  }, [checkInterval]);

  // Real-time Jakarta timezone clock
  useEffect(() => {
    const updateJakartaTime = () => {
      const now = new Date();
      const jakartaTimeString = now.toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      setJakartaTime(jakartaTimeString);
    };

    updateJakartaTime();
    const interval = setInterval(updateJakartaTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Countdown timer logic
  useEffect(() => {
    if (!isMonitoringActive || !nextCheckTime) return;

    const updateCountdown = () => {
      const now = new Date();
      const timeUntilNext = nextCheckTime.getTime() - now.getTime();

      if (timeUntilNext <= 0) {
        // Time to check - reset countdown
        const intervalMinutes = parseInt(checkInterval);
        const newNextCheck = new Date(now.getTime() + intervalMinutes * 60 * 1000);
        setNextCheckTime(newNextCheck);
        localStorage.setItem('monitoring-next-check', newNextCheck.toISOString());
        setCountdownTime(intervalMinutes * 60);

        // Trigger monitoring check
        refetch(); // Trigger domain data refresh
        
        toast({
          title: "🔍 Monitoring Check",
          description: "Pengecekan otomatis domain dimulai",
        });

        // Execute actual domain check
        setTimeout(async () => {
          try {
            console.log('Starting auto monitoring check...');
            
            // Get fresh domain data
            const domainsResponse = await fetch('/api/domains', {
              credentials: 'include'
            });
            
            if (!domainsResponse.ok) {
              throw new Error('Failed to fetch domains');
            }
            
            const domains = await domainsResponse.json();
            const monitoredDomains = domains.filter((d: any) => d.isMonitored);
            const monitoredDomainNames = monitoredDomains.map((d: any) => d.name);
            
            if (monitoredDomainNames.length > 0) {
              console.log('Checking domains:', monitoredDomainNames);
              
              // Call the check API for monitored domains
              const response = await fetch('/api/check', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                credentials: 'include',
                body: JSON.stringify({
                  domains: monitoredDomainNames
                })
              });

              if (response.ok) {
                const checkResults = await response.json();
                console.log('Check results:', checkResults);
                
                const blockedResults = checkResults.filter((r: any) => r.status === 'blocked');
                
                // Send notification to Telegram channel for blocked domains
                if (blockedResults.length > 0) {
                  console.log('Found blocked domains:', blockedResults);
                  
                  try {
                    // Send auto monitoring alert to Telegram
                    const telegramResponse = await fetch('/api/telegram/auto-monitoring-alert', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      credentials: 'include',
                      body: JSON.stringify({
                        blockedDomains: blockedResults
                      })
                    });

                    const telegramResult = await telegramResponse.json();
                    console.log('Telegram notification result:', telegramResult);
                  } catch (telegramError) {
                    console.error('Telegram notification failed:', telegramError);
                  }

                  // Play audio alert
                  playBlockedAlert();
                  
                  toast({
                    title: "🚨 Auto Monitoring Alert!",
                    description: `Sistem Enigma mendeteksi ${blockedResults.length} domain nawala. Notifikasi dikirim ke Telegram.`,
                    variant: "destructive",
                  });
                } else {
                  console.log('No blocked domains found');
                  toast({
                    title: "✅ Auto Monitoring Complete",
                    description: "Semua domain dalam kondisi normal.",
                  });
                }

                // Refresh the domain data
                await refetch();
              } else {
                throw new Error('Domain check API failed');
              }
            } else {
              toast({
                title: "ℹ️ Auto Monitoring",
                description: "Tidak ada domain yang dimonitor.",
              });
            }
          } catch (error) {
            console.error('Auto monitoring error:', error);
            toast({
              title: "❌ Auto Monitoring Error",
              description: "Gagal melakukan pengecekan otomatis.",
              variant: "destructive",
            });
          }
        }, 2000);
      } else {
        setCountdownTime(Math.ceil(timeUntilNext / 1000));
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [isMonitoringActive, nextCheckTime, checkInterval, toast]);

  // Format countdown time
  const formatCountdown = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}j ${minutes}m ${secs}d`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}d`;
    } else {
      return `${secs}d`;
    }
  };

  const handleRunMonitoring = () => {
    const now = new Date();
    const intervalMinutes = parseInt(checkInterval);
    const newNextCheck = new Date(now.getTime() + intervalMinutes * 60 * 1000);

    setNextCheckTime(newNextCheck);
    setIsMonitoringActive(true);
    localStorage.setItem('monitoring-next-check', newNextCheck.toISOString());
    localStorage.setItem('monitoring-active', 'true');

    toast({
      title: "Monitoring started",
      description: "Monitoring process has been initiated for all domains.",
    });
  };

  const toggleMonitoring = () => {
    const newState = !isMonitoringActive;
    setIsMonitoringActive(newState);
    localStorage.setItem('monitoring-active', newState.toString());

    if (newState) {
      const now = new Date();
      const intervalMinutes = parseInt(checkInterval);
      const newNextCheck = new Date(now.getTime() + intervalMinutes * 60 * 1000);
      setNextCheckTime(newNextCheck);
      localStorage.setItem('monitoring-next-check', newNextCheck.toISOString());
    }

    toast({
      title: newState ? "Monitoring activated" : "Monitoring paused",
      description: newState ? "Automatic monitoring has been resumed" : "Automatic monitoring has been paused",
    });
  };

  const handleScheduleChange = (schedule: string) => {
    setCheckInterval(schedule);

    // Update next check time based on new interval
    if (isMonitoringActive) {
      const now = new Date();
      const intervalMinutes = parseInt(schedule);
      const newNextCheck = new Date(now.getTime() + intervalMinutes * 60 * 1000);
      setNextCheckTime(newNextCheck);
      localStorage.setItem('monitoring-next-check', newNextCheck.toISOString());
    }

    toast({
      title: "Schedule updated",
      description: `Monitoring schedule set to ${getScheduleLabel(schedule)}.`,
    });
  };

  const { data: domains, isLoading, error, refetch } = useQuery<Domain[]>({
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
                  <Badge variant={isMonitoringActive ? "default" : "secondary"} className="flex items-center gap-1">
                    {isMonitoringActive ? (
                      <>
                        <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                        AKTIF
                      </>
                    ) : (
                      <>
                        <div className="h-2 w-2 bg-gray-500 rounded-full"></div>
                        MATI
                      </>
                    )}
                  </Badge>
                </div>
                <CardDescription>
                  Monitor your domains automatically and get notified when they are blocked
                </CardDescription>
              </div>
              <div className="flex space-x-2">
                <Select value={checkInterval} onValueChange={handleScheduleChange}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Schedule" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutes</SelectItem>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="360">6 hours</SelectItem>
                    <SelectItem value="720">12 hours</SelectItem>
                    <SelectItem value="1440">24 hours</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={toggleMonitoring} variant={isMonitoringActive ? "outline" : "default"}>
                  {isMonitoringActive ? (
                    <>
                      <Pause className="h-4 w-4 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Start
                    </>
                  )}
                </Button>
                <Button onClick={handleRunMonitoring}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Run Now
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Jakarta Time Display */}
              <div className="p-3 border rounded-md bg-blue-50 dark:bg-blue-900/20 flex items-center justify-between">
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400 mr-2" />
                  <span className="text-sm font-medium text-blue-800 dark:text-blue-300">
                    Waktu Jakarta:
                  </span>
                </div>
                <span className="font-mono text-sm font-bold text-blue-800 dark:text-blue-300">
                  {jakartaTime}
                </span>
              </div>

              {/* Monitoring Status */}
              <div className="p-4 border rounded-md bg-gray-50 dark:bg-gray-800/50 flex items-center">
                <div className="flex-shrink-0 mr-4">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                    isMonitoringActive 
                      ? 'bg-green-100 dark:bg-green-900/20' 
                      : 'bg-gray-100 dark:bg-gray-900/20'
                  }`}>
                    <Clock className={`h-4 w-4 ${
                      isMonitoringActive 
                        ? 'text-green-600 dark:text-green-400' 
                        : 'text-gray-500 dark:text-gray-400'
                    }`} />
                  </div>
                </div>
                <div className="flex-1">
                  <p className="font-medium">
                    {isMonitoringActive ? 'Monitoring Active' : 'Monitoring Paused'}
                  </p>
                  {isMonitoringActive && countdownTime > 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Pengecekan berikutnya dalam: <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{formatCountdown(countdownTime)}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {isMonitoringActive ? 'Calculating next check...' : 'Monitoring is currently paused'}
                    </p>
                  )}
                  {monitoredDomains.length > 0 && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      Cek terakhir: {
                        Math.max(...monitoredDomains
                          .filter(d => d.lastChecked)
                          .map(d => new Date(d.lastChecked!).getTime())
                        ) > 0 
                        ? new Date(Math.max(...monitoredDomains
                            .filter(d => d.lastChecked)
                            .map(d => new Date(d.lastChecked!).getTime())
                          )).toLocaleString('id-ID', {
                            timeZone: 'Asia/Jakarta',
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit'
                          })
                        : 'Belum pernah'
                      }
                    </p>
                  )}
                </div>
                <div className="ml-auto text-right">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Interval: {getScheduleLabel(checkInterval)}
                  </p>
                  {nextCheckTime && isMonitoringActive && (
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      Next: {nextCheckTime.toLocaleString('id-ID', {
                        timeZone: 'Asia/Jakarta',
                        hour: '2-digit',
                        minute: '2-digit'
                      })} WIB
                    </p>
                  )}
                </div>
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
                              ? new Date(domain.lastChecked).toLocaleString('id-ID', {
                                timeZone: 'Asia/Jakarta',
                                year: 'numeric',
                                month: '2-digit',
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit'
                              })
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