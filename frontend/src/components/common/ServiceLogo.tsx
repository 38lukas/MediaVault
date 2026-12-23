import { Box } from '@mui/material';
import type { StreamingService } from '@/types/streaming';

// Small rounded app logo; the service's name always stands beside it.
export function ServiceLogo({ service, size }: { service: StreamingService; size: number }) {
  if (!service.logo) return null;
  return (
    <Box
      component="img"
      src={service.logo}
      alt=""
      loading="lazy"
      sx={{ width: size, height: size, borderRadius: '5px', flexShrink: 0, display: 'block' }}
    />
  );
}
