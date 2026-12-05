import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/atoms/card";
import { cn } from "@/shared/utils/utils";

type QuickLinkCardProps = {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
  className?: string;
};

function QuickLinkCard({
  to,
  title,
  description,
  icon: Icon,
  className,
}: QuickLinkCardProps) {
  return (
    <Link
      to={to}
      className={cn(
        "group/quick-link block rounded-2xl focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none",
        className,
      )}
    >
      <Card className="h-full transition-colors duration-200 group-hover/quick-link:bg-muted/30">
        <CardHeader>
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-foreground shadow-xs ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <ArrowUpRight
              className="size-4 text-muted-foreground transition-colors group-hover/quick-link:text-foreground"
              aria-hidden="true"
            />
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}

export { QuickLinkCard };
