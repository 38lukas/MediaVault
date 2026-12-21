'use client';

import { type ElementType, type ReactElement, type ReactNode } from 'react';
import { Box, Checkbox, Chip, Tooltip, Typography } from '@mui/material';
import { ErrorOutlineIcon, ImageOutlinedIcon, InfoOutlinedIcon, WarningAmberIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useT } from '@/i18n';
import { mediaTypeLabel } from '@/i18n/labels';
import { type LibraryScanItem, type RepairSeverity } from '@/redux/api';
import { formatMediaTitle } from '@/types/media';

export const SEVERITY_STYLE: Record<RepairSeverity, { color: string; icon: ElementType }> = {
  missing: { color: 'error.main', icon: ErrorOutlineIcon },
  incomplete: { color: 'warning.main', icon: WarningAmberIcon },
  minor: { color: 'info.main', icon: InfoOutlinedIcon },
};

export function Poster({ src }: { src?: string | null }) {
  return (
    <Box
      sx={{
        width: 34,
        height: 50,
        flexShrink: 0,
        borderRadius: 1,
        overflow: 'hidden',
        backgroundColor: palette.fieldBg,
        border: `1px solid ${palette.borderSubtle}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <ImageOutlinedIcon sx={{ fontSize: 18, color: palette.textDisabled }} />
      )}
    </Box>
  );
}

export interface EntryRowProps {
  item: LibraryScanItem;
  checked: boolean;
  disabled?: boolean;
  onToggle?: () => void;
  poster?: string | null;
  detail: ReactNode;
  chips?: ReactNode;
}

// One entry line: checkbox, poster, title, type and a detail line.
export function EntryRow({ item, checked, disabled, onToggle, poster, detail, chips }: EntryRowProps) {
  const t = useT();
  return (
    <Box
      component="label"
      sx={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        gap: 1.5,
        px: 1,
        py: 0.75,
        borderRadius: 1.5,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        '&:hover': disabled ? undefined : { backgroundColor: palette.fieldBg },
      }}
    >
      <Checkbox size="small" checked={checked} disabled={disabled} onChange={onToggle} sx={{ p: 0.5 }} />
      <Poster src={poster ?? item.poster_path} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
            {formatMediaTitle(item.title, item.season_name)}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
            {mediaTypeLabel(t, item.media_type)}
          </Typography>
        </Box>
        <Typography variant="caption" component="div" sx={{ color: 'text.secondary' }} noWrap>
          {detail}
        </Typography>
      </Box>
      {chips && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, flexShrink: 0, flexBasis: { xs: '100%', sm: 'auto' }, pl: { xs: 10, sm: 0 } }}>
          {chips}
        </Box>
      )}
    </Box>
  );
}

export function GroupHeader({
  label,
  count,
  color,
  checked,
  indeterminate,
  onToggle,
}: {
  label: string;
  count: number;
  color: string;
  checked?: boolean;
  indeterminate?: boolean;
  onToggle?: () => void;
}) {
  const t = useT();
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, pt: 1.5, pb: 0.5 }}>
      {onToggle && (
        <Checkbox
          size="small"
          checked={!!checked}
          indeterminate={indeterminate}
          onChange={onToggle}
          sx={{ p: 0.5 }}
          slotProps={{ input: { 'aria-label': t('settings.check.selectGroup', { group: label }) } }}
        />
      )}
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color }} />
      <Typography variant="overline" sx={{ lineHeight: 1.5, letterSpacing: 0.8, minWidth: 0, overflowWrap: 'anywhere' }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {count}
      </Typography>
    </Box>
  );
}

export function SmallChip({ label, color, icon, tooltip }: { label: string; color: string; icon?: ReactElement; tooltip?: string }) {
  const chip = (
    <Chip
      size="small"
      variant="outlined"
      icon={icon}
      label={label}
      sx={{ height: 22, fontSize: 11, color, borderColor: color, '& .MuiChip-icon': { color, fontSize: 14 } }}
    />
  );
  return tooltip ? <Tooltip title={tooltip}>{chip}</Tooltip> : chip;
}
