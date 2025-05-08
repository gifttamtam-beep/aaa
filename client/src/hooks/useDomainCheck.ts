import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { DomainCheckResult } from "@/types";
import { useToast } from "@/hooks/use-toast";

export function useDomainCheck() {
  const [isChecking, setIsChecking] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (domains: string[]): Promise<DomainCheckResult[]> => {
      setIsChecking(true);
      const res = await apiRequest("POST", "/api/check", { domains });
      return res.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/recent-blocked'] });
      queryClient.invalidateQueries({ queryKey: ['/api/history/recent'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      
      toast({
        title: "Domain check completed",
        description: "The domain check has been completed successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error checking domains",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsChecking(false);
    },
  });

  const checkDomains = (domains: string[]) => {
    if (!domains.length) {
      toast({
        title: "No domains provided",
        description: "Please enter at least one domain to check.",
        variant: "destructive",
      });
      return;
    }

    if (domains.length > 10) {
      toast({
        title: "Too many domains",
        description: "You can check a maximum of 10 domains at once.",
        variant: "destructive",
      });
      return;
    }

    return mutation.mutate(domains);
  };

  const checkSingleDomain = (domain: string) => {
    return checkDomains([domain]);
  };

  return {
    checkDomains,
    checkSingleDomain,
    isChecking: isChecking || mutation.isPending,
    results: mutation.data || [],
    error: mutation.error,
  };
}
