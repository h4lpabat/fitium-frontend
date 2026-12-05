import { Layers } from "lucide-react";

import { ModulePlaceholder } from "@/features/placeholders";

function Plans() {
  return (
    <ModulePlaceholder
      title="Planes"
      description="Define los planes y beneficios disponibles para los clientes."
      icon={Layers}
    />
  );
}

export { Plans };
