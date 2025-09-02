import { Link, useLocation } from "wouter";
import { useSidebar } from "@/context/SidebarContext";
import { useAuth } from "@/hooks/use-auth";
import {
  ShieldAlert,
  Globe,
  Search,
  LineChart,
  History,
  Bell,
  MessageCircle,
  Settings,
  X,
  User,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: <ShieldAlert className="h-5 w-5" />,
  },
  {
    href: "/domains",
    label: "Domain List",
    icon: <Globe className="h-5 w-5" />,
  },
  {
    href: "/checker",
    label: "Manual Checker",
    icon: <Search className="h-5 w-5" />,
  },
  {
    href: "/monitoring",
    label: "Auto Monitoring",
    icon: <LineChart className="h-5 w-5" />,
  },
  { href: "/history", label: "History", icon: <History className="h-5 w-5" /> },
  {
    href: "/notifications",
    label: "Notifications",
    icon: <Bell className="h-5 w-5" />,
  },
  {
    href: "/telegram",
    label: "Telegram Bot",
    icon: <MessageCircle className="h-5 w-5" />,
  },
  {
    href: "/settings",
    label: "Settings",
    icon: <Settings className="h-5 w-5" />,
  },
];

const Sidebar = () => {
  const [location] = useLocation();
  const { sidebarExpanded, collapseSidebar } = useSidebar();
  const { user } = useAuth();

  return (
    <div
      id="sidebar"
      className={cn(
        "fixed lg:static inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-sm overflow-y-auto scrollbar-hide lg:translate-x-0",
        !sidebarExpanded && "-translate-x-full",
      )}
    >
      {/* Sidebar header */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <div className="flex-shrink-0">
            <img 
              src="/logo.png" 
              alt="Nawala Checker Logo" 
              className="h-8 w-8 rounded-md"
            />
          </div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Enigma Checker
          </h1>
        </div>
        <button
          onClick={collapseSidebar}
          className="lg:hidden text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* User info */}
      <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-3">
          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
            {user?.role === "admin" ? (
              <Shield className="h-5 w-5 text-blue-500" />
            ) : (
              <User className="h-5 w-5 text-gray-500 dark:text-gray-400" />
            )}
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              {user?.username || "User"}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
              {user?.role || "User"}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="mt-4 px-2 space-y-1">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <a
              className={cn(
                "flex items-center px-3 py-2.5 text-sm font-medium rounded-md group",
                location === item.href
                  ? "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400"
                  : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700",
              )}
            >
              <span
                className={cn(
                  "mr-3",
                  location === item.href
                    ? "text-blue-500 dark:text-blue-400"
                    : "text-gray-500 dark:text-gray-400",
                )}
              >
                {item.icon}
              </span>
              {item.label}
            </a>
          </Link>
        ))}
      </nav>

      {/* Version */}
      <div className="mt-auto px-4 py-4 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Nawala Checker v1.2.0
        </p>
      </div>
    </div>
  );
};

export default Sidebar;
