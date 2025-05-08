import { useQuery } from "@tanstack/react-query";
import { 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Bell,
  Loader2
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { CheckHistoryWithDomain, Notification } from "@/types";

const ActivityTimeline = () => {
  const { data: recentChecks, isLoading: checksLoading } = useQuery<CheckHistoryWithDomain[]>({
    queryKey: ['/api/history/recent'],
    queryFn: async ({ queryKey }) => {
      const response = await fetch(queryKey[0] as string);
      if (!response.ok) throw new Error('Failed to fetch recent checks');
      return response.json();
    },
  });
  
  const { data: notifications, isLoading: notificationsLoading } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    queryFn: async ({ queryKey }) => {
      const response = await fetch(queryKey[0] as string);
      if (!response.ok) throw new Error('Failed to fetch notifications');
      return response.json();
    },
  });
  
  const isLoading = checksLoading || notificationsLoading;
  
  // Combine checks and notifications to create a timeline
  const createTimeline = () => {
    if (!recentChecks || !notifications) return [];
    
    const timelineItems = [
      ...recentChecks.map(check => ({
        type: 'check',
        data: check,
        time: new Date(check.checkedAt).getTime()
      })),
      ...notifications.map(notification => ({
        type: 'notification',
        data: notification,
        time: new Date(notification.createdAt).getTime()
      }))
    ];
    
    // Sort by time, most recent first
    return timelineItems.sort((a, b) => b.time - a.time).slice(0, 4);
  };
  
  const timeline = !isLoading ? createTimeline() : [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Recent Monitoring Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-start">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="ml-3 space-y-1">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Recent Monitoring Activity</CardTitle>
      </CardHeader>
      <CardContent>
        {timeline.length > 0 ? (
          <div className="space-y-4">
            {timeline.map((item, index) => {
              if (item.type === 'check' && item.data.status === 'blocked') {
                return (
                  <div key={`check-${item.data.id}-${index}`} className="flex items-start">
                    <div className="h-8 w-8 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center text-red-600 dark:text-red-400">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Domain blocked detected</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {item.data.domainName} - {formatDistanceToNow(new Date(item.data.checkedAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              } else if (item.type === 'check' && item.data.status === 'accessible') {
                return (
                  <div key={`check-${item.data.id}-${index}`} className="flex items-start">
                    <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center text-green-600 dark:text-green-400">
                      <CheckCircle className="h-4 w-4" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Scheduled scan completed</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Domain checked - {formatDistanceToNow(new Date(item.data.checkedAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              } else if (item.type === 'notification') {
                return (
                  <div key={`notif-${item.data.id}-${index}`} className="flex items-start">
                    <div className="h-8 w-8 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Alert notification sent</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {item.data.message} - {formatDistanceToNow(new Date(item.data.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              }
              
              // Default case
              return (
                <div key={`default-${index}`} className="flex items-start">
                  <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                    <Plus className="h-4 w-4" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">Activity</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDistanceToNow(new Date(item.time), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center py-8">
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400">No recent activity</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityTimeline;
