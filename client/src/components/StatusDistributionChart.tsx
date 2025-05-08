import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const StatusDistributionChart = () => {
  const {
    data: domains,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/domains"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Domain Status Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <Skeleton className="h-48 w-48 rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !domains) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Domain Status Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center text-red-500 dark:text-red-400">
            Error loading chart data
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate status distribution
  const statusCounts = domains.reduce(
    (acc: Record<string, number>, domain: any) => {
      acc[domain.status] = (acc[domain.status] || 0) + 1;
      return acc;
    },
    {},
  );

  // Prepare chart data
  const chartData = Object.entries(statusCounts).map(([status, count]) => ({
    name: status.charAt(0).toUpperCase() + status.slice(1),
    value: count,
  }));

  // Chart colors
  const COLORS = {
    accessible: "var(--chart-3)",
    blocked: "var(--chart-2)",
    unknown: "var(--chart-4)",
    error: "var(--chart-5)",
  };

  // Calculate percentages
  const totalDomains = domains.length;
  const accessiblePercent = (
    ((statusCounts.accessible || 0) / totalDomains) *
    100
  ).toFixed(0);
  const blockedPercent = (
    ((statusCounts.blocked || 0) / totalDomains) *
    100
  ).toFixed(0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Domain Status Distribution
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64 flex items-center justify-center">
          {domains.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        COLORS[
                          entry.name.toLowerCase() as keyof typeof COLORS
                        ] || "#ccc"
                      }
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} domains`, "Count"]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center">
              <p className="text-gray-500 dark:text-gray-400">
                No domains to display
              </p>
              {/* Ganti href dengan to */}
              <Link
                to="/domains"
                className="mt-2 text-blue-600 dark:text-blue-400 hover:underline"
              >
                Add domains
              </Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatusDistributionChart;
