export type StatusFilter = "all" | "active" | "inactive";

type RecordWithStatus = { status: boolean };

const STATUS_FILTER_LABELS = {
  masculine: { all: "Todos", active: "Activos", inactive: "Inactivos" },
  feminine: { all: "Todas", active: "Activas", inactive: "Inactivas" },
} as const;

export function filterByStatus<TRecord extends RecordWithStatus>(
  records: TRecord[],
  statusFilter: StatusFilter,
): TRecord[] {
  if (statusFilter === "all") return records;
  return records.filter(
    (record) => record.status === (statusFilter === "active"),
  );
}

/** The figures of a list, which are also its status filter. */
export function getStatusFilterOptions(
  records: readonly RecordWithStatus[],
  gender: keyof typeof STATUS_FILTER_LABELS,
) {
  const labels = STATUS_FILTER_LABELS[gender];
  const activeCount = records.filter((record) => record.status).length;

  return [
    { value: "all", label: labels.all, count: records.length },
    { value: "active", label: labels.active, count: activeCount },
    {
      value: "inactive",
      label: labels.inactive,
      count: records.length - activeCount,
    },
  ] as const;
}
