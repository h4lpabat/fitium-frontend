import { CheckCircle2, LogIn } from "lucide-react";

import { Button } from "@/shared/ui/atoms/button";
import { CardContent, CardFooter } from "@/shared/ui/atoms/card";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/ui/organisms/alert";

type PasswordChangedNoticeProps = {
  isLoggingOut: boolean;
  onGoToLoginClick: () => void;
};

/** Success message shown after the password changed, with the way back to login. */
function PasswordChangedNotice({
  isLoggingOut,
  onGoToLoginClick,
}: PasswordChangedNoticeProps) {
  return (
    <>
      <CardContent>
        <Alert variant="success" role="alert">
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>Contraseña actualizada</AlertTitle>
          <AlertDescription>
            Tu contraseña se actualizó correctamente. Inicia sesión con tu
            nueva contraseña.
          </AlertDescription>
        </Alert>
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-3">
        <Button
          type="button"
          size="lg"
          aria-disabled={isLoggingOut ? true : undefined}
          onClick={onGoToLoginClick}
        >
          <LogIn aria-hidden="true" data-icon="inline-start" />
          Ir a iniciar sesión
        </Button>
      </CardFooter>
    </>
  );
}

export { PasswordChangedNotice };
