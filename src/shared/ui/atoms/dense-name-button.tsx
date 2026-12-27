import { cn } from "@/shared/utils/utils";

type DenseNameButtonProps = {
  name: string;
  /** Receives the button to return focus to it when the dialog closes. */
  onOpen: (trigger: HTMLElement) => void;
  /** The one `DenseNameCell` gives to its name control. */
  className: string;
};

/** Name of a dense row that opens a dialog (a link is used for pages). */
function DenseNameButton({ name, onOpen, className }: DenseNameButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer text-left max-lg:block max-lg:max-w-full max-lg:truncate",
        className,
      )}
      onClick={(event) => onOpen(event.currentTarget)}
    >
      {name}
    </button>
  );
}

export { DenseNameButton, type DenseNameButtonProps };
