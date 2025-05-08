import React, { createContext, useContext, useState, useEffect } from "react";

interface SidebarContextType {
  sidebarExpanded: boolean;
  expandSidebar: () => void;
  collapseSidebar: () => void;
  toggleSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType>({
  sidebarExpanded: true,
  expandSidebar: () => {},
  collapseSidebar: () => {},
  toggleSidebar: () => {},
});

export const useSidebar = () => useContext(SidebarContext);

interface SidebarProviderProps {
  children: React.ReactNode;
}

export const SidebarProvider: React.FC<SidebarProviderProps> = ({ children }) => {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);

  // On mobile devices, automatically collapse the sidebar
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setSidebarExpanded(false);
      } else {
        setSidebarExpanded(true);
      }
    };

    // Set initial state
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const expandSidebar = () => setSidebarExpanded(true);
  const collapseSidebar = () => setSidebarExpanded(false);
  const toggleSidebar = () => setSidebarExpanded(!sidebarExpanded);

  return (
    <SidebarContext.Provider
      value={{
        sidebarExpanded,
        expandSidebar,
        collapseSidebar,
        toggleSidebar,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
};
