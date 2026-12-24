'use client';

import { type ElementType, type ReactElement, type ReactNode } from 'react';
import {
  Box,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CloseIcon,
  CloudDownloadOutlinedIcon,
  ErrorOutlineIcon,
  ImageOutlinedIcon,
  InfoOutlinedIcon,
  WarningAmberIcon,
} from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useCloseOnBack } from '@/lib/useCloseOnBack';
import { useIsMobile } from '@/lib/useIsMobile';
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
  item: Pick<LibraryScanItem, 'title' | 'media_type' | 'season_name' | 'poster_path'>;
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

// Dialog for a longer job over many entries: full screen on phones, title with a close button, actions below.
export function TaskDialog({
  open,
  onClose,
  closeDisabled,
  icon: Icon,
  title,
  actions,
  children,
}: {
  open: boolean;
  onClose: () => void;
  closeDisabled: boolean;
  icon: ElementType;
  title: string;
  actions: ReactNode;
  children: ReactNode;
}) {
  const t = useT();
  const fullScreen = useIsMobile();
  useCloseOnBack(open, onClose);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      fullScreen={fullScreen}
      slotProps={{
        paper: {
          sx: {
            backgroundImage: 'none',
            backgroundColor: palette.surface,
            border: fullScreen ? 'none' : `1px solid ${palette.border}`,
            borderRadius: fullScreen ? 0 : 3,
          },
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pr: 1.5 }}>
        <Icon sx={{ color: palette.primary }} />
        <Box component="span" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
          {title}
        </Box>
        <IconButton
          aria-label={t('settings.check.close')}
          onClick={onClose}
          disabled={closeDisabled}
          sx={{ width: 40, height: 40 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ borderColor: palette.border, minHeight: { xs: 0, sm: 320 }, px: { xs: 1.5, sm: 3 } }}>
        {children}
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5, gap: 1, flexWrap: 'wrap', '& > :not(style)': { ml: 0 } }}>
        {actions}
      </DialogActions>
    </Dialog>
  );
}

export function FetchProgress({ done, total }: { done: number; total: number }) {
  const t = useT();
  return (
    <Stack spacing={2} sx={{ py: 6, px: { xs: 0, sm: 4 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <CloudDownloadOutlinedIcon sx={{ color: palette.primary }} />
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {t('settings.check.fetching', { done, total })}
        </Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={total ? (done / total) * 100 : 0}
        sx={{ height: 8, borderRadius: 4 }}
      />
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('settings.check.fetchingHint')}
      </Typography>
    </Stack>
  );
}
