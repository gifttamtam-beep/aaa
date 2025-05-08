import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Globe, 
  Pencil, 
  Trash2, 
  Search, 
  Plus, 
  Loader2, 
  RefreshCw,
  AlertCircle,
  ArrowUpDown,
  History
} from "lucide-react";
import DomainStatusBadge from "@/components/DomainStatusBadge";
import { useDomainCheck } from "@/hooks/useDomainCheck";
import { formatDistanceToNow } from "date-fns";
import type { Domain } from "@/types";

const DomainList = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [newDomain, setNewDomain] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingDomain, setEditingDomain] = useState<Domain | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [sortField, setSortField] = useState<keyof Domain>("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { checkSingleDomain, isChecking } = useDomainCheck();

  // Get domains
  const { data: domains, isLoading, error } = useQuery<Domain[]>({
    queryKey: ['/api/domains'],
  });

  // Add domain mutation
  const addDomainMutation = useMutation({
    mutationFn: async (domain: string) => {
      return apiRequest("POST", "/api/domains", {
        name: domain,
        isMonitored: false
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      
      toast({
        title: "Domain added",
        description: `Domain ${newDomain} has been added.`,
      });
      
      setNewDomain("");
      setIsAddOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error adding domain",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });

  // Update domain mutation
  const updateDomainMutation = useMutation({
    mutationFn: async (domain: Partial<Domain> & { id: number }) => {
      return apiRequest("PATCH", `/api/domains/${domain.id}`, domain);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      
      toast({
        title: "Domain updated",
        description: "Domain has been updated successfully.",
      });
      
      setEditingDomain(null);
      setIsEditOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error updating domain",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });

  // Delete domain mutation
  const deleteDomainMutation = useMutation({
    mutationFn: async (domainId: number) => {
      return apiRequest("DELETE", `/api/domains/${domainId}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/domains'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      
      toast({
        title: "Domain deleted",
        description: "Domain has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deleting domain",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    }
  });

  const handleAddDomain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) return;
    
    addDomainMutation.mutate(newDomain.trim());
  };

  const handleUpdateDomain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDomain) return;
    
    updateDomainMutation.mutate(editingDomain);
  };

  const handleToggleMonitoring = (domain: Domain) => {
    updateDomainMutation.mutate({
      id: domain.id,
      isMonitored: !domain.isMonitored
    });
  };

  const handleSortChange = (field: keyof Domain) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Filter and sort domains
  const filteredAndSortedDomains = domains
    ? [...domains]
        .filter(domain => 
          domain.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => {
          let comparison = 0;
          
          if (sortField === "lastChecked") {
            const dateA = a.lastChecked ? new Date(a.lastChecked).getTime() : 0;
            const dateB = b.lastChecked ? new Date(b.lastChecked).getTime() : 0;
            comparison = dateA - dateB;
          } else if (sortField === "createdAt") {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            comparison = dateA - dateB;
          } else if (sortField === "status") {
            comparison = a.status.localeCompare(b.status);
          } else {
            comparison = String(a[sortField]).localeCompare(String(b[sortField]));
          }
          
          return sortDirection === "asc" ? comparison : -comparison;
        })
    : [];

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center text-red-500 dark:text-red-400">
            <AlertCircle className="h-5 w-5 mr-2" />
            <p>Error loading domains</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const SortIndicator = ({ field }: { field: keyof Domain }) => {
    if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1" />;
    return sortDirection === "asc" 
      ? <svg className="h-4 w-4 ml-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M8 12L12 8L16 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12 8V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      : <svg className="h-4 w-4 ml-1" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M8 12L12 16L16 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M12 16V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <div>
            <CardTitle>Domain List</CardTitle>
            <CardDescription>
              Manage your domains and their monitoring status
            </CardDescription>
          </div>
          <div className="flex space-x-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500 dark:text-gray-400" />
              <Input
                type="search"
                placeholder="Search domains..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Domain
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Domain</DialogTitle>
                  <DialogDescription>
                    Enter the domain you want to monitor.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddDomain}>
                  <div className="py-4">
                    <Label htmlFor="domain-name" className="mb-2 block">Domain Name</Label>
                    <Input
                      id="domain-name"
                      placeholder="example.com"
                      value={newDomain}
                      onChange={(e) => setNewDomain(e.target.value)}
                      className="mb-1"
                    />
                    <p className="text-xs text-gray-500">Do not include http:// or https://</p>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={!newDomain.trim() || addDomainMutation.isPending}
                    >
                      {addDomainMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Add Domain
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer" 
                    onClick={() => handleSortChange("name")}
                  >
                    <div className="flex items-center">
                      Domain <SortIndicator field="name" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer" 
                    onClick={() => handleSortChange("status")}
                  >
                    <div className="flex items-center">
                      Status <SortIndicator field="status" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer" 
                    onClick={() => handleSortChange("lastChecked")}
                  >
                    <div className="flex items-center">
                      Last Checked <SortIndicator field="lastChecked" />
                    </div>
                  </TableHead>
                  <TableHead>
                    <div className="flex items-center">
                      Monitoring
                    </div>
                  </TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedDomains.length > 0 ? (
                  filteredAndSortedDomains.map((domain) => (
                    <TableRow key={domain.id}>
                      <TableCell className="font-mono font-medium">
                        <div className="flex items-center">
                          <Globe className="h-4 w-4 mr-2 text-gray-400" />
                          {domain.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DomainStatusBadge status={domain.status} />
                      </TableCell>
                      <TableCell className="text-sm text-gray-500 dark:text-gray-400">
                        {domain.lastChecked 
                          ? formatDistanceToNow(new Date(domain.lastChecked), { addSuffix: true }) 
                          : 'Never checked'}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={domain.isMonitored}
                          onCheckedChange={() => handleToggleMonitoring(domain)}
                          disabled={updateDomainMutation.isPending}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => checkSingleDomain(domain.name)}
                            disabled={isChecking}
                            title="Check domain"
                          >
                            <RefreshCw className={`h-4 w-4 ${isChecking ? 'animate-spin' : ''}`} />
                          </Button>
                          
                          <Dialog open={isEditOpen && editingDomain?.id === domain.id} onOpenChange={(open) => {
                            setIsEditOpen(open);
                            if (!open) setEditingDomain(null);
                          }}>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingDomain(domain);
                                  setIsEditOpen(true);
                                }}
                                title="Edit domain"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Edit Domain</DialogTitle>
                                <DialogDescription>
                                  Update domain information.
                                </DialogDescription>
                              </DialogHeader>
                              <form onSubmit={handleUpdateDomain}>
                                <div className="py-4">
                                  <Label htmlFor="edit-domain-name" className="mb-2 block">Domain Name</Label>
                                  <Input
                                    id="edit-domain-name"
                                    value={editingDomain?.name || ''}
                                    onChange={(e) => setEditingDomain(prev => prev ? { ...prev, name: e.target.value } : null)}
                                    className="mb-4"
                                  />
                                  
                                  <div className="flex items-center space-x-2">
                                    <Switch
                                      id="edit-domain-monitoring"
                                      checked={editingDomain?.isMonitored || false}
                                      onCheckedChange={(checked) => setEditingDomain(prev => prev ? { ...prev, isMonitored: checked } : null)}
                                    />
                                    <Label htmlFor="edit-domain-monitoring">Monitoring enabled</Label>
                                  </div>
                                </div>
                                <DialogFooter>
                                  <Button type="button" variant="outline" onClick={() => {
                                    setIsEditOpen(false);
                                    setEditingDomain(null);
                                  }}>
                                    Cancel
                                  </Button>
                                  <Button 
                                    type="submit" 
                                    disabled={updateDomainMutation.isPending}
                                  >
                                    {updateDomainMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                    Update Domain
                                  </Button>
                                </DialogFooter>
                              </form>
                            </DialogContent>
                          </Dialog>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                title="Delete domain"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete the domain "{domain.name}" and all its monitoring history.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-red-500 hover:bg-red-600"
                                  onClick={() => deleteDomainMutation.mutate(domain.id)}
                                  disabled={deleteDomainMutation.isPending}
                                >
                                  {deleteDomainMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              toast({
                                title: "View History",
                                description: "Domain history feature will be available in the next release.",
                              });
                            }}
                            title="View history"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500 dark:text-gray-400">
                      {searchTerm ? (
                        <>No domains found matching "{searchTerm}"</>
                      ) : (
                        <>No domains found. Click "Add Domain" to add your first domain.</>
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DomainList;
