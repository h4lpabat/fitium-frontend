export type Category = {
  id: string;
  name: string;
  status: boolean;
};

/** Acciones de fila; reciben el botón pulsado para devolverle el foco. */
export type CategoryTableMeta = {
  onEdit: (category: Category, trigger: HTMLElement) => void;
  onToggleStatus: (category: Category, trigger: HTMLElement) => void;
};
