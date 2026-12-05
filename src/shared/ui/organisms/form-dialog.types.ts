import type { LucideIcon } from "lucide-react";
import type { FormEventHandler, ReactNode } from "react";

import type { DialogFocusProps } from "@/shared/hooks/use-dialog-restore-focus";

export type FormDialogProps = DialogFocusProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  /** `id` of the `<form>`; the footer submit button binds with `form={formId}`. */
  formId: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Form fields. */
  children: ReactNode;

  /** Submission in progress: blocks Cancel, the X, Esc and outside clicks. */
  pending: boolean;
  /**
   * Unsaved changes (RHF `formState.isDirty`). When `true`, closing asks for
   * confirmation before discarding.
   */
  isDirty?: boolean;

  submitLabel: ReactNode;
  pendingLabel?: ReactNode;
  submitIcon?: LucideIcon;
  /** "Missing data" (e.g. `!entity`). Not for the submission in progress. */
  submitDisabled?: boolean;
  cancelLabel?: string;

  /** Title of the server error alert. */
  errorTitle: string;
  /**
   * Server error message. Pass `mutation.errorMessage` from
   * `useToastMutation({ errorDisplay: "inline" })`: it is already `null` when
   * there is no error or the session expired, and avoids showing it twice.
   */
  errorMessage?: string | null;

  /**
   * Called every time the dialog goes from open to closed (by the user or
   * because the page closes it after saving). Place for `form.reset()` and
   * `mutation.reset()`.
   */
  onClosed?: () => void;
};
