import { CreditCard } from "lucide-react";

import { ModulePlaceholder } from "@/pages/module-placeholder";

function Memberships() {
  return (
    <ModulePlaceholder
      title="Membresías"
      description="Administra altas, renovaciones y vencimientos de membresías."
      icon={CreditCard}
    />
  );
}

export { Memberships };
