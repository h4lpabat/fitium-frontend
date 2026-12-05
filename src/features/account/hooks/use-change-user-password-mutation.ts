// TODO(migration): import from features/auth when the auth slice is merged
import { changePassword } from "@/api/auth.api";
import type { ChangePasswordFormValues } from "@/features/account/types/change-password-form";
import { useToastMutation } from "@/shared/hooks/use-toast-mutation";
// TODO(migration): import from features/auth when the auth slice is merged
import { useAuthStore } from "@/store/auth.store";

type UseChangeUserPasswordMutationOptions = {
  onChanged: () => void;
  onFailed: () => void;
};

/** Changes the signed-in user's password; the error is shown inside the form. */
export function useChangeUserPasswordMutation({
  onChanged,
  onFailed,
}: UseChangeUserPasswordMutationOptions) {
  const user = useAuthStore((state) => state.user);

  return useToastMutation({
    mutationFn: ({ currentPassword, newPassword }: ChangePasswordFormValues) => {
      if (!user) {
        throw new Error(
          "No se identificó el usuario que intenta cambiar la contraseña.",
        );
      }

      return changePassword(user.id, currentPassword, newPassword);
    },
    errorDisplay: "inline",
    errorTitle: "No pudimos cambiar la contraseña",
    errorFallback: "Verifica tu contraseña actual e inténtalo de nuevo.",
    onSuccess: () => onChanged(),
    onError: () => onFailed(),
  });
}
