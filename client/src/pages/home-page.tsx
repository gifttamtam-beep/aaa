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
import { Loader2, ShieldCheck, Lock, Unlock, AlertTriangle } from "lucide-react";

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
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-20 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <div className="lg:w-1/2">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                Nawala Checker - Internet Positif Monitor
              </h1>
              <p className="text-xl mb-8 opacity-90">
                Check if your domains are blocked by Indonesia's Internet Positif filtering system
              </p>
              {!user && (
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href="/auth">
                    <Button size="lg" variant="secondary">Create Account</Button>
                  </Link>
                  <Button size="lg" variant="outline" className="text-white border-white hover:bg-white/10"
                    onClick={() => document.getElementById('checker')?.scrollIntoView({ behavior: 'smooth' })}>
                    Try Now
                  </Button>
                </div>
              )}
              {user && (
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href="/dashboard">
                    <Button size="lg" variant="secondary">Go to Dashboard</Button>
                  </Link>
                </div>
              )}
            </div>
            <div className="lg:w-1/2 flex justify-center">
              <ShieldCheck className="h-48 w-48 opacity-90" />
            </div>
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
                <CardTitle>Real-time Checking</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Check domains against Nawala's Internet Positif filtering system in real-time to see if they're blocked in Indonesia.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Monitoring System</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Create an account to continuously monitor your domains and receive alerts when their status changes.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Telegram Notifications</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Receive instant Telegram notifications when any of your monitored domains are blocked or unblocked.</p>
              </CardContent>
            </Card>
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
      <footer className="bg-gray-800 text-white py-12 px-4">
        <div className="container mx-auto max-w-5xl">
          <div className="flex flex-col md:flex-row justify-between">
            <div className="mb-6 md:mb-0">
              <h3 className="text-xl font-bold mb-4">Nawala Checker</h3>
              <p className="text-gray-400 max-w-md">
                A tool for checking and monitoring domains against Indonesia's
                Internet Positif filtering system.
              </p>
            </div>
            <div>
              <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/">
                    <a className="text-gray-400 hover:text-white">Home</a>
                  </Link>
                </li>
                {!user && (
                  <li>
                    <Link href="/auth">
                      <a className="text-gray-400 hover:text-white">Login/Register</a>
                    </Link>
                  </li>
                )}
                {user && (
                  <li>
                    <Link href="/dashboard">
                      <a className="text-gray-400 hover:text-white">Dashboard</a>
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-500 text-sm">
            <p>© {new Date().getFullYear()} Nawala Checker. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}