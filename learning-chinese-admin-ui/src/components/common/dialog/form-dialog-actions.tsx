import { TextButton } from "../button/text-button";

type FormDialogActionsProps = {
  formId: string;
  submitLabel: string;
  saving: boolean;
  onCancel: () => void;
};

export function FormDialogActions({ formId, submitLabel, saving, onCancel }: FormDialogActionsProps) {
  return (
    <>
      <TextButton label="Hủy" disabled={saving} onClick={onCancel} />
      <TextButton label={submitLabel} variant="primary" buttonType="submit" formId={formId} loading={saving} />
    </>
  );
}
