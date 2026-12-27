import type { ReactNode } from "react";

/** Below `lg` the control covers its row: tapping anywhere on it activates it. */
const nameControlClassName =
  "underline-offset-4 outline-none hover:underline focus-visible:underline max-lg:after:absolute max-lg:after:inset-0 max-lg:focus-visible:after:ring-2 max-lg:focus-visible:after:ring-ring max-lg:focus-visible:after:ring-inset lg:rounded-sm lg:focus-visible:ring-2 lg:focus-visible:ring-ring";

type DenseNameCellProps = {
  /** Link or button with the name that opens the record. */
  renderName: (className: string) => ReactNode;
  /**
   * The one fact shown under the name on phones; its column covers it on
   * `lg`. Without it the row is a single line.
   */
  secondary?: ReactNode;
  secondarySlot?: string;
};

/** Name cell of the lists with `rowLayout="rows"`: two lines at most on phones. */
function DenseNameCell({ renderName, secondary, secondarySlot }: DenseNameCellProps) {
  return (
    <>
      <p className="font-medium text-foreground max-lg:truncate">
        {renderName(nameControlClassName)}
      </p>
      {secondary ? (
        <p
          data-slot={secondarySlot}
          className="truncate text-xs text-muted-foreground lg:hidden"
        >
          {secondary}
        </p>
      ) : null}
    </>
  );
}

export { DenseNameCell, type DenseNameCellProps };
