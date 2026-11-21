import * as React from "react"
import type { Matcher } from "react-day-picker"
import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatDate } from "@/lib/format"
import { cn } from "@/lib/utils"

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
  ...props
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)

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
        >
          <CalendarIcon className="text-muted-foreground" />
          {value ? formatDate(value) : <span>{placeholder}</span>}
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
