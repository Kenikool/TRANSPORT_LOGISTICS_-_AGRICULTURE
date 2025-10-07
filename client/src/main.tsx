import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter as Router } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";
import { Toaster } from "react-hot-toast";

// import ErrorBoundary from "./shared/components/ErrorBoundary"; // TODO: Create ErrorBoundary component
import QueryProvider from "./providers/QueryProvider";
import { ThemeProvider } from "./providers/ThemeProvider";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* TODO: Add ErrorBoundary component */}
    <ThemeProvider defaultTheme="dark" storageKey="">
      <QueryProvider>
        <Router>
          <App />
          <Toaster />
        </Router>
      </QueryProvider>
    </ThemeProvider>
  </StrictMode>
);
