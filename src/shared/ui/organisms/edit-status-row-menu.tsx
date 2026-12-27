import { Ban, CheckCircle2, Ellipsis, Pencil } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/shared/ui/atoms/button";
import { RowEditButton } from "@/shared/ui/molecules/row-edit-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/organisms/dropdown-menu";

type EditStatusRowMenuProps = {
  /** Name of the row, for "Editar X" and "Más acciones para X". */
  name: string;
  isActive: boolean;
  /** Both receive the button that gets the focus back when the dialog closes. */
  onEdit: (trigger: HTMLElement) => void;
  onToggleStatus: (trigger: HTMLElement) => void;
};

/** Actions of a dense row that can be edited and activated or deactivated. */
function EditStatusRowMenu({
  name,
  isActive,
  onEdit,
  onToggleStatus,
}: EditStatusRowMenuProps) {
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // The menu option is gone when the dialog closes: the focus goes to «⋯».
  const runFromMenu = (action: (trigger: HTMLElement) => void) => () => {
    if (menuButtonRef.current) action(menuButtonRef.current);
  };

  return (
    <div className="relative z-10 flex justify-end gap-1">
      <RowEditButton label={`Editar ${name}`} onEdit={onEdit} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            aria-label={`Más acciones para ${name}`}
          >
            <Ellipsis aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={runFromMenu(onEdit)}>
            <Pencil aria-hidden="true" />
            Editar
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant={isActive ? "destructive" : "default"}
            onSelect={runFromMenu(onToggleStatus)}
          >
            {isActive ? <Ban aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
            {isActive ? "Desactivar" : "Activar"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export { EditStatusRowMenu, type EditStatusRowMenuProps };
