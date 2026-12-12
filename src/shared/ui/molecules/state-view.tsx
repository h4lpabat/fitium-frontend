import * as React from "react";
import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  CircleAlert,
  Inbox,
  Info,
  TriangleAlert,
} from "lucide-react";

import { Spinner } from "@/shared/ui/atoms/spinner";
import { cn } from "@/shared/utils/utils";

type StateTone =
  | "neutral"
  | "loading"
  | "success"
  | "warning"
  | "destructive"
  | "info";

type StateViewProps = {
  title: string;
  description?: React.ReactNode;
  tone?: StateTone;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  compact?: boolean;
  /**
   * `false` renders a plain region labelled by its title instead of a live
   * `alert`/`status`: for pages with many independent widgets, where the page
   * announces failures once instead of every card at the same time.
   */
  announce?: boolean;
  className?: string;
};

const toneMedia: Record<StateTone, string> = {
  neutral: "bg-accent text-accent-foreground",
  loading: "bg-accent text-accent-foreground",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning-subtle-foreground",
  destructive: "bg-destructive/10 text-destructive",
  info: "bg-info/10 text-info",
};

const toneIcon: Record<Exclude<StateTone, "loading">, LucideIcon> = {
  neutral: Inbox,
  success: CheckCircle2,
  warning: TriangleAlert,
  destructive: CircleAlert,
  info: Info,
};

function StateView({
  title,
  description,
  tone = "neutral",
  icon,
  actions,
  secondaryAction,
  titleAs: Title = "h2",
  compact = false,
  announce = true,
  className,
}: StateViewProps) {
  const titleId = React.useId();
  const Icon = icon ?? (tone === "loading" ? Inbox : toneIcon[tone]);

  return (
    <section
      role={announce ? (tone === "destructive" ? "alert" : "status") : undefined}
      aria-live={announce && tone === "loading" ? "polite" : undefined}
      aria-labelledby={announce ? undefined : titleId}
      className={cn(
        "mx-auto flex w-full max-w-xl flex-col items-center justify-center rounded-2xl bg-card px-6 py-12 text-center shadow-sm ring-1 ring-black/[0.03] dark:ring-white/[0.04] sm:px-10",
        compact && "py-8",
        className,
      )}
    >
      <span
        className={cn(
          "mb-5 grid size-14 place-items-center rounded-2xl shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]",
          toneMedia[tone],
        )}
      >
        {tone === "loading" ? (
          <Spinner className="size-6 text-current" />
        ) : (
          <Icon className="size-6" aria-hidden="true" />
        )}
      </span>

      <Title id={titleId} className="max-w-md text-xl font-semibold tracking-tight text-balance">
        {title}
      </Title>

      {description ? (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}

      {actions || secondaryAction ? (
        <div className="mt-7 flex w-full flex-col items-center gap-3">
          {actions ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {actions}
            </div>
          ) : null}
          {secondaryAction ? (
            <div className="flex justify-center">{secondaryAction}</div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

type StatePresetProps = Omit<StateViewProps, "tone" | "icon">;

function LoadingState(props: StatePresetProps) {
  return <StateView tone="loading" {...props} />;
}

function EmptyState({ icon = Inbox, ...props }: Omit<StateViewProps, "tone">) {
  return <StateView tone="neutral" icon={icon} {...props} />;
}

function ErrorState({
  icon = CircleAlert,
  ...props
}: Omit<StateViewProps, "tone">) {
  return <StateView tone="destructive" icon={icon} {...props} />;
}

export {
  EmptyState,
  ErrorState,
  LoadingState,
  StateView,
  type StateTone,
  type StateViewProps,
};
