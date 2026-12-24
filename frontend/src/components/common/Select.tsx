'use client';

import { useState } from 'react';
import { Select as MuiSelect, type SelectProps } from '@mui/material';
import { useCloseOnBack } from '@/lib/useCloseOnBack';

// MUI's Select, whose open list closes with the browser's back button like every other overlay.
export function Select<Value = unknown>(props: SelectProps<Value>) {
  const [open, setOpen] = useState(false);
  useCloseOnBack(open, () => setOpen(false));
  return <MuiSelect {...props} open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)} />;
}
