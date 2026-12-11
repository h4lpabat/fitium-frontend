import { createRoot } from "react-dom/client";
import "./index.css";
import App from "@/app/App";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { onUncertainWrite } from "@/shared/api/http";
import { SessionSync } from "@/features/auth/components/session-sync";
import { registerAuthSessionBridge } from "@/features/auth/session-bridge";
import { registerSaleSessionGuard } from "@/features/sales";
import { Toaster } from "@/shared/ui/atoms/sonner";

registerAuthSessionBridge();
// The sale cart and its pending sale belong to the user who made them.
registerSaleSessionGuard();

const queryClient = new QueryClient();

// A timed-out write may have been saved: refetch every query so the screen
// shows the real state before the user retries.
onUncertainWrite(() => {
  void queryClient.invalidateQueries();
});

createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={queryClient}>
    <SessionSync />
    <App />
    <Toaster position="bottom-right" />
  </QueryClientProvider>,
);
