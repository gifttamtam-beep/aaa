import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Play, Square, RotateCcw, Zap, Clock, Activity } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface MonitoringStatus {
  isRunning: boolean;
  intervalCount: number;
  nextCheck?: string;
  currentInterval: number;
  savedInterval: number;
  isAutoStart: boolean;
}

export default function MonitoringStatus() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedInterval, setSelectedInterval] = useState("15");
  const [isLoading, setIsLoading] = useState(false);

  const { data: status, isLoading: statusLoading } = useQuery<MonitoringStatus>({
    queryKey: ["/api/monitoring/status"],
    refetchInterval: 10000, // Refresh every 10 seconds to reduce server load
    retry: 1, // Reduce retry attempts
  });

  // Update selected interval when status loads
  useEffect(() => {
    if (status?.savedInterval) {
      setSelectedInterval(status.savedInterval.toString());
    }
  }, [status?.savedInterval]);

  const startMutation = useMutation({
    mutationFn: async (interval: number) => 
      await apiRequest("POST", "/api/monitoring/start", { interval }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/monitoring/status"] });
      toast({
        title: "Monitoring Started",
        description: `Real-time monitoring activated with ${selectedInterval} minute intervals`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const stopMutation = useMutation({
    mutationFn: async () => 
      await apiRequest("POST", "/api/monitoring/stop"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/monitoring/status"] });
      toast({
        title: "Monitoring Stopped",
        description: "Real-time monitoring has been disabled",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const restartMutation = useMutation({
    mutationFn: async (interval: number) => 
      await apiRequest("POST", "/api/monitoring/restart", { interval }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/monitoring/status"] });
      toast({
        title: "Monitoring Restarted",
        description: `Monitoring restarted with ${selectedInterval} minute intervals`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const checkNowMutation = useMutation({
    mutationFn: async () => 
      await apiRequest("POST", "/api/monitoring/check-now"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/domains"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/history/recent"] });
      toast({
        title: "Manual Check Started",
        description: "Checking all monitored domains now...",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleStart = () => {
    if (isLoading) return;
    setIsLoading(true);
    startMutation.mutate(parseInt(selectedInterval), {
      onSettled: () => setIsLoading(false)
    });
  };

  const handleStop = () => {
    if (isLoading) return;
    setIsLoading(true);
    stopMutation.mutate(undefined, {
      onSettled: () => setIsLoading(false)
    });
  };

  const handleRestart = () => {
    if (isLoading) return;
    setIsLoading(true);
    restartMutation.mutate(parseInt(selectedInterval), {
      onSettled: () => setIsLoading(false)
    });
  };

  const handleCheckNow = () => {
    if (isLoading) return;
    checkNowMutation.mutate();
  };

  if (statusLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Real-time Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-l-4 border-l-blue-500">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Real-time Monitoring
          </div>
          <Badge 
            variant={status?.isRunning ? "default" : "secondary"}
            className={status?.isRunning ? "bg-green-600" : ""}
          >
            {status?.isRunning ? "ACTIVE" : "STOPPED"}
          </Badge>
        </CardTitle>
        <CardDescription>
          Automated domain checking with Jakarta timezone (WIB) • Interval: {status?.currentInterval || status?.savedInterval || 15} minutes
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status?.isRunning && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Status:</span>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="font-medium text-green-600">Monitoring Active</span>
              </div>
            </div>
            
            {status.nextCheck && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Next Check:</span>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span className="font-medium">{status.nextCheck}</span>
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Active Intervals:</span>
              <span className="font-medium">{status.intervalCount}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Select value={selectedInterval} onValueChange={setSelectedInterval}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Interval" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 minutes</SelectItem>
              <SelectItem value="15">15 minutes</SelectItem>
              <SelectItem value="30">30 minutes</SelectItem>
              <SelectItem value="60">1 hour</SelectItem>
              <SelectItem value="360">6 hours</SelectItem>
            </SelectContent>
          </Select>
          
          <div className="flex gap-2 flex-1">
            {!status?.isRunning ? (
              <Button 
                onClick={handleStart}
                disabled={isLoading || startMutation.isPending || statusLoading}
                className="bg-green-600 hover:bg-green-700 flex-1"
              >
                <Play className="h-4 w-4 mr-2" />
                {(isLoading || startMutation.isPending) ? "Starting..." : "Start"}
              </Button>
            ) : (
              <>
                <Button 
                  onClick={handleStop}
                  disabled={isLoading || stopMutation.isPending || statusLoading}
                  variant="destructive"
                  className="flex-1"
                >
                  <Square className="h-4 w-4 mr-2" />
                  {(isLoading || stopMutation.isPending) ? "Stopping..." : "Stop"}
                </Button>
                <Button 
                  onClick={handleRestart}
                  disabled={isLoading || restartMutation.isPending || statusLoading}
                  variant="outline"
                  className="flex-1"
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  {(isLoading || restartMutation.isPending) ? "Restarting..." : "Restart"}
                </Button>
              </>
            )}
          </div>
        </div>

        <Button 
          onClick={handleCheckNow}
          disabled={isLoading || checkNowMutation.isPending || statusLoading}
          variant="outline"
          className="w-full"
        >
          <Zap className="h-4 w-4 mr-2" />
          {(isLoading || checkNowMutation.isPending) ? "Checking..." : "Check All Domains Now"}
        </Button>
      </CardContent>
    </Card>
  );
}