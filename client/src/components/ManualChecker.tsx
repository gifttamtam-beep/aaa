import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useDomainCheck } from "@/hooks/useDomainCheck";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAudioNotification } from "@/hooks/useAudioNotification";
import { Loader2, Globe } from "lucide-react";
import type { DomainCheckResult } from "@/types";

const ManualChecker = () => {
  const [domainText, setDomainText] = useState("");
  const { checkDomains, isChecking, results } = useDomainCheck();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { playNotificationSound } = useAudioNotification();

  useEffect(() => {
    if (results && results.some(result => result.status === 'blocked')) {
      playNotificationSound();
    }
  }, [results, playNotificationSound]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!domainText.trim()) {
      toast({
        title: "No domains provided",
        description: "Please enter at least one domain to check.",
        variant: "destructive",
      });
      return;
    }

    // Split by newlines and filter empty lines
    const domains = domainText
      .split("\n")
      .map(d => d.trim())
      .filter(Boolean);

    if (domains.length > 10) {
      toast({
        title: "Too many domains",
        description: "You can check a maximum of 10 domains at once.",
        variant: "destructive",
      });
      return;
    }

    checkDomains(domains);
  };

  // Add to monitoring mutation
  const addToMonitoringMutation = useMutation({
    mutationFn: async (domainName: string) => {
      // First, check if domain exists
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
        description: "Domain has been added to monitoring.",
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

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white">Manual Domain Checker</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Check multiple domains at once (up to 10)</p>
      </div>

      <div className="p-6">
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label 
              htmlFor="domains-textarea" 
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Enter domains (one per line, max 10)
            </label>
            <Textarea
              id="domains-textarea"
              rows={5}
              className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white rounded-md"
              placeholder="example.com&#10;example.org&#10;example.net"
              value={domainText}
              onChange={(e) => setDomainText(e.target.value)}
              disabled={isChecking}
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              disabled={isChecking || !domainText.trim()}
            >
              {isChecking ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Checking...
                </>
              ) : (
                "Check Domains"
              )}
            </Button>
          </div>
        </form>

        {/* Results */}
        {(results && results.length > 0) && (
          <div className="mt-8 border-t border-gray-200 dark:border-gray-700 pt-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Results</h3>

            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-700">
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Domain</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Response Time</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {results.map((result: DomainCheckResult, i: number) => (
                      <tr key={`${result.name}-${i}`}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white font-mono">
                          <div className="flex items-center">
                            <Globe className="h-4 w-4 text-gray-400 mr-2" />
                            {result.name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <DomainStatusBadge status={result.status} />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          {result.responseTime ? `${result.responseTime} ms` : 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                            onClick={() => addToMonitoringMutation.mutate(result.name)}
                            disabled={addToMonitoringMutation.isPending}
                          >
                            {addToMonitoringMutation.isPending ? (
                              <>
                                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                                Adding...
                              </>
                            ) : (
                              "Add to monitoring"
                            )}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManualChecker;