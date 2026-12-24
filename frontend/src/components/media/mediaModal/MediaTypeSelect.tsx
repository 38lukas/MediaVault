'use client';

import { MenuItem } from '@mui/material';
import { Select } from '@/components/common/Select';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setMediaType } from '@/redux/slices/mediaModalSlice';
import { MEDIA_TYPES } from '@/types/media';

// Media type as small text with an arrow, above the dialog title.
export function MediaTypeSelect() {
  const dispatch = useAppDispatch();
  const t = useT();
  const mediaType = useAppSelector((state) => state.mediaModal.form.mediaType);
  return (
    <Select
      variant="standard"
      disableUnderline
      value={mediaType}
      onChange={(e) => dispatch(setMediaType(e.target.value))}
      inputProps={{ 'aria-label': t('modal.mediaType') }}
      sx={{
        color: 'text.secondary',
        // Full touch height on phones without pushing the title down.
        display: 'flex',
        width: 'fit-content',
        mt: { xs: -1, sm: 0 },
        mb: { xs: -0.75, sm: 0 },
        '&&& .MuiSelect-select': { fontSize: '0.8125rem', py: { xs: 1, sm: 0.25 }, pl: 0, pr: 2.75, minHeight: 0, borderRadius: 1 },
        '&& .MuiSelect-select:focus': { backgroundColor: 'transparent' },
        '& .MuiSelect-select:focus-visible': { outline: '2px solid', outlineOffset: 2 },
        '& .MuiSelect-icon': { fontSize: 18, right: 0, top: 'calc(50% - 9px)', color: 'inherit' },
        '&:hover': { color: 'primary.main' },
      }}
    >
      {MEDIA_TYPES.map((type) => (
        <MenuItem key={type} value={type}>
          {mediaTypeLabel(t, type)}
        </MenuItem>
      ))}
    </Select>
  );
}
