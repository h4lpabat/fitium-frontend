import type { ListColumnMeta } from "./list-features";

type LabelledColumn = {
  header?: unknown;
  meta?: ListColumnMeta;
};

/** Name of a column outside the header row: its `cardLabel` or its text header. */
function getColumnCardLabel({
  header,
  meta,
}: LabelledColumn): string | undefined {
  return meta?.cardLabel ?? (typeof header === "string" ? header : undefined);
}

export { getColumnCardLabel };
