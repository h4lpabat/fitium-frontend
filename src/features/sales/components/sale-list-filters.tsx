import { Search } from "lucide-react";
import type { RefObject } from "react";

import type { CashRegisterHistoryItem } from "@/features/cash-register";
import { Button } from "@/shared/ui/atoms/button";
import { Label } from "@/shared/ui/atoms/label";
import { DatePicker } from "@/shared/ui/organisms/date-picker";
import { FilterPanel } from "@/shared/ui/organisms/filter-panel";

import type { SaleListStatusFilter } from "../hooks/use-sales-list-filters";
import type { SaleListUserOption } from "../utils/sale-list";
import {
  CashRegisterFilterField,
  StatusFilterField,
  UserFilterField,
} from "./sale-list-filter-fields";

type SaleListFiltersProps = {
  date: Date;
  onDateChange: (date: Date | undefined) => void;
  cashRegisters: CashRegisterHistoryItem[];
  isLoadingCashRegisters: boolean;
  cashRegisterId: string;
  onCashRegisterChange: (cashRegisterId: string) => void;
  users: SaleListUserOption[];
  userId: string;
  onUserChange: (userId: string) => void;
  status: SaleListStatusFilter;
  onStatusChange: (status: SaleListStatusFilter) => void;
  /** The applied filters, in one line. */
  summary: string;
  activeCount: number;
  onApply: () => void;
  onReset: () => void;
  /** Focus target when «Limpiar filtros» disappears. */
  headingRef: RefObject<HTMLHeadingElement | null>;
};

/** Day, cash register, user and status of the daily sales list. */
function SaleListFilters({
  date,
  onDateChange,
  cashRegisters,
  isLoadingCashRegisters,
  cashRegisterId,
  onCashRegisterChange,
  users,
  userId,
  onUserChange,
  status,
  onStatusChange,
  summary,
  activeCount,
  onApply,
  onReset,
  headingRef,
}: SaleListFiltersProps) {
  return (
    <FilterPanel
      titleId="sales-filters-title"
      description="Acota las ventas de un día por caja, usuario o estado."
      summary={summary}
      activeCount={activeCount}
      onClear={onReset}
      onSubmit={onApply}
      headingRef={headingRef}
      contentClassName="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
    >
      <div className="space-y-2">
        <Label id="sales-date-label" htmlFor="sales-date">
          Fecha
        </Label>
        <DatePicker
          id="sales-date"
          aria-labelledby="sales-date-label"
          value={date}
          onChange={onDateChange}
          className="w-full"
        />
      </div>

      <CashRegisterFilterField
        cashRegisters={cashRegisters}
        isLoading={isLoadingCashRegisters}
        value={cashRegisterId}
        onValueChange={onCashRegisterChange}
      />
      <UserFilterField
        users={users}
        value={userId}
        onValueChange={onUserChange}
      />
      <StatusFilterField value={status} onValueChange={onStatusChange} />

      <div className="flex items-end">
        <Button type="submit" className="w-full">
          <Search aria-hidden="true" />
          Filtrar
        </Button>
      </div>
    </FilterPanel>
  );
}

export { SaleListFilters };
