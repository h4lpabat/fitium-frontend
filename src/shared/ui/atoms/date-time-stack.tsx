import { formatDate, formatTime } from "@/shared/utils/format";
import { cn } from "@/shared/utils/utils";

type DateTimeStackProps = {
  date: Date;
  /** Valor del atributo datetime; por defecto, date.toISOString(). */
  dateTime?: string;
  className?: string;
};

function DateTimeStack({ date, dateTime, className }: DateTimeStackProps) {
  // Una fecha inválida no debe lanzar (toISOString/format) ni tumbar la tabla.
  if (Number.isNaN(date.getTime())) {
    return <span className={cn("block", className)}>—</span>;
  }

  return (
    <time
      dateTime={dateTime ?? date.toISOString()}
      className={cn("block space-y-0.5", className)}
    >
      <span className="block font-medium">{formatDate(date)}</span>
      <span className="block text-xs text-muted-foreground">
        {formatTime(date)}
      </span>
    </time>
  );
}

export { DateTimeStack };
export type { DateTimeStackProps };
