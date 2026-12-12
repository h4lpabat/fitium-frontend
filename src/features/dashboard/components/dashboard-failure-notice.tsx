/**
 * The only live announcement of failures: one message for the whole page
 * instead of every card alerting at the same time.
 */
function DashboardFailureNotice({ failedSectionCount }: { failedSectionCount: number }) {
  if (failedSectionCount === 0) return null;

  return (
    <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
      {failedSectionCount === 1
        ? "No se pudo cargar 1 sección del dashboard."
        : `No se pudieron cargar ${failedSectionCount} secciones del dashboard.`}{" "}
      Usa «Reintentar» en la tarjeta afectada.
    </p>
  );
}

export { DashboardFailureNotice };
