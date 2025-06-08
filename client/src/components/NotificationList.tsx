import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";
import { useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAudioNotification } from "@/hooks/useAudioNotification";
import { 
  Bell, 
  CheckCircle, 
  Loader2, 
  GlobeIcon, 
  Clock,
  AlertCircle
} from "lucide-react";
import type { Notification } from "@/types";

const NotificationList = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { playBlockedAlert, playErrorAlert } = useAudioNotification();
  
  const { data: notifications, isLoading, error } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
  });

  // Play sound for new notifications
  useEffect(() => {
    if (notifications && notifications.length > 0) {
      const unreadNotifications = notifications.filter(n => !n.isRead);
      const latestNotification = unreadNotifications[0];
      
      if (latestNotification) {
        // Check if this is a recent notification (within last 30 seconds)
        const notificationTime = new Date(latestNotification.createdAt).getTime();
        const now = new Date().getTime();
        const timeDiff = now - notificationTime;
        
        // Only play sound for very recent notifications to avoid spam
        if (timeDiff < 30000) { // 30 seconds
          if (latestNotification.message.toLowerCase().includes('blocked') || 
              latestNotification.message.toLowerCase().includes('nawala')) {
            playBlockedAlert();
          } else if (latestNotification.message.toLowerCase().includes('error')) {
            playErrorAlert();
          }
        }
      }
    }
  }, [notifications, playBlockedAlert, playErrorAlert]);
  
  // Mark notification as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return apiRequest("PATCH", `/api/notifications/${notificationId}/read`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });
  
  // Mark all notifications as read mutation
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("PATCH", "/api/notifications/read-all", undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
      
      toast({
        title: "All notifications marked as read",
        description: "All your notifications have been marked as read.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });
  
  const handleMarkAsRead = (notificationId: number) => {
    markAsReadMutation.mutate(notificationId);
  };
  
  const handleMarkAllAsRead = () => {
    if (!notifications || notifications.length === 0) return;
    
    const unreadCount = notifications.filter(n => !n.isRead).length;
    if (unreadCount === 0) {
      toast({
        title: "No unread notifications",
        description: "All your notifications are already marked as read.",
      });
      return;
    }
    
    markAllAsReadMutation.mutate();
  };

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center text-red-500 dark:text-red-400">
            <AlertCircle className="h-5 w-5 mr-2" />
            <p>Error loading notifications</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
          <div>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Recent alerts and notifications
            </CardDescription>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleMarkAllAsRead}
            disabled={isLoading || markAllAsReadMutation.isPending || !notifications || notifications.length === 0}
          >
            {markAllAsReadMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <CheckCircle className="h-4 w-4 mr-2" />
            )}
            Mark all as read
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : notifications && notifications.length > 0 ? (
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notifications.map((notification) => (
                  <TableRow 
                    key={notification.id}
                    className={notification.isRead ? "" : "bg-blue-50 dark:bg-blue-950/20"}
                  >
                    <TableCell>
                      <div className="flex items-center">
                        <div className={`h-2 w-2 rounded-full mr-2 ${notification.isRead ? "bg-gray-300 dark:bg-gray-600" : "bg-blue-500"}`}></div>
                        <span className={notification.isRead ? "text-gray-500 dark:text-gray-400" : "font-medium"}>
                          {notification.isRead ? "Read" : "Unread"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-start">
                        <GlobeIcon className="h-4 w-4 mt-0.5 mr-2 text-gray-500 dark:text-gray-400" />
                        <div>
                          <p className={`${notification.isRead ? "text-gray-700 dark:text-gray-300" : "font-medium text-gray-900 dark:text-white"}`}>
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Domain: {notification.domainName}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center" title={format(new Date(notification.createdAt), "PPpp")}>
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      </div>
                    </TableCell>
                    <TableCell>
                      {!notification.isRead && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkAsRead(notification.id)}
                          disabled={markAsReadMutation.isPending}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Mark as read
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <Bell className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>No notifications found</p>
            <p className="mt-2 text-sm">Notifications will appear when domain status changes</p>
          </div>
        )}
      </CardContent>
      {notifications && notifications.length > 0 && (
        <CardFooter className="border-t px-6 py-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Showing {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
          </p>
        </CardFooter>
      )}
    </Card>
  );
};

export default NotificationList;
