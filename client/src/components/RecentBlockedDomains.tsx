import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Eye, RefreshCw, GlobeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import { formatDistanceToNow } from "date-fns";
import type { Domain } from "@/types";
import { useDomainCheck } from "@/hooks/useDomainCheck";

const RecentBlockedDomains = () => {
  const { data: domains, isLoading, error } = useQuery<Domain[]>({
    queryKey: ['/api/dashboard/recent-blocked'],
  });
  
  const { checkSingleDomain, isChecking } = useDomainCheck();

  if (isLoading) {
    return (
      <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Recently Blocked Domains</h2>
          <Link href="/domains" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
            View all
          </Link>
        </div>
        <div className="p-2">
          <div className="space-y-3 p-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center">
                <Skeleton className="h-6 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white">Recently Blocked Domains</h2>
        </div>
        <div className="p-6">
          <p className="text-red-500 dark:text-red-400">Error loading blocked domains</p>
        </div>
      </div>
    );
  }

  return (
    <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white">Recently Blocked Domains</h2>
        <Link href="/domains" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
          View all
        </Link>
      </div>
      <div className="p-2">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-700/50 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                <th className="px-4 py-3">Domain</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Detected</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {domains && domains.length > 0 ? (
                domains.map((domain) => (
                  <tr key={domain.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/25">
                    <td className="px-4 py-3 text-sm font-medium text-gray-800 dark:text-gray-200">
                      <div className="flex items-center">
                        <GlobeIcon className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="font-mono">{domain.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <DomainStatusBadge status={domain.status} />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      {domain.lastChecked 
                        ? formatDistanceToNow(new Date(domain.lastChecked), { addSuffix: true }) 
                        : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex space-x-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300" 
                          aria-label="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-300" 
                          aria-label="Test Again"
                          onClick={() => checkSingleDomain(domain.name)}
                          disabled={isChecking}
                        >
                          <RefreshCw className={`h-4 w-4 ${isChecking ? 'animate-spin' : ''}`} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                    No blocked domains found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RecentBlockedDomains;
