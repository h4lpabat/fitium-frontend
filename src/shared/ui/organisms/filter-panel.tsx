import { ChevronDown, RotateCcw } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { Badge } from "@/shared/ui/atoms/badge";
import { Button } from "@/shared/ui/atoms/button";
import { cn } from "@/shared/utils/utils";

type FilterPanelProps = {
  titleId: string;
  description: string;
  /** What is applied right now, readable while the panel is closed. */
  summary: string;
  /** Applied filters that differ from the initial ones. */
  activeCount: number;
  /** Offers "Limpiar filtros" while there are active filters. */
  onClear?: () => void;
  /** Wraps the fields in a form; submitting closes the panel. */
  onSubmit?: () => void;
  /** Focus target when "Limpiar filtros" disappears. */
  headingRef?: RefObject<HTMLHeadingElement | null>;
  /** Layout of the fields. */
  contentClassName?: string;
  children: ReactNode;
};

function getToggleLabel(activeCount: number): string {
  if (activeCount === 0) return "Filtros";

  return `Filtros (${activeCount} ${activeCount === 1 ? "activo" : "activos"})`;
}

/**
 * Filters of a list. Below `lg` they start closed behind their title, with a
 * summary of what is applied; from `lg` they are always visible.
 */
function FilterPanel({
  titleId,
  description,
  summary,
  activeCount,
  onClear,
  onSubmit,
  headingRef,
  contentClassName,
  children,
}: FilterPanelProps) {
  const contentId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const contentProps = {
    id: contentId,
    className: cn("mt-5", contentClassName, !isOpen && "max-lg:hidden"),
  };

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit?.();
    setIsOpen(false);
    // The pressed button hides with the fields. From `lg` the toggle is not
    // displayed, so this does nothing and the focus stays where it was.
    toggleRef.current?.focus();
  }

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04]"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="relative flex items-center justify-between gap-3 max-lg:w-full">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <h2
                ref={headingRef}
                id={titleId}
                tabIndex={-1}
                className="rounded-md text-base font-medium tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Filtros
              </h2>
              {activeCount > 0 ? (
                <Badge
                  variant="secondary"
                  aria-hidden="true"
                  className="lg:hidden"
                >
                  {activeCount}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground max-lg:hidden">
              {description}
            </p>
            <p className="text-sm wrap-anywhere text-muted-foreground lg:hidden">
              {summary}
            </p>
          </div>

          {/* Its pressable area covers the title and the summary. The pressed
              `translate` of the buttons would shrink that area. */}
          <Button
            ref={toggleRef}
            type="button"
            variant="ghost"
            size="icon"
            className="after:absolute after:inset-0 active:translate-none lg:hidden"
            aria-label={getToggleLabel(activeCount)}
            aria-expanded={isOpen}
            aria-controls={contentId}
            onClick={() => setIsOpen((wasOpen) => !wasOpen)}
          >
            <ChevronDown
              aria-hidden="true"
              className={cn("transition-transform", isOpen && "rotate-180")}
            />
          </Button>
        </div>

        {onClear && activeCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClear}
            className="text-muted-foreground max-lg:-ml-3"
          >
            <RotateCcw aria-hidden="true" />
            Limpiar filtros
          </Button>
        ) : null}
      </div>

      {onSubmit ? (
        <form {...contentProps} onSubmit={handleFormSubmit}>
          {children}
        </form>
      ) : (
        <div {...contentProps}>{children}</div>
      )}
    </section>
  );
}

export { FilterPanel, type FilterPanelProps };
