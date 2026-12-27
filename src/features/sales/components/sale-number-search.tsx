import { Search } from "lucide-react";

import { Input } from "@/shared/ui/atoms/input";
import { FormField } from "@/shared/ui/molecules/form-field";
import { SubmitButton } from "@/shared/ui/molecules/submit-button";

import { useSaleNumberSearch } from "../hooks/use-sale-number-search";

/** Opens a sale of any day by its number. */
function SaleNumberSearch() {
  const search = useSaleNumberSearch();

  return (
    <form
      noValidate
      aria-label="Buscar venta por número"
      onSubmit={search.handleSearchSubmit}
      className="flex flex-col gap-3 sm:max-w-md sm:flex-row sm:items-start"
    >
      <FormField
        id="sale-number-search"
        label="Número de venta"
        error={search.errorMessage}
        className="flex-1"
      >
        {(control) => (
          <Input
            {...control}
            value={search.numberText}
            onChange={(event) => search.handleNumberChange(event.target.value)}
            // Locked while searching: the answer always matches the text.
            readOnly={search.isSearching}
            autoComplete="off"
            placeholder="Ej. V-000045 o 45"
          />
        )}
      </FormField>
      {/* Aligned with the input, below the label. */}
      <SubmitButton
        variant="outline"
        pending={search.isSearching}
        label="Buscar venta"
        pendingLabel="Buscando…"
        icon={Search}
        className="sm:mt-6"
      />
    </form>
  );
}

export { SaleNumberSearch };
