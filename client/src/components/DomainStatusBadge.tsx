import React from "react";
import { Badge } from "@/components/ui/badge";
import { Ban, CheckCircle, AlertCircle, HelpCircle } from "lucide-react";
import type { DomainStatus } from "@/types";

interface DomainStatusBadgeProps {
  status: DomainStatus;
  className?: string;
}

const DomainStatusBadge: React.FC<DomainStatusBadgeProps> = ({ status, className }) => {
  if (status === "blocked") {
    return (
      <Badge variant="destructive" className={className}>
        <Ban className="h-3 w-3 mr-1" /> Blocked
      </Badge>
    );
  }

  if (status === "accessible") {
    return (
      <Badge variant="success" className={`bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/20 ${className}`}>
        <CheckCircle className="h-3 w-3 mr-1" /> Accessible
      </Badge>
    );
  }

  if (status === "error") {
    return (
      <Badge variant="outline" className={`bg-amber-100 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/20 ${className}`}>
        <AlertCircle className="h-3 w-3 mr-1" /> Error
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={className}>
      <HelpCircle className="h-3 w-3 mr-1" /> Unknown
    </Badge>
  );
};

export default DomainStatusBadge;
