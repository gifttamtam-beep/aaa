import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import { AlertCircle, Loader2, Clock, Download } from "lucide-react";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import type { CheckHistoryWithDomain } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface DomainHistoryProps {
  domainId?: number;
  limit?: number;
}

const DomainHistory = ({ domainId, limit = 20 }: DomainHistoryProps) => {
  const { toast } = useToast();
  
  // If domainId is provided, we fetch history for that specific domain
  // Otherwise, we fetch recent checks across all domains
  const queryKey = domainId 
    ? [`/api/domains/${domainId}/history${limit ? `?limit=${limit}` : ''}`]
    : [`/api/history/recent${limit ? `?limit=${limit}` : ''}`];
  
  const { data, isLoading, error } = useQuery<CheckHistoryWithDomain[]>({
    queryKey,
  });

  const exportData = () => {
    if (!data) return;
    
    // Convert data to CSV
    const headers = ["Domain", "Status", "Response Time (ms)", "Checked At"];
    const csvRows = [headers.join(",")];
    
    data.forEach((check) => {
      const row = [
        check.domainName,
        check.status,
        check.responseTime || "N/A",
        format(new Date(check.checkedAt), "yyyy-MM-dd HH:mm:ss")
      ];
      csvRows.push(row.map(value => `"${value}"`).join(","));
    });
    
    const csvContent = csvRows.join("\n");
    
    // Create download link
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    link.setAttribute("href", url);
    link.setAttribute("download", `domain-history-${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.style.visibility = "hidden";
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "Export successful",
      description: "History data has been exported to CSV.",
    });
  };

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center text-red-500 dark:text-red-400">
            <AlertCircle className="h-5 w-5 mr-2" />
            <p>Error loading history data</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
          <div>
            <CardTitle>{domainId ? "Domain Check History" : "Recent Checks"}</CardTitle>
            <CardDescription>
              {domainId 
                ? "History of checks for this domain" 
                : "Recent checks across all domains"}
            </CardDescription>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={exportData}
            disabled={isLoading || !data || data.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Export to CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : data && data.length > 0 ? (
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  {!domainId && <TableHead>Domain</TableHead>}
                  <TableHead>Status</TableHead>
                  <TableHead>Response Time</TableHead>
                  <TableHead>Checked At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((check) => (
                  <TableRow key={check.id}>
                    {!domainId && (
                      <TableCell className="font-mono font-medium">
                        {check.domainName}
                      </TableCell>
                    )}
                    <TableCell>
                      <DomainStatusBadge status={check.status} />
                    </TableCell>
                    <TableCell>
                      {check.responseTime ? `${check.responseTime} ms` : "N/A"}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500 dark:text-gray-400">
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        <span title={format(new Date(check.checkedAt), "PPpp")}>
                          {formatDistanceToNow(new Date(check.checkedAt), { addSuffix: true })}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <Clock className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>No history data available</p>
            {domainId && (
              <p className="mt-2 text-sm">Run a check on this domain to see results</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DomainHistory;
