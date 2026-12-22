import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";

type AuthTextLinkProps = {
  to: string;
  children: ReactNode;
};

/**
 * Secondary navigation of the public screens. Pressing it keeps the focus where
 * it is: a blur validation would move the link before the click lands.
 */
function AuthTextLink({ to, children }: AuthTextLinkProps) {
  return (
    <Button asChild variant="link" className="h-11">
      <Link to={to} onMouseDown={(event) => event.preventDefault()}>
        {children}
      </Link>
    </Button>
  );
}

export { AuthTextLink };
