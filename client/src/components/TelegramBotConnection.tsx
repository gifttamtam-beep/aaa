import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  AlertCircle,
  Copy, 
  Info,
  MessagesSquare
} from "lucide-react";
import type { TelegramSettings } from "@/types";

const TelegramBotConnection = () => {
  const [chatId, setChatId] = useState("");
  const [username, setUsername] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Get Telegram settings
  const { data: settings, isLoading } = useQuery<TelegramSettings>({
    queryKey: ['/api/telegram/settings'],
  });

  // Get user to check if Telegram is connected
  const { data: user } = useQuery({
    queryKey: ['/api/user'],
    queryFn: async () => {
      // For demo purposes, we're simulating the user endpoint since we have a fixed user
      // In a real app, this would be a proper API endpoint
      return {
        id: 1,
        username: "admin",
        telegramChatId: null,
        telegramUsername: null
      };
    }
  });

  // Update Telegram settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (updatedSettings: Partial<TelegramSettings>) => {
      return apiRequest("POST", "/api/telegram/settings", updatedSettings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/telegram/settings'] });
      toast({
        title: "Settings updated",
        description: "Telegram notification settings have been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating settings",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });

  // Connect Telegram mutation
  const connectTelegramMutation = useMutation({
    mutationFn: async (data: { chatId: string; username: string }) => {
      return apiRequest("POST", "/api/telegram/connect", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: "Telegram connected",
        description: "Your Telegram account has been connected successfully.",
      });
      setChatId("");
      setUsername("");
    },
    onError: (error) => {
      toast({
        title: "Error connecting Telegram",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "Bot username has been copied to clipboard."
    });
  };

  const handleConnectTelegram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatId || !username) {
      toast({
        title: "Missing information",
        description: "Please enter both Chat ID and Username.",
        variant: "destructive",
      });
      return;
    }
    connectTelegramMutation.mutate({ chatId, username });
  };

  const handleToggleSettings = (key: keyof Omit<TelegramSettings, 'id' | 'userId'>, value: boolean) => {
    if (!settings) return;
    
    updateSettingsMutation.mutate({
      ...settings,
      [key]: value
    });
  };

  const isTelegramConnected = !!user?.telegramChatId;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white">Telegram Bot Integration</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Set up automatic alerts via Telegram when domains are blocked</p>
      </div>
      
      <div className="p-6">
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-1">
            <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
              <MessagesSquare className="text-blue-600 dark:text-blue-400 h-5 w-5" />
            </div>
          </div>
          <div className="ml-4 flex-1">
            <div className="flex items-center mb-2">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Bot Status: </h3>
              {isTelegramConnected ? (
                <span className="ml-2 px-2 py-1 text-xs font-medium rounded-full bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400">
                  <svg className="inline-block h-3 w-3 mr-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M5 13L9 17L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  Connected
                </span>
              ) : (
                <span className="ml-2 px-2 py-1 text-xs font-medium rounded-full bg-amber-100 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400">
                  <AlertCircle className="inline-block h-3 w-3 mr-1" />
                  Not Connected
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isTelegramConnected 
                ? "Your Telegram bot is active and ready to send notifications about domain status changes."
                : "Connect your Telegram account to receive notifications when domains are blocked."}
            </p>
            
            {isTelegramConnected && (
              <div className="mt-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Connected Account</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">@{user?.telegramUsername}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2 sm:mt-0" 
                    onClick={() => toast({
                      title: "Update connection",
                      description: "To update your Telegram connection, please reconnect using the form below."
                    })}
                  >
                    <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 4V9H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M20 20V15H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M16.5 7.5L7.5 16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M4 12.5C4 8.91 6.91 6 10.5 6H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M11 18H13.5C17.09 18 20 15.09 20 11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Update Connection
                  </Button>
                </div>
              </div>
            )}
            
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Notification Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="notify-blocked" className="text-sm text-gray-600 dark:text-gray-400">When domain is blocked</Label>
                      <Switch 
                        id="notify-blocked" 
                        checked={settings?.notifyBlocked ?? true}
                        onCheckedChange={(checked) => handleToggleSettings('notifyBlocked', checked)}
                        disabled={isLoading || updateSettingsMutation.isPending}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor="notify-unblocked" className="text-sm text-gray-600 dark:text-gray-400">When domain is unblocked</Label>
                      <Switch 
                        id="notify-unblocked" 
                        checked={settings?.notifyUnblocked ?? true}
                        onCheckedChange={(checked) => handleToggleSettings('notifyUnblocked', checked)}
                        disabled={isLoading || updateSettingsMutation.isPending}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label htmlFor="notify-daily" className="text-sm text-gray-600 dark:text-gray-400">Daily summary report</Label>
                      <Switch 
                        id="notify-daily" 
                        checked={settings?.dailySummary ?? true}
                        onCheckedChange={(checked) => handleToggleSettings('dailySummary', checked)}
                        disabled={isLoading || updateSettingsMutation.isPending}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Bot Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Connect to our bot to receive automated alerts:</p>
                  
                  <div className="flex items-center space-x-2">
                    <code className="font-mono text-sm bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">@trusploit_bot</code>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleCopy("@trusploit_bot")}
                      className="h-6 w-6"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  <div className="mt-4">
                    <Button
                      variant="link"
                      className="p-0 text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center"
                      onClick={() => {
                        toast({
                          title: "Setup Guide",
                          description: "1. Start chat with @trusploit_bot on Telegram\n2. Use /start command\n3. Copy the provided Chat ID\n4. Enter your Chat ID and username here\n\nNote: Notifications will be sent to channel -1002554822081",
                        });
                      }}
                    >
                      <Info className="h-3 w-3 mr-1" /> View setup guide
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            {/* Connect Telegram Form */}
            <Card className="mt-6">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">Connect Your Telegram Account</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleConnectTelegram} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="chat-id">Telegram Chat ID</Label>
                      <Input 
                        id="chat-id" 
                        placeholder="123456789" 
                        value={chatId}
                        onChange={(e) => setChatId(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="username">Telegram Username</Label>
                      <Input 
                        id="username" 
                        placeholder="yourname" 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button 
                    type="submit" 
                    className="mt-4"
                    disabled={connectTelegramMutation.isPending}
                  >
                    {connectTelegramMutation.isPending ? "Connecting..." : "Connect Telegram"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TelegramBotConnection;
