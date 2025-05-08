import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { BrowserRouter } from "react-router-dom"; // Import BrowserRouter

createRoot(document.getElementById("root")!).render(
  <ThemeProvider defaultTheme="light" storageKey="nawala-theme">
    <BrowserRouter>
      {" "}
      {/* Bungkus dengan BrowserRouter */}
      <App />
    </BrowserRouter>
  </ThemeProvider>,
);
