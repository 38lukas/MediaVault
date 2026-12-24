import type { ElementType, ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

interface EmptyStateProps {
  title: string;
  text?: ReactNode;
  icon?: ElementType;
  // Button that leads out of the empty state.
  action?: ReactNode;
  // For menus, dialogs and panels; the normal size fills a page.
  small?: boolean;
}

// Centred message where a list or page has nothing to show.
export function EmptyState({ title, text, icon: Icon, action, small = false }: EmptyStateProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: small ? 0.5 : 1,
        px: 2,
        py: small ? 3 : 8,
      }}
    >
      {Icon && <Icon aria-hidden sx={{ fontSize: small ? 28 : 44, color: 'text.secondary', mb: 0.5 }} />}
      <Typography variant={small ? 'body1' : 'h6'} component="p" sx={small ? { fontWeight: 600 } : undefined}>
        {title}
      </Typography>
      {text && (
        <Typography variant={small ? 'body2' : 'body1'} color="textSecondary" sx={{ maxWidth: '68ch' }}>
          {text}
        </Typography>
      )}
      {action && <Box sx={{ mt: small ? 1 : 2 }}>{action}</Box>}
    </Box>
  );
}
