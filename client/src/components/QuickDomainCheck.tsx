import { useState, useEffect } from "react";
import { Search, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDomainCheck } from "@/hooks/useDomainCheck";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAudioNotification } from "@/hooks/useAudioNotification";

const QuickDomainCheck = () => {
  const [domain, setDomain] = useState("");
  const { checkSingleDomain, isChecking, results } = useDomainCheck();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { playBlockedAlert } = useAudioNotification();

  const result = results && results.length > 0 ? results[0] : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!domain.trim()) return;

    checkSingleDomain(domain.trim());
  };

  // Play sound when domain check result shows blocked
  useEffect(() => {
    if (result && result.status === 'blocked') {
      playBlockedAlert();
    }
  }, [result, playBlockedAlert]);

  // Add to monitoring mutation
  const addToMonitoringMutation = useMutation({
    mutationFn: async (domainName: string) => {
      // First, check if domain exists and get its ID
      const domains = await queryClient.fetchQuery({
        queryKey: ['/api/domains'],
      });

      const existingDomain = domains.find((d: any) => d.name === domainName);

      if (existingDomain) {
        // Update existing domain
        return apiRequest("PATCH", `/api/domains/${existingDomain.id}`, { 
          isMonitored: true 
        });
      } else {
        // Create new domain with monitoring enabled
        return apiRequest("POST", "/api/domains", {
          name: domainName,
          isMonitored: true
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });

      toast({
        title: "Added to monitoring",
        description: `Domain ${domain} has been added to monitoring.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error adding to monitoring",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });

  const handleAddToMonitoring = () => {
    if (result && result.name) {
      addToMonitoringMutation.mutate(result.name);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white">Quick Domain Check</h2>
      </div>
      <div className="p-6">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="quick-domain" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Enter domain to check:
            </label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <Input
                type="text"
                id="quick-domain"
                className="flex-1 focus:ring-blue-500 focus:border-blue-500 block w-full min-w-0 rounded-md sm:text-sm border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                placeholder="example.com"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                disabled={isChecking}
              />
              <Button
                type="submit"
                className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                disabled={isChecking || !domain.trim()}
              >
                {isChecking ? "Checking..." : "Check"}
              </Button>
            </div>
          </div>
        </form>

        {!result && !isChecking && (
          <div className="mt-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-700/50">
            <div className="text-center py-8">
              <div className="mb-4 text-gray-400 dark:text-gray-500">
                <Search className="h-12 w-12 mx-auto" />
              </div>
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                Enter a domain to check its Nawala status
              </h3>
            </div>
          </div>
        )}

        {isChecking && (
          <div className="mt-6">
            <Card>
              <CardContent className="p-4 flex items-center justify-center">
                <div className="animate-spin mr-2">
                  <svg className="h-5 w-5 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                </div>
                <span>Checking domain...</span>
              </CardContent>
            </Card>
          </div>
        )}

        {result && !isChecking && (
          <div className="mt-6">
            <Card className={`border ${
              result.status === 'accessible' 
                ? 'border-green-200 dark:border-green-900/30 bg-green-50 dark:bg-green-900/10' 
                : result.status === 'blocked'
                ? 'border-red-200 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10'
                : 'border-amber-200 dark:border-amber-900/30 bg-amber-50 dark:bg-amber-900/10'
            }`}>
              <CardContent className="p-4">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    {result.status === 'accessible' ? (
                      <CheckCircle className="text-green-500 dark:text-green-400 h-6 w-6" />
                    ) : result.status === 'blocked' ? (
                      <svg className="h-6 w-6 text-red-500 dark:text-red-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                      </svg>
                    ) : (
                      <svg className="h-6 w-6 text-amber-500 dark:text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    )}
                  </div>
                  <div className="ml-3">
                    <h3 className={`text-sm font-medium ${
                      result.status === 'accessible' 
                        ? 'text-green-800 dark:text-green-400' 
                        : result.status === 'blocked'
                        ? 'text-red-800 dark:text-red-400'
                        : 'text-amber-800 dark:text-amber-400'
                    }`}>
                      <span className="font-mono">{result.name}</span> is <DomainStatusBadge status={result.status} />
                    </h3>
                    <div className={`mt-2 text-sm ${
                      result.status === 'accessible' 
                        ? 'text-green-700 dark:text-green-500' 
                        : result.status === 'blocked'
                        ? 'text-red-700 dark:text-red-500'
                        : 'text-amber-700 dark:text-amber-500'
                    }`}>
                      <p>
                        {result.status === 'accessible' 
                          ? 'Domain is accessible through Internet Positif' 
                          : result.status === 'blocked'
                          ? 'Domain is blocked by Internet Positif'
                          : 'Error checking domain status'}
                      </p>
                      {result.responseTime && (
                        <p className="mt-1">Response time: {result.responseTime}ms</p>
                      )}
                    </div>
                    <div className="mt-4">
                      <div className="-mx-2 -my-1.5 flex">
                        <Button
                          variant="ghost"
                          onClick={handleAddToMonitoring}
                          disabled={addToMonitoringMutation.isPending}
                          className={`px-2 py-1.5 rounded-md text-sm font-medium ${
                            result.status === 'accessible' 
                              ? 'text-green-800 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20' 
                              : result.status === 'blocked'
                              ? 'text-red-800 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20'
                              : 'text-amber-800 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/20'
                          }`}
                        >
                          {addToMonitoringMutation.isPending ? "Adding..." : "Add to monitoring"}
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => checkSingleDomain(result.name)}
                          disabled={isChecking}
                          className={`ml-3 px-2 py-1.5 rounded-md text-sm font-medium ${
                            result.status === 'accessible' 
                              ? 'text-green-800 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20' 
                              : result.status === 'blocked'
                              ? 'text-red-800 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20'
                              : 'text-amber-800 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/20'
                          }`}
                        >
                          Check again
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuickDomainCheck;