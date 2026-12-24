'use client';

import { Button, Dialog, DialogActions, DialogContent, DialogContentText } from '@mui/material';
import { DialogHeader } from '@/components/common/DialogHeader';
import { useCloseOnBack } from '@/lib/useCloseOnBack';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  text: string;
  cancelLabel: string;
  confirmLabel: string;
  // The confirmed action is running: buttons off and the dialog stays.
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

// Small yes/no dialog before something is lost for good.
export function ConfirmDialog({
  open,
  title,
  text,
  cancelLabel,
  confirmLabel,
  pending = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const cancel = () => {
    if (!pending) onCancel();
  };
  useCloseOnBack(open, cancel);
  return (
    <Dialog open={open} onClose={cancel}>
      <DialogHeader title={title} />
      <DialogContent>
        <DialogContentText>{text}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={cancel} disabled={pending}>
          {cancelLabel}
        </Button>
        <Button variant="contained" color="error" onClick={onConfirm} disabled={pending}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
