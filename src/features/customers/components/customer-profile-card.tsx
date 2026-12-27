import { Mail, Pencil, Phone, Plus } from "lucide-react";
import { Link } from "react-router-dom";

import { Avatar, AvatarFallback, Button } from "@/shared/ui";
import { getNewSalePath } from "@/features/sales";
import type { Customer } from "@/features/customers/types/customer";
import {
  getCustomerDisplayName,
  getCustomerInitials,
} from "@/features/customers/utils/customer";

import { CustomerStatusBadge } from "./customer-values";

type CustomerProfileCardProps = {
  customer: Customer;
  /** Recibe el botón «Editar datos» para devolverle el foco al cerrar. */
  onEdit: (trigger: HTMLElement) => void;
};

/** Datos de contacto del cliente y sus acciones principales. */
function CustomerProfileCard({ customer, onEdit }: CustomerProfileCardProps) {
  const name = getCustomerDisplayName(customer);

  return (
    <section aria-labelledby="customer-profile-heading" className="space-y-3">
      <div>
        <h2
          id="customer-profile-heading"
          className="text-lg font-semibold tracking-tight"
        >
          Datos del cliente
        </h2>
        <p className="text-sm text-muted-foreground">
          Información de contacto y acciones del cliente.
        </p>
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar size="lg" className="size-12">
              <AvatarFallback className="text-base">
                {getCustomerInitials(customer)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-1">
              <p className="text-xl wrap-anywhere sm:truncate font-semibold tracking-tight">
                {name}
              </p>
              <CustomerStatusBadge status={customer.status} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={(event) => onEdit(event.currentTarget)}
            >
              <Pencil aria-hidden="true" />
              Editar datos
            </Button>
            {customer.status ? (
              <Button asChild>
                <Link to={getNewSalePath(customer.id)}>
                  <Plus aria-hidden="true" />
                  Nueva venta
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        {customer.status ? null : (
          <p className="mt-4 text-sm text-muted-foreground">
            Este cliente está inactivo. Para venderle, primero actívalo en la
            lista de clientes.
          </p>
        )}

        <dl className="mt-5 grid grid-cols-1 gap-4 rounded-2xl bg-muted/30 p-4 sm:grid-cols-2">
          <div className="space-y-1">
            <dt className="text-xs font-medium text-muted-foreground">
              Correo
            </dt>
            <dd className="flex items-center gap-2 text-sm">
              <Mail
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="min-w-0 wrap-anywhere">{customer.email || "—"}</span>
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="text-xs font-medium text-muted-foreground">
              Celular
            </dt>
            <dd className="flex items-center gap-2 text-sm">
              <Phone
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span>{customer.phone || "—"}</span>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export { CustomerProfileCard };
