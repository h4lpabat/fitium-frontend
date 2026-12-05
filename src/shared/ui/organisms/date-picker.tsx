import * as React from "react"
import type { Matcher } from "react-day-picker"
import { CalendarIcon } from "lucide-react"

import { Button } from "@/shared/ui/atoms/button"
import { Calendar } from "@/shared/ui/molecules/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/atoms/popover"
import { formatDate } from "@/shared/utils/format"
import { cn } from "@/shared/utils/utils"

/**
 * Si se pasa `aria-labelledby` (id de la etiqueta visible), el nombre
 * accesible del botón será «<etiqueta> <fecha o placeholder>», p. ej.
 * «Desde 12 de marzo de 2026» o «Desde Sin límite». Con solo `<Label htmlFor>`
 * el lector anunciaría únicamente la etiqueta, sin el valor elegido.
 */
type DatePickerProps = Omit<
  React.ComponentProps<typeof Button>,
  "value" | "onChange" | "children"
> & {
  value?: Date
  onChange?: (date: Date | undefined) => void
  placeholder?: string
  fromDate?: Date
  toDate?: Date
}

function DatePicker({
  value,
  onChange,
  placeholder = "Selecciona una fecha",
  fromDate,
  toDate,
  className,
  disabled,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const valueId = React.useId()

  const calendarDisabled: Matcher[] = []

  if (fromDate) calendarDisabled.push({ before: fromDate })
  if (toDate) calendarDisabled.push({ after: toDate })

  const disabledDays =
    calendarDisabled.length > 0 ? calendarDisabled : undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          data-empty={!value}
          className={cn(
            "w-full justify-start gap-2 text-left font-normal data-[empty=true]:text-muted-foreground dark:data-[empty=true]:text-foreground/80",
            className
          )}
          {...props}
          aria-labelledby={
            ariaLabelledBy ? `${ariaLabelledBy} ${valueId}` : undefined
          }
        >
          <CalendarIcon className="text-muted-foreground" aria-hidden="true" />
          <span id={valueId}>{value ? formatDate(value) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={value}
          defaultMonth={value}
          disabled={disabledDays}
          autoFocus
          onSelect={(date) => {
            onChange?.(date)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker, type DatePickerProps }
