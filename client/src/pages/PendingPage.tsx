import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, MessageCircle, CheckCircle2, CreditCard } from "lucide-react";

export default function PendingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-yellow-100 rounded-full mb-4">
            <Clock className="h-8 w-8 text-yellow-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Akun Sedang Menunggu Aktivasi
          </h1>
          <p className="text-lg text-gray-600">
            Selamat datang, <span className="font-semibold">{user?.username}</span>!
          </p>
        </div>

        {/* Main Card */}
        <Card className="shadow-xl border-0">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-xl text-gray-800">
              Langkah Selanjutnya untuk Mengaktifkan Akun
            </CardTitle>
            <CardDescription className="text-base">
              Akun Anda telah berhasil dibuat, namun masih perlu diaktivasi oleh admin setelah pembayaran dikonfirmasi
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Status Steps */}
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <CheckCircle2 className="h-6 w-6 text-green-500" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Pendaftaran Berhasil</p>
                  <p className="text-sm text-gray-600">Akun Anda telah dibuat dengan username "{user?.username}"</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <Clock className="h-6 w-6 text-yellow-500" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Menunggu Pembayaran</p>
                  <p className="text-sm text-gray-600">Silakan hubungi admin untuk melanjutkan proses pembayaran</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <div className="h-6 w-6 border-2 border-gray-300 rounded-full"></div>
                </div>
                <div>
                  <p className="font-medium text-gray-400">Aktivasi Akun</p>
                  <p className="text-sm text-gray-400">Admin akan mengaktifkan akun setelah pembayaran dikonfirmasi</p>
                </div>
              </div>
            </div>

            {/* Payment Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-3">
                <CreditCard className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-blue-900">Instruksi Pembayaran</h3>
              </div>
              <div className="space-y-2 text-sm text-blue-800">
                <p>1. Klik tombol "Hubungi Admin" di bawah untuk menghubungi admin via Telegram</p>
                <p>2. Berikan informasi username dan paket yang dipilih</p>
                <p>3. Ikuti instruksi pembayaran yang diberikan admin</p>
                <p>4. Setelah pembayaran dikonfirmasi, akun akan diaktifkan dalam 1x24 jam</p>
              </div>
            </div>

            {/* Contact Admin Button */}
            <div className="text-center pt-4">
              <a 
                href="https://t.me/xblackflower" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-block"
              >
                <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg">
                  <MessageCircle className="mr-2 h-5 w-5" />
                  Hubungi Admin di Telegram
                </Button>
              </a>
              <p className="text-sm text-gray-600 mt-3">
                Admin Telegram: @xblackflower
              </p>
            </div>

            {/* What happens next */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-900 mb-2">Setelah Akun Diaktifkan</h3>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>✅ Akses penuh ke dashboard monitoring</li>
                <li>✅ Dapat menambah dan memantau domain</li>
                <li>✅ Menerima notifikasi real-time</li>
                <li>✅ Akses ke semua fitur sesuai paket yang dipilih</li>
              </ul>
            </div>

            {/* Logout option */}
            <div className="text-center pt-4 border-t">
              <Button 
                variant="outline" 
                onClick={() => window.location.href = '/auth'}
                className="text-gray-600"
              >
                Logout & Kembali ke Homepage
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}