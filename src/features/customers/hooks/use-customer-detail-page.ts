import { useRef, useState } from "react";

import type { CustomerSale } from "@/features/customers/types/customer-history";

import { useCustomerHistoryQuery } from "./use-customer-history-query";

/**
 * Estado de la página de historial: consulta, diálogo de edición y detalle de
 * la venta. Los disparadores se guardan para devolverles el foco al cerrar.
 */
export function useCustomerDetailPage(id: string | undefined) {
  const historyQuery = useCustomerHistoryQuery(id);

  const [isEditOpen, setEditOpen] = useState(false);
  const editTriggerRef = useRef<HTMLElement | null>(null);

  const [selectedSale, setSelectedSale] = useState<CustomerSale | null>(null);
  const [isSaleDetailOpen, setSaleDetailOpen] = useState(false);
  const saleTriggerRef = useRef<HTMLElement | null>(null);

  const openEditDialog = (trigger: HTMLElement) => {
    editTriggerRef.current = trigger;
    setEditOpen(true);
  };

  const openSaleDetail = (sale: CustomerSale, trigger: HTMLElement) => {
    saleTriggerRef.current = trigger;
    setSelectedSale(sale);
    setSaleDetailOpen(true);
  };

  // Se conserva la venta elegida durante la animación de cierre.
  const closeSaleDetail = () => setSaleDetailOpen(false);

  return {
    historyQuery,
    isEditOpen,
    setEditOpen,
    getEditTrigger: () => editTriggerRef.current,
    openEditDialog,
    selectedSale,
    isSaleDetailOpen,
    openSaleDetail,
    closeSaleDetail,
    getSaleTrigger: () => saleTriggerRef.current,
  };
}
