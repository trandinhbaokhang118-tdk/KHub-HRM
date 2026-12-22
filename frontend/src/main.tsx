import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClockDisplay } from "./ClockDisplay";
import App from "./App";
import { initializeMobileApp } from "./pwa";
import "./fonts.css";
import "./styles.css";
import "./auth-experience.css";
import "./brand.css";
import "./store-overview.css";
import "./sidebar-layout.css";
import "./header-layout.css";
import "./dropdowns.css";
import "./table-typography.css";
import "./table-actions.css";
import "./sidebar-lists.css";
import "./list-pagination.css";
import "./owner-mobile-responsive.css";
import "./pages/employee-web.css";
initializeMobileApp(import.meta.env.PROD);
const client = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 15000, refetchOnWindowFocus: false },
  },
});
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      {window.location.pathname === "/clock-display" ? (
        <ClockDisplay />
      ) : (
        <App />
      )}
    </QueryClientProvider>
  </React.StrictMode>,
);

import "./workspace-theme.css";
import "./mobile-dark-theme.css";
