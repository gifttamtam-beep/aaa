import NotificationList from "@/components/NotificationList";
import { Helmet } from "react-helmet";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, Settings } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const NotificationsPage = () => {
  const { toast } = useToast();
  
  const handleSettingsChange = () => {
    toast({
      title: "Settings updated",
      description: "Notification settings have been updated successfully.",
    });
  };

  return (
    <>
      <Helmet>
        <title>Notifications - Nawala Checker</title>
        <meta name="description" content="View and manage notifications about domain status changes in Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              View and manage your notifications
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="grid w-full grid-cols-2 max-w-md mb-4">
                <TabsTrigger value="all" className="flex items-center">
                  <Bell className="h-4 w-4 mr-2" />
                  All Notifications
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex items-center">
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="all">
                <NotificationList />
              </TabsContent>
              
              <TabsContent value="settings">
                <Card>
                  <CardHeader>
                    <CardTitle>Notification Settings</CardTitle>
                    <CardDescription>
                      Customize how and when you receive notifications
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="space-y-4">
                        <h3 className="text-lg font-medium">In-App Notifications</h3>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="notify-blocked" className="font-medium">Domain Blocked Alert</Label>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Receive alerts when a domain becomes blocked
                            </p>
                          </div>
                          <Switch id="notify-blocked" defaultChecked onCheckedChange={handleSettingsChange} />
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="notify-unblocked" className="font-medium">Domain Unblocked Alert</Label>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Receive alerts when a blocked domain becomes accessible
                            </p>
                          </div>
                          <Switch id="notify-unblocked" defaultChecked onCheckedChange={handleSettingsChange} />
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="notify-summary" className="font-medium">Daily Summary</Label>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Receive a daily summary of all domain status changes
                            </p>
                          </div>
                          <Switch id="notify-summary" defaultChecked onCheckedChange={handleSettingsChange} />
                        </div>
                      </div>
                      
                      <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <h3 className="text-lg font-medium">Notification Display</h3>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="notification-display" className="font-medium">Display Format</Label>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Choose how notifications are displayed
                            </p>
                          </div>
                          <Select defaultValue="detailed" onValueChange={handleSettingsChange}>
                            <SelectTrigger className="w-40">
                              <SelectValue placeholder="Display Format" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="detailed">Detailed</SelectItem>
                              <SelectItem value="compact">Compact</SelectItem>
                              <SelectItem value="minimal">Minimal</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <Label htmlFor="notification-retention" className="font-medium">Retention Period</Label>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              How long to keep notifications
                            </p>
                          </div>
                          <Select defaultValue="30" onValueChange={handleSettingsChange}>
                            <SelectTrigger className="w-40">
                              <SelectValue placeholder="Retention Period" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="7">7 days</SelectItem>
                              <SelectItem value="30">30 days</SelectItem>
                              <SelectItem value="90">90 days</SelectItem>
                              <SelectItem value="365">1 year</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default NotificationsPage;
