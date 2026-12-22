import { TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";

import { AuthTextLink } from "@/features/auth/components/auth-text-link";
import {
  FOCUS_TARGET_CLASS_NAME,
  focusOnAttach,
} from "@/features/auth/utils/focus-on-attach";
import { Button } from "@/shared/ui/atoms/button";
import { Card, CardContent, CardFooter } from "@/shared/ui/atoms/card";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/ui/organisms/alert";

type InvalidResetLinkNoticeProps = {
  /** Set when it replaces a form the user was filling. */
  shouldTakeFocus?: boolean;
};

/** Shown instead of the form when the reset link cannot be used. */
function InvalidResetLinkNotice({
  shouldTakeFocus = false,
}: InvalidResetLinkNoticeProps) {
  return (
    <Card>
      <CardContent>
        <Alert
          variant="destructive"
          ref={shouldTakeFocus ? focusOnAttach : undefined}
          tabIndex={-1}
          className={FOCUS_TARGET_CLASS_NAME}
        >
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>El enlace no es válido o ya venció</AlertTitle>
          <AlertDescription>
            Cada enlace sirve una sola vez y dura 30 minutos. Si ya
            cambiaste la contraseña con este enlace, inicia sesión con la nueva.
          </AlertDescription>
        </Alert>
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-3">
        <Button asChild size="lg">
          <Link to="/olvide-contrasena">Pedir un enlace nuevo</Link>
        </Button>
        <AuthTextLink to="/login">Volver a iniciar sesión</AuthTextLink>
      </CardFooter>
    </Card>
  );
}

export { InvalidResetLinkNotice };
