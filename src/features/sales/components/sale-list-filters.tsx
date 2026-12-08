import { RotateCcw, Search } from "lucide-react";
import type { FormEvent, RefObject } from "react";

import type { CashRegisterHistoryItem } from "@/features/cash-register/types/cash-register.type";
import { Button } from "@/shared/ui/atoms/button";
import { Label } from "@/shared/ui/atoms/label";
import { DatePicker } from "@/shared/ui/organisms/date-picker";

import type { SaleListStatusFilter } from "../hooks/use-sales-list-filters";
import type { SaleListUserOption } from "../utils/sale-list";
import {
  CashRegisterFilterField,
  StatusFilterField,
  UserFilterField,
} from "./sale-list-filter-fields";

const focusableHeadingClassName =
  "rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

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
  hasFilters: boolean;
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
  hasFilters,
  onApply,
  onReset,
  headingRef,
}: SaleListFiltersProps) {
  function handleFiltersFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply();
  }

  return (
    <section
      aria-labelledby="sales-filters-title"
      className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2
            ref={headingRef}
            id="sales-filters-title"
            tabIndex={-1}
            className={`text-base font-medium tracking-tight ${focusableHeadingClassName}`}
          >
            Filtros
          </h2>
          <p className="text-sm text-muted-foreground">
            Acota las ventas de un día por caja, usuario o estado.
          </p>
        </div>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-muted-foreground"
          >
            <RotateCcw aria-hidden="true" />
            Limpiar filtros
          </Button>
        ) : null}
      </div>

      <form
        onSubmit={handleFiltersFormSubmit}
        className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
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
      </form>
    </section>
  );
}

export { SaleListFilters };
