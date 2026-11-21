import { Users } from "lucide-react";

import { ModulePlaceholder } from "@/pages/module-placeholder";

function Clients() {
  return (
    <ModulePlaceholder
      title="Clientes"
      description="Consulta la base de clientes y sus datos de contacto."
      icon={Users}
    />
  );
}

export { Clients };
