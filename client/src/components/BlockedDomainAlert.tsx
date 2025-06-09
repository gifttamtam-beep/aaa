
import React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock, ExternalLink, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BlockedDomainAlertProps {
  domainName: string;
  detectedAt: Date;
  onRecheck?: () => void;
  onDismiss?: () => void;
}

const BlockedDomainAlert: React.FC<BlockedDomainAlertProps> = ({
  domainName,
  detectedAt,
  onRecheck,
  onDismiss
}) => {
  const { toast } = useToast();

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return "Baru saja";
    if (diffMinutes < 60) return `${diffMinutes} menit yang lalu`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} jam yang lalu`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} hari yang lalu`;
  };

  const handleRecheck = () => {
    if (onRecheck) {
      onRecheck();
      toast({
        title: "🔄 Mengecek ulang domain",
        description: `Memverifikasi status ${domainName}`,
      });
    }
  };

  return (
    <Alert className="border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800">
      <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
      <AlertTitle className="text-red-800 dark:text-red-300 flex items-center gap-2">
        🚫 Domain Terblokir Terdeteksi!
        <Badge variant="destructive" className="text-xs">
          BLOCKED
        </Badge>
      </AlertTitle>
      <AlertDescription className="text-red-700 dark:text-red-300 mt-2">
        <div className="space-y-3">
          <div>
            <p className="font-semibold">Domain: <span className="font-mono">{domainName}</span></p>
            <div className="flex items-center gap-2 text-sm mt-1">
              <Clock className="h-3 w-3" />
              <span>Terdeteksi {formatTimeAgo(detectedAt)}</span>
            </div>
          </div>
          
          <div className="bg-red-100 dark:bg-red-900/30 p-3 rounded-md">
            <p className="text-sm font-medium mb-1">ℹ️ Apa artinya ini?</p>
            <p className="text-sm">
              Domain <strong>{domainName}</strong> tidak dapat diakses karena terblokir oleh sistem Internet Positif Indonesia. 
              Domain ini mungkin mengandung konten yang tidak sesuai dengan regulasi.
            </p>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md border border-blue-200 dark:border-blue-800">
            <p className="text-sm font-medium mb-1 text-blue-800 dark:text-blue-300">💡 Yang bisa Anda lakukan:</p>
            <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
              <li>• Gunakan DNS alternatif seperti Cloudflare (1.1.1.1) atau Google (8.8.8.8)</li>
              <li>• Periksa apakah domain memiliki alamat alternatif</li>
              <li>• Hubungi penyedia domain untuk informasi lebih lanjut</li>
            </ul>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRecheck}
              className="text-red-700 dark:text-red-300 border-red-300 dark:border-red-700"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Cek Ulang
            </Button>
            {onDismiss && (
              <Button
                size="sm"
                variant="ghost"
                onClick={onDismiss}
                className="text-red-600 dark:text-red-400"
              >
                Tutup
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(domainName + " alternative domain")}`, '_blank')}
              className="text-blue-600 dark:text-blue-400"
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              Cari Alternatif
            </Button>
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
};

export default BlockedDomainAlert;
