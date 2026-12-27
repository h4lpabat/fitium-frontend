import {
  formatCashRegisterNumber,
  parseCashRegisterDate,
  type CashRegisterHistoryItem,
} from "@/features/cash-register";
import { Label } from "@/shared/ui/atoms/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/molecules/select";
import { formatDateTime } from "@/shared/utils/format";

import {
  ALL_CASH_REGISTERS,
  type SaleListStatusFilter,
} from "../hooks/use-sales-list-filters";
import type { SaleListUserOption } from "../utils/sale-list";

const STATUS_OPTIONS: Array<{ value: SaleListStatusFilter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "PAID", label: "Pagadas" },
  { value: "PENDING", label: "Pendientes" },
  { value: "CANCELLED", label: "Canceladas" },
];

function getCashRegisterStatusLabel(
  cashRegister: CashRegisterHistoryItem,
): string | null {
  if (cashRegister.status === "OPEN") return "Abierta";

  return cashRegister.status === "CLOSED" || cashRegister.closedAt
    ? "Cerrada"
    : null;
}

function getCashRegisterLabel(cashRegister: CashRegisterHistoryItem): string {
  const openedAt = parseCashRegisterDate(cashRegister.openedAt);

  return [
    formatCashRegisterNumber(cashRegister.registerNumber),
    openedAt ? formatDateTime(openedAt) : null,
    getCashRegisterStatusLabel(cashRegister),
  ]
    .filter(Boolean)
    .join(" · ");
}

type CashRegisterFilterFieldProps = {
  cashRegisters: CashRegisterHistoryItem[];
  isLoading: boolean;
  value: string;
  onValueChange: (cashRegisterId: string) => void;
};

function CashRegisterFilterField({
  cashRegisters,
  isLoading,
  value,
  onValueChange,
}: CashRegisterFilterFieldProps) {
  const isSelectedListed =
    value === ALL_CASH_REGISTERS ||
    cashRegisters.some((cashRegister) => cashRegister.id === value);

  return (
    <div className="space-y-2">
      <Label htmlFor="sales-cash-register-filter">Caja</Label>
      <Select value={value} onValueChange={onValueChange} disabled={isLoading}>
        <SelectTrigger
          id="sales-cash-register-filter"
          className="w-full"
          aria-label="Filtrar por caja"
        >
          <SelectValue placeholder="Todas las cajas" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_CASH_REGISTERS}>Todas las cajas</SelectItem>
          {cashRegisters.map((cashRegister) => (
            <SelectItem key={cashRegister.id} value={cashRegister.id}>
              {getCashRegisterLabel(cashRegister)}
            </SelectItem>
          ))}
          {!isLoading && cashRegisters.length === 0 ? (
            <SelectItem value="none-open" disabled>
              No hubo cajas abiertas este día
            </SelectItem>
          ) : null}
          {isSelectedListed ? null : (
            <SelectItem value={value}>Caja seleccionada</SelectItem>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}

type UserFilterFieldProps = {
  users: SaleListUserOption[];
  value: string;
  onValueChange: (userId: string) => void;
};

function UserFilterField({ users, value, onValueChange }: UserFilterFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="sales-user-filter">Usuario</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger
          id="sales-user-filter"
          className="w-full"
          aria-label="Filtrar por usuario"
        >
          <SelectValue placeholder="Todos" />
        </SelectTrigger>
        <SelectContent>
          {users.map((userOption) => (
            <SelectItem key={userOption.id} value={userOption.id}>
              {userOption.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

type StatusFilterFieldProps = {
  value: SaleListStatusFilter;
  onValueChange: (status: SaleListStatusFilter) => void;
};

function StatusFilterField({ value, onValueChange }: StatusFilterFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor="sales-status-filter">Estado</Label>
      <Select
        value={value}
        onValueChange={(status) =>
          onValueChange(status as SaleListStatusFilter)
        }
      >
        <SelectTrigger
          id="sales-status-filter"
          className="w-full"
          aria-label="Filtrar por estado"
        >
          <SelectValue placeholder="Todos" />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export { CashRegisterFilterField, StatusFilterField, UserFilterField };
