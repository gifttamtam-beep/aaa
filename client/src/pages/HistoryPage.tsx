import DomainHistory from "@/components/DomainHistory";
import { Helmet } from "react-helmet";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Clock, CalendarDays } from "lucide-react";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

const HistoryPage = () => {
  const [startDate, setStartDate] = useState<Date | undefined>(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
  );
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [limit, setLimit] = useState<string>("50");

  return (
    <>
      <Helmet>
        <title>Check History - Nawala Checker</title>
        <meta name="description" content="View the history of domain checks against Indonesia's Internet Positif filtering system." />
      </Helmet>
      
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
              <div>
                <CardTitle>Check History</CardTitle>
                <CardDescription>
                  View the history of all domain checks
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="flex items-center space-x-2">
                  <CalendarDays className="h-4 w-4 text-gray-500" />
                  <DatePicker
                    date={startDate}
                    setDate={setStartDate}
                    placeholder="Start date"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <CalendarDays className="h-4 w-4 text-gray-500" />
                  <DatePicker
                    date={endDate}
                    setDate={setEndDate}
                    placeholder="End date"
                  />
                </div>
                <Select value={limit} onValueChange={setLimit}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="Limit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 entries</SelectItem>
                    <SelectItem value="25">25 entries</SelectItem>
                    <SelectItem value="50">50 entries</SelectItem>
                    <SelectItem value="100">100 entries</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all">
              <TabsList className="grid w-full grid-cols-2 max-w-md mb-4">
                <TabsTrigger value="all" className="flex items-center">
                  <Clock className="h-4 w-4 mr-2" />
                  Recent Checks
                </TabsTrigger>
                <TabsTrigger value="trends" className="flex items-center">
                  <LineChart className="h-4 w-4 mr-2" />
                  Trends & Analysis
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="all">
                <DomainHistory limit={parseInt(limit)} />
              </TabsContent>
              
              <TabsContent value="trends">
                <Card>
                  <CardHeader>
                    <CardTitle>Trends & Analysis</CardTitle>
                    <CardDescription>
                      Analyze domain status trends over time
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="py-8">
                    <div className="flex flex-col items-center justify-center text-center p-6">
                      <LineChart className="h-16 w-16 text-gray-300 dark:text-gray-700 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        Trends Analysis Coming Soon
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400 max-w-md">
                        We're working on advanced trend analysis features to help you better understand domain status patterns over time.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default HistoryPage;
