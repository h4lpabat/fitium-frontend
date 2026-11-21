import { ReceiptText } from "lucide-react";

import { ModulePlaceholder } from "@/pages/module-placeholder";

function Sales() {
  return (
    <ModulePlaceholder
      title="Ventas"
      description="Registra y consulta las ventas del gimnasio."
      icon={ReceiptText}
    />
  );
}

export { Sales };
