import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { onUncertainWrite } from "@/api/http";
import { SessionSync } from "@/components/session-sync";
import { Toaster } from "@/components/ui/sonner";

const queryClient = new QueryClient();

// Una escritura que expiró pudo haberse guardado: se recargan todas las
// consultas para que la pantalla muestre el estado real antes de reintentar.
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
