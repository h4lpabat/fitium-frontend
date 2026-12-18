import { cn } from "@/shared/utils/utils";

type BarbellIllustrationProps = {
  className?: string;
};

/** Side view of one loaded end of a barbell, drawn with the theme tokens. */
function BarbellIllustration({ className }: BarbellIllustrationProps) {
  return (
    <svg
      data-slot="barbell-illustration"
      viewBox="0 0 400 160"
      aria-hidden="true"
      className={cn("h-auto w-full", className)}
    >
      <rect x="0" y="75" width="230" height="10" className="fill-input" />
      <rect x="220" y="66" width="12" height="28" rx="4" className="fill-muted-foreground" />
      <rect x="232" y="71" width="148" height="18" rx="5" className="fill-input" />
      <rect x="236" y="0" width="26" height="160" rx="8" className="fill-secondary" />
      <rect x="266" y="14" width="22" height="132" rx="8" className="fill-accent-foreground" />
      <rect x="292" y="34" width="16" height="92" rx="6" className="fill-muted-foreground" />
      <rect x="312" y="62" width="10" height="36" rx="4" className="fill-highlight" />
    </svg>
  );
}

export { BarbellIllustration };
