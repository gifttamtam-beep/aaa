import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { DomainCheckResult } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, ShieldCheck, Lock, Unlock, AlertTriangle, Mail, Phone, MapPin } from "lucide-react";

export default function HomePage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [domains, setDomains] = useState<string>("");
  const [results, setResults] = useState<DomainCheckResult[]>([]);

  const checkMutation = useMutation({
    mutationFn: async (domains: string[]) => {
      const res = await apiRequest("POST", "/api/check/public", { domains });
      return res.json() as Promise<DomainCheckResult[]>;
    },
    onSuccess: (data) => {
      setResults(data);
    },
    onError: (error: Error) => {
      toast({
        title: "Error checking domains",
        description: error.message || "An error occurred while checking the domains.",
        variant: "destructive",
      });
    },
  });

  const handleCheck = () => {
    const domainList = domains
      .split(/[\n,]/)
      .map((domain) => domain.trim())
      .filter((domain) => domain.length > 0);

    if (domainList.length === 0) {
      toast({
        title: "No domains provided",
        description: "Please enter at least one domain to check.",
        variant: "destructive",
      });
      return;
    }

    if (domainList.length > 10) {
      toast({
        title: "Too many domains",
        description: "You can check up to 10 domains at once.",
        variant: "destructive",
      });
      return;
    }

    checkMutation.mutate(domainList);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "blocked":
        return (
          <Badge variant="destructive" className="gap-1">
            <Lock className="h-3 w-3" /> Blocked
          </Badge>
        );
      case "accessible":
        return (
          <Badge variant="secondary" className="gap-1 bg-green-600 hover:bg-green-700 text-white">
            <Unlock className="h-3 w-3" /> Accessible
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="gap-1">
            <AlertTriangle className="h-3 w-3" /> Unknown
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-800 via-indigo-700 to-blue-600 text-white py-28 px-4">
        {/* Background decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-10 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute top-40 right-10 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
          
          {/* Grid pattern */}
          <div className="absolute inset-0 bg-grid-white/[0.05] bg-[length:20px_20px]"></div>
        </div>
        
        <div className="container mx-auto max-w-6xl relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="lg:w-1/2 text-center lg:text-left">
              <h1 className="text-5xl md:text-6xl font-extrabold mb-6 leading-tight">
                <span className="inline-block bg-clip-text text-transparent bg-gradient-to-r from-blue-100 to-blue-50">
                  Nawala Checker
                </span>
                <br />
                <span className="text-4xl md:text-5xl text-indigo-200">
                  Internet Positif Monitor
                </span>
              </h1>
              <p className="text-xl mb-10 text-blue-100 max-w-lg mx-auto lg:mx-0">
                Monitoring domain Anda terhadap filter Internet Positif Indonesia dengan solusi pemantauan yang terintegrasi dengan notifikasi Telegram.
              </p>
              
              {!user && (
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/auth">
                    <Button size="lg" className="bg-white text-indigo-700 hover:bg-blue-50 font-semibold text-lg px-8 py-6 h-auto">
                      Buat Akun
                    </Button>
                  </Link>
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="text-white border-white hover:bg-white/10 font-semibold text-lg px-8 py-6 h-auto"
                    onClick={() => document.getElementById('checker')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    Coba Sekarang
                  </Button>
                </div>
              )}
              
              {user && (
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/dashboard">
                    <Button size="lg" className="bg-white text-indigo-700 hover:bg-blue-50 font-semibold text-lg px-8 py-6 h-auto">
                      Pergi ke Dashboard
                    </Button>
                  </Link>
                </div>
              )}
            </div>
            
            <div className="lg:w-1/2 flex justify-center">
              <div className="relative">
                {/* Main icon */}
                <div className="bg-white/10 backdrop-blur-sm rounded-full p-10 shadow-2xl">
                  <ShieldCheck className="h-52 w-52 text-white" />
                </div>
                
                {/* Floating decoration elements */}
                <div className="absolute -top-4 -right-4 bg-blue-400/20 backdrop-blur-sm rounded-xl p-3 shadow-lg animate-float">
                  <Lock className="h-8 w-8 text-white" />
                </div>
                <div className="absolute -bottom-4 -left-4 bg-indigo-400/20 backdrop-blur-sm rounded-xl p-3 shadow-lg animate-float animation-delay-2000">
                  <Unlock className="h-8 w-8 text-white" />
                </div>
                <div className="absolute top-1/2 -right-10 bg-purple-400/20 backdrop-blur-sm rounded-xl p-3 shadow-lg animate-float animation-delay-1000">
                  <AlertTriangle className="h-8 w-8 text-white" />
                </div>
              </div>
            </div>
          </div>
          
          {/* Highlighted stats */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <div className="text-4xl font-bold mb-2">100+</div>
              <div className="text-blue-100">Situs Dipantau</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <div className="text-4xl font-bold mb-2">Real-time</div>
              <div className="text-blue-100">Pemantauan Cepat</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 shadow-lg">
              <div className="text-4xl font-bold mb-2">24/7</div>
              <div className="text-blue-100">Notifikasi Telegram</div>
            </div>
          </div>
          
          {/* Wave divider */}
          <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-0">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 120" preserveAspectRatio="none" className="relative block w-full h-16 text-white">
              <path d="M0,0V46.29c47.79,22.2,103.59,32.17,158,28,70.36-5.37,136.33-33.31,206.8-37.5C438.64,32.43,512.34,53.67,583,72.05c69.27,18,138.3,24.88,209.4,13.08,36.15-6,69.85-17.84,104.45-29.34C989.49,25,1113-14.29,1200,52.47V0Z" opacity=".25" className="fill-white"></path>
              <path d="M0,0V15.81C13,36.92,27.64,56.86,47.69,72.05,99.41,111.27,165,111,224.58,91.58c31.15-10.15,60.09-26.07,89.67-39.8,40.92-19,84.73-46,130.83-49.67,36.26-2.85,70.9,9.42,98.6,31.56,31.77,25.39,62.32,62,103.63,73,40.44,10.79,81.35-6.69,119.13-24.28s75.16-39,116.92-43.05c59.73-5.85,113.28,22.88,168.9,38.84,30.2,8.66,59,6.17,87.09-7.5,22.43-10.89,48-26.93,60.65-49.24V0Z" opacity=".5" className="fill-white"></path>
              <path d="M0,0V5.63C149.93,59,314.09,71.32,475.83,42.57c43-7.64,84.23-20.12,127.61-26.46,59-8.63,112.48,12.24,165.56,35.4C827.93,77.22,886,95.24,951.2,90c86.53-7,172.46-45.71,248.8-84.81V0Z" className="fill-white"></path>
            </svg>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-center mb-12">Why Use Nawala Checker?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ShieldCheck className="h-5 w-5 mr-2 text-blue-500" />
                  Real-time Checking
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p>Check domains against Nawala's Internet Positif filtering system in real-time to see if they're blocked in Indonesia.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Loader2 className="h-5 w-5 mr-2 text-blue-500" />
                  Monitoring System
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p>Create an account to continuously monitor your domains and receive alerts when their status changes.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Mail className="h-5 w-5 mr-2 text-blue-500" />
                  Instant Notifications
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p>Receive instant Telegram notifications when any of your monitored domains are blocked or unblocked.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
      
      {/* Pricing Section */}
      <section className="py-16 px-4 bg-gray-50">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Pilih Paket Berlangganan</h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Kami menawarkan berbagai paket untuk memenuhi kebutuhan pemantauan domain Anda dengan fitur yang berbeda
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Basic Plan */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden transition-transform hover:scale-105">
              <div className="p-8 bg-gradient-to-br from-blue-50 to-blue-100">
                <h3 className="text-xl font-bold text-gray-800 mb-2">Basic Plan</h3>
                <div className="flex items-baseline">
                  <span className="text-4xl font-bold text-blue-600">Rp99.000</span>
                  <span className="text-gray-500 ml-2">/bulan</span>
                </div>
                <p className="mt-4 text-gray-600">Perfect for small businesses monitoring a few domains</p>
              </div>
              
              <div className="p-8">
                <ul className="space-y-3">
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>10 domain maksimum</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Pemeriksaan setiap 60 menit</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Notifikasi Email</span>
                  </li>
                  <li className="flex items-center text-gray-400">
                    <div className="bg-gray-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </div>
                    <span>Notifikasi Telegram</span>
                  </li>
                  <li className="flex items-center text-gray-400">
                    <div className="bg-gray-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </div>
                    <span>API Access</span>
                  </li>
                </ul>
                
                <Link href="/auth">
                  <Button className="w-full mt-8 bg-blue-600 hover:bg-blue-700">
                    Daftar Sekarang
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Pro Plan */}
            <div className="bg-white rounded-xl shadow-xl overflow-hidden transform scale-105 relative z-10 border-2 border-blue-500">
              <div className="absolute top-0 right-0">
                <div className="bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
                  POPULER
                </div>
              </div>
              
              <div className="p-8 bg-gradient-to-br from-blue-500 to-blue-600">
                <h3 className="text-xl font-bold text-white mb-2">Pro Plan</h3>
                <div className="flex items-baseline">
                  <span className="text-4xl font-bold text-white">Rp199.000</span>
                  <span className="text-blue-100 ml-2">/bulan</span>
                </div>
                <p className="mt-4 text-blue-100">Ideal for medium businesses with frequent monitoring needs</p>
              </div>
              
              <div className="p-8">
                <ul className="space-y-3">
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>50 domain maksimum</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Pemeriksaan setiap 15 menit</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Notifikasi Email</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-blue-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Notifikasi Telegram</span>
                  </li>
                  <li className="flex items-center text-gray-400">
                    <div className="bg-gray-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </div>
                    <span>API Access</span>
                  </li>
                </ul>
                
                <Link href="/auth">
                  <Button className="w-full mt-8 bg-blue-600 hover:bg-blue-700">
                    Daftar Sekarang
                  </Button>
                </Link>
              </div>
            </div>
            
            {/* Enterprise Plan */}
            <div className="bg-white rounded-xl shadow-lg overflow-hidden transition-transform hover:scale-105">
              <div className="p-8 bg-gradient-to-br from-indigo-50 to-indigo-100">
                <h3 className="text-xl font-bold text-gray-800 mb-2">Enterprise Plan</h3>
                <div className="flex items-baseline">
                  <span className="text-4xl font-bold text-indigo-600">Rp399.000</span>
                  <span className="text-gray-500 ml-2">/bulan</span>
                </div>
                <p className="mt-4 text-gray-600">Complete solution for large organizations with critical domain monitoring</p>
              </div>
              
              <div className="p-8">
                <ul className="space-y-3">
                  <li className="flex items-center">
                    <div className="bg-indigo-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>200 domain maksimum</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-indigo-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Pemeriksaan setiap 5 menit</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-indigo-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Notifikasi Email</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-indigo-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>Notifikasi Telegram</span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-indigo-100 p-1 rounded-full mr-3">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                      </svg>
                    </div>
                    <span>API Access</span>
                  </li>
                </ul>
                
                <Link href="/auth">
                  <Button className="w-full mt-8 bg-indigo-600 hover:bg-indigo-700">
                    Daftar Sekarang
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          
          <div className="text-center mt-12">
            <p className="text-gray-600">
              Butuh paket khusus? <a href="#contact" className="text-blue-600 hover:underline font-medium">Hubungi kami</a> untuk solusi yang disesuaikan
            </p>
          </div>
        </div>
      </section>

      {/* Domain Checker */}
      <section id="checker" className="py-16 px-4 bg-white">
        <div className="container mx-auto max-w-4xl">
          <Card className="border-2 shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Check Your Domains</CardTitle>
              <CardDescription>
                Enter up to 10 domains to check their status against Internet Positif
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="domains" className="text-sm font-medium">
                    Domains (one per line or comma-separated)
                  </label>
                  <Textarea
                    id="domains"
                    placeholder="example.com&#10;another-example.org&#10;test.net"
                    rows={5}
                    value={domains}
                    onChange={(e) => setDomains(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximum 10 domains per check. No http:// or https:// prefix needed.
                  </p>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleCheck}
                  disabled={checkMutation.isPending}
                >
                  {checkMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Checking...
                    </>
                  ) : (
                    "Check Domains"
                  )}
                </Button>

                {/* Results */}
                {results.length > 0 && (
                  <div className="space-y-4 mt-8">
                    <h3 className="text-lg font-medium">Results</h3>
                    <div className="rounded-md border">
                      <div className="bg-muted px-4 py-3 flex items-center gap-4 font-medium">
                        <div className="w-5/12">Domain</div>
                        <div className="w-3/12">Status</div>
                        <div className="w-4/12">Response Time</div>
                      </div>
                      <div className="divide-y">
                        {results.map((result, index) => (
                          <div
                            key={index}
                            className="px-4 py-3 flex items-center gap-4"
                          >
                            <div className="w-5/12 font-medium truncate">
                              {result.name}
                            </div>
                            <div className="w-3/12">
                              {getStatusBadge(result.status)}
                            </div>
                            <div className="w-4/12 text-muted-foreground">
                              {result.responseTime !== undefined
                                ? `${result.responseTime}ms`
                                : "N/A"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {!user && (
                      <div className="bg-muted p-4 rounded-md mt-4">
                        <p className="text-sm">
                          <strong>Want to monitor these domains?</strong>{" "}
                          <Link href="/auth">
                            <a className="text-blue-600 hover:underline">
                              Create an account
                            </a>
                          </Link>{" "}
                          to set up monitoring and receive notifications when domains are blocked.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gradient-to-tr from-gray-900 to-gray-800 text-white py-16 px-4 relative overflow-hidden">
        {/* Background decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none opacity-10">
          <div className="absolute -top-20 left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-overlay filter blur-3xl"></div>
          <div className="absolute top-60 right-20 w-72 h-72 bg-indigo-500 rounded-full mix-blend-overlay filter blur-3xl"></div>
        </div>
        
        {/* Footer content */}
        <div className="container mx-auto max-w-6xl relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
            <div className="col-span-2">
              <div className="flex items-center mb-6">
                <ShieldCheck className="h-8 w-8 mr-3 text-indigo-400" />
                <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-300">
                  Nawala Checker
                </h3>
              </div>
              <p className="text-gray-400 mb-6 text-lg">
                Monitoring domain Anda terhadap sistem filter Internet Positif Indonesia
                dengan solusi pemantauan terintegrasi dan notifikasi Telegram otomatis.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="p-2 bg-gray-800 rounded-full hover:bg-indigo-800 transition-colors">
                  <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd"></path>
                  </svg>
                </a>
                <a href="#" className="p-2 bg-gray-800 rounded-full hover:bg-indigo-800 transition-colors">
                  <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84"></path>
                  </svg>
                </a>
                <a href="#" className="p-2 bg-gray-800 rounded-full hover:bg-indigo-800 transition-colors">
                  <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd"></path>
                  </svg>
                </a>
                <a href="#" className="p-2 bg-gray-800 rounded-full hover:bg-indigo-800 transition-colors">
                  <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c5.51 0 10-4.48 10-10S17.51 2 12 2zm6.605 4.61a8.502 8.502 0 011.93 5.314c-.281-.054-3.101-.629-5.943-.271-.065-.141-.12-.293-.184-.445a25.416 25.416 0 00-.564-1.236c3.145-1.28 4.577-3.124 4.761-3.362zM12 3.475c2.17 0 4.154.813 5.662 2.148-.152.216-1.443 1.941-4.48 3.08-1.399-2.57-2.95-4.675-3.189-5A8.687 8.687 0 0112 3.475zm-3.633.803a53.896 53.896 0 013.167 4.935c-3.992 1.063-7.517 1.04-7.896 1.04a8.581 8.581 0 014.729-5.975zM3.453 12.01v-.21c.37.01 4.512.065 8.775-1.215.25.477.477.965.694 1.453-.109.033-.228.065-.336.098-4.404 1.42-6.747 5.303-6.942 5.629a8.522 8.522 0 01-2.19-5.705zM12 20.547a8.482 8.482 0 01-5.239-1.8c.152-.315 1.888-3.656 6.703-5.337.022-.01.033-.01.054-.022a35.318 35.318 0 011.823 6.475 8.4 8.4 0 01-3.341.684zm4.761-1.465c-.086-.52-.542-3.015-1.659-6.084 2.679-.423 5.022.271 5.314.369a8.468 8.468 0 01-3.655 5.715z" clipRule="evenodd"></path>
                  </svg>
                </a>
              </div>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-6 text-indigo-300">Navigasi</h4>
              <ul className="space-y-3">
                <li>
                  <Link href="/">
                    <div className="text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center">
                      <span className="mr-2">›</span> Beranda
                    </div>
                  </Link>
                </li>
                {!user && (
                  <li>
                    <Link href="/auth">
                      <div className="text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center">
                        <span className="mr-2">›</span> Masuk/Daftar
                      </div>
                    </Link>
                  </li>
                )}
                {user && (
                  <li>
                    <Link href="/dashboard">
                      <div className="text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center">
                        <span className="mr-2">›</span> Dashboard
                      </div>
                    </Link>
                  </li>
                )}
                <li>
                  <a href="#checker" className="text-gray-400 hover:text-white transition-colors cursor-pointer flex items-center">
                    <span className="mr-2">›</span> Periksa Domain
                  </a>
                </li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-6 text-indigo-300">Hubungi Kami</h4>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <span className="text-indigo-400 mr-3 mt-1"><Mail className="h-5 w-5" /></span>
                  <span className="text-gray-400">support@nawalachecker.id</span>
                </li>
                <li className="flex items-start">
                  <span className="text-indigo-400 mr-3 mt-1"><Phone className="h-5 w-5" /></span>
                  <span className="text-gray-400">+62 812 3456 7890</span>
                </li>
                <li className="flex items-start">
                  <span className="text-indigo-400 mr-3 mt-1"><MapPin className="h-5 w-5" /></span>
                  <span className="text-gray-400">Jakarta, Indonesia</span>
                </li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-500 text-sm">
            <p>© {new Date().getFullYear()} Nawala Checker. Seluruh hak cipta dilindungi.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}