export type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: boolean;
};

/** Acciones de fila; reciben el botón pulsado para devolverle el foco. */
export type CustomerTableMeta = {
  onEdit: (customer: Customer, trigger: HTMLElement) => void;
  onToggleStatus: (customer: Customer, trigger: HTMLElement) => void;
};
