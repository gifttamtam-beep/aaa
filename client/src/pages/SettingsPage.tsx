import { useState, useEffect } from "react";
import { Helmet } from "react-helmet";
import { useTheme } from "@/components/ui/theme-provider";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  User,
  Moon,
  Sun,
  Laptop,
  Shield,
  Clock,
  Globe,
  Save,
  RefreshCw,
} from "lucide-react";

const SettingsPage = () => {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [checkInterval, setCheckInterval] = useState<string>("30");

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedInterval = localStorage.getItem('monitoring-check-interval');
    if (savedInterval) {
      setCheckInterval(savedInterval);
    }
  }, []);

  // Handle interval change and save to localStorage
  const handleIntervalChange = (value: string) => {
    setCheckInterval(value);
    localStorage.setItem('monitoring-check-interval', value);
  };
  
  const handleSave = (section: string) => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      toast({
        title: "Settings updated",
        description: `Your ${section} settings have been saved.`,
      });
    }, 800);
  };

  return (
    <>
      <Helmet>
        <title>Settings - Nawala Checker</title>
        <meta name="description" content="Configure your Nawala Checker settings for monitoring domains against Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        <Tabs defaultValue="general">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="md:w-64 flex-shrink-0">
              <TabsList className="flex flex-col w-full h-auto p-0 bg-transparent space-y-1">
                <TabsTrigger 
                  value="general" 
                  className="justify-start px-3 py-2 h-auto"
                >
                  <Shield className="h-5 w-5 mr-2" />
                  General
                </TabsTrigger>
                <TabsTrigger 
                  value="account" 
                  className="justify-start px-3 py-2 h-auto"
                >
                  <User className="h-5 w-5 mr-2" />
                  Account
                </TabsTrigger>
                <TabsTrigger 
                  value="appearance" 
                  className="justify-start px-3 py-2 h-auto"
                >
                  <Moon className="h-5 w-5 mr-2" />
                  Appearance
                </TabsTrigger>
                <TabsTrigger 
                  value="monitoring" 
                  className="justify-start px-3 py-2 h-auto"
                >
                  <Clock className="h-5 w-5 mr-2" />
                  Monitoring
                </TabsTrigger>
                <TabsTrigger 
                  value="advanced" 
                  className="justify-start px-3 py-2 h-auto"
                >
                  <Globe className="h-5 w-5 mr-2" />
                  Advanced
                </TabsTrigger>
              </TabsList>
            </div>
            
            <div className="flex-1">
              <TabsContent value="general">
                <Card>
                  <CardHeader>
                    <CardTitle>General Settings</CardTitle>
                    <CardDescription>
                      Manage your general application settings
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="app-name">Application Name</Label>
                        <Input id="app-name" defaultValue="Nawala Checker" />
                      </div>
                      
                      <div>
                        <Label htmlFor="language">Language</Label>
                        <Select defaultValue="en">
                          <SelectTrigger id="language">
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="en">English</SelectItem>
                            <SelectItem value="id">Bahasa Indonesia</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="auto-refresh" className="font-medium">Auto Refresh Dashboard</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Automatically refresh the dashboard data
                          </p>
                        </div>
                        <Switch id="auto-refresh" defaultChecked />
                      </div>
                      
                      <div>
                        <Label htmlFor="refresh-interval">Refresh Interval (minutes)</Label>
                        <Select defaultValue="5">
                          <SelectTrigger id="refresh-interval">
                            <SelectValue placeholder="Select interval" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1 minute</SelectItem>
                            <SelectItem value="5">5 minutes</SelectItem>
                            <SelectItem value="15">15 minutes</SelectItem>
                            <SelectItem value="30">30 minutes</SelectItem>
                            <SelectItem value="60">1 hour</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button onClick={() => handleSave("general")} disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </TabsContent>
              
              <TabsContent value="account">
                <Card>
                  <CardHeader>
                    <CardTitle>Account Settings</CardTitle>
                    <CardDescription>
                      Manage your account details and preferences
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="username">Username</Label>
                        <Input id="username" defaultValue="admin" />
                      </div>
                      
                      <div>
                        <Label htmlFor="email">Email Address</Label>
                        <Input id="email" type="email" defaultValue="admin@example.com" />
                      </div>
                      
                      <div className="space-y-1">
                        <Label htmlFor="current-password">Current Password</Label>
                        <Input id="current-password" type="password" />
                      </div>
                      
                      <div className="space-y-1">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input id="new-password" type="password" />
                      </div>
                      
                      <div className="space-y-1">
                        <Label htmlFor="confirm-password">Confirm New Password</Label>
                        <Input id="confirm-password" type="password" />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button onClick={() => handleSave("account")} disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Update Account
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </TabsContent>
              
              <TabsContent value="appearance">
                <Card>
                  <CardHeader>
                    <CardTitle>Appearance Settings</CardTitle>
                    <CardDescription>
                      Customize the look and feel of the application
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="theme-mode">Theme Mode</Label>
                        <div className="grid grid-cols-3 gap-4 pt-2">
                          <div 
                            className={`flex flex-col items-center justify-center p-4 rounded-md border-2 ${
                              theme === 'light' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-transparent'
                            } cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800`}
                            onClick={() => setTheme('light')}
                          >
                            <Sun className="h-10 w-10 mb-2 text-yellow-500" />
                            <span>Light</span>
                          </div>
                          <div 
                            className={`flex flex-col items-center justify-center p-4 rounded-md border-2 ${
                              theme === 'dark' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-transparent'
                            } cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800`}
                            onClick={() => setTheme('dark')}
                          >
                            <Moon className="h-10 w-10 mb-2 text-blue-500" />
                            <span>Dark</span>
                          </div>
                          <div 
                            className={`flex flex-col items-center justify-center p-4 rounded-md border-2 ${
                              theme === 'system' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-transparent'
                            } cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800`}
                            onClick={() => setTheme('system')}
                          >
                            <Laptop className="h-10 w-10 mb-2 text-gray-500" />
                            <span>System</span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <Label htmlFor="sidebar-position">Sidebar Position</Label>
                        <Select defaultValue="left">
                          <SelectTrigger id="sidebar-position">
                            <SelectValue placeholder="Select position" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="compact-mode" className="font-medium">Compact Mode</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Use a more compact layout
                          </p>
                        </div>
                        <Switch id="compact-mode" />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="animations" className="font-medium">Interface Animations</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Enable animations in the user interface
                          </p>
                        </div>
                        <Switch id="animations" defaultChecked />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button onClick={() => handleSave("appearance")} disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </TabsContent>
              
              <TabsContent value="monitoring">
                <Card>
                  <CardHeader>
                    <CardTitle>Monitoring Settings</CardTitle>
                    <CardDescription>
                      Configure how domain monitoring works
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="check-interval">Default Check Interval</Label>
                        <Select value={checkInterval} onValueChange={handleIntervalChange}>
                          <SelectTrigger id="check-interval">
                            <SelectValue placeholder="Select interval" />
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
                      </div>
                      
                      <div>
                        <Label htmlFor="retry-count">Retry Count</Label>
                        <Select defaultValue="3">
                          <SelectTrigger id="retry-count">
                            <SelectValue placeholder="Select retry count" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">1 retry</SelectItem>
                            <SelectItem value="2">2 retries</SelectItem>
                            <SelectItem value="3">3 retries</SelectItem>
                            <SelectItem value="5">5 retries</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="auto-add-monitoring" className="font-medium">Auto-add to Monitoring</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Automatically add domains to monitoring when checked
                          </p>
                        </div>
                        <Switch id="auto-add-monitoring" />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="monitoring-active" className="font-medium">Monitoring Active</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Enable or disable all monitoring
                          </p>
                        </div>
                        <Switch id="monitoring-active" defaultChecked />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button onClick={() => handleSave("monitoring")} disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </TabsContent>
              
              <TabsContent value="advanced">
                <Card>
                  <CardHeader>
                    <CardTitle>Advanced Settings</CardTitle>
                    <CardDescription>
                      Configure advanced options for domain checking
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="timeout">Request Timeout (seconds)</Label>
                        <Select defaultValue="10">
                          <SelectTrigger id="timeout">
                            <SelectValue placeholder="Select timeout" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5 seconds</SelectItem>
                            <SelectItem value="10">10 seconds</SelectItem>
                            <SelectItem value="15">15 seconds</SelectItem>
                            <SelectItem value="30">30 seconds</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="check-method">Check Method</Label>
                        <Select defaultValue="dns">
                          <SelectTrigger id="check-method">
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="dns">DNS Check</SelectItem>
                            <SelectItem value="http">HTTP Request</SelectItem>
                            <SelectItem value="combined">Combined Check</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="proxy-check" className="font-medium">Use Proxy for Checks</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Use proxy server for domain checking
                          </p>
                        </div>
                        <Switch id="proxy-check" />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="debug-mode" className="font-medium">Debug Mode</Label>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Enable detailed logging for troubleshooting
                          </p>
                        </div>
                        <Switch id="debug-mode" />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end">
                    <Button onClick={() => handleSave("advanced")} disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </TabsContent>
            </div>
          </div>
        </Tabs>
      </div>
    </>
  );
};

export default SettingsPage;
