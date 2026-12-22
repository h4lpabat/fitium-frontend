import { TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/shared/ui/atoms/button";
import { Card, CardContent, CardFooter } from "@/shared/ui/atoms/card";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/ui/organisms/alert";

/** Shown instead of the form when the reset link cannot be used. */
function InvalidResetLinkNotice() {
  return (
    <Card>
      <CardContent>
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>El enlace no es válido o ya venció</AlertTitle>
          <AlertDescription>
            Cada enlace sirve una sola vez y dura 30 minutos.
          </AlertDescription>
        </Alert>
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-3">
        <Button asChild size="lg">
          <Link to="/olvide-contrasena">Pedir un enlace nuevo</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export { InvalidResetLinkNotice };
