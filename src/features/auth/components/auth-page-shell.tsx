import type { ReactNode } from "react";

import { BrandLogo } from "@/shared/ui/atoms/brand-logo";
import { ThemeToggle } from "@/shared/ui/molecules/theme-toggle";
import { cn } from "@/shared/utils/utils";

type AuthPageShellProps = {
  children: ReactNode;
  /** Second column on large screens; without it the content stays centred. */
  aside?: ReactNode;
};

/** Frame of the public screens: brand, theme switch and a narrow column. */
function AuthPageShell({ children, aside }: AuthPageShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
      {/* Pressing the header with a pointer keeps the focus in the form, so switching the theme
          does not trigger the blur validation of a field still being filled. */}
      <header
        className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6"
        onMouseDown={(event) => event.preventDefault()}
      >
        <BrandLogo />
        <ThemeToggle />
      </header>

      <main
        className={cn(
          "mx-auto grid w-full max-w-6xl flex-1 content-center gap-10 px-4 py-6 sm:px-6 sm:py-10",
          aside ? "lg:grid-cols-2 lg:gap-16" : null,
        )}
      >
        <div
          className={cn(
            "mx-auto w-full max-w-md space-y-6",
            aside ? "lg:mx-0 lg:py-10" : null,
          )}
        >
          {children}
        </div>

        {aside}
      </main>
    </div>
  );
}

export { AuthPageShell };
