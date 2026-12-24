'use client';

import { useId, useState } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { ServiceLogo } from '@/components/common/ServiceLogo';
import { Unfold } from '@/components/common/Unfold';
import { useT } from '@/i18n';
import { ExpandMoreIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { PILL_RADIUS } from '@/lib/theme';
import { useGetTitleStreamingQuery } from '@/redux/api';
import { libraryEndpoints } from '@/redux/api/libraryEndpoints';
import { useAppSelector } from '@/redux/hooks';
import type { StreamingInfo, StreamingService } from '@/types/streaming';
import { useOwnSettings } from '@/lib/useOwnSettings';
import { streamingKey } from '@/utils/streaming';
import { quietLineSx } from './quietLine';

const LOGOS_SHOWN = 4;

// Services that stream the movie or show right now: one quiet line with their logos, which unfolds
// to links to TMDB's page. The user's own services come first, the others only show unfolded. Titles that are nowhere to be found show nothing.
export function StreamingServices() {
  const key = useAppSelector((state) => streamingKey(state.mediaModal.form.mediaType, state.mediaModal.form.externalId));
  // The library has usually loaded it already; then the line is there from the first frame.
  const { known } = libraryEndpoints.endpoints.getLibraryStreaming.useQueryState(undefined, {
    selectFromResult: ({ data }) => ({ known: key ? data?.titles[key] : undefined }),
  });
  const { currentData } = useGetTitleStreamingQuery(key ?? '', { skip: !key || Boolean(known) });
  const info = known ?? currentData;
  // Slides in when it arrives late, so the fields around it do not jump.
  return (
    <Unfold open={Boolean(info && (info.services.length > 0 || info.rentable))}>
      {info && <ServicesLine info={info} />}
    </Unfold>
  );
}

function ServicesLine({ info: { services: all, link } }: { info: StreamingInfo }) {
  const t = useT();
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const { streaming_services: chosen } = useOwnSettings();
  // By name: the same service has another id when only its ad tier offers a title.
  const isOwn = (service: StreamingService) => !chosen?.length || chosen.includes(service.name);
  const own = all.filter(isOwn);
  const services = [...own, ...all.filter((service) => !isOwn(service))];
  if (services.length === 0) {
    return (
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {t('modal.streamingRentOnly')}
      </Typography>
    );
  }
  const shown = own.slice(0, LOGOS_SHOWN);
  const hiddenCount = services.length - shown.length;

  return (
    <Box>
      <ButtonBase
        // Not a <button>: the friend view disables those, and this one changes nothing.
        component="div"
        aria-expanded={expanded}
        aria-controls={expanded ? id : undefined}
        aria-label={`${t('modal.streaming')}: ${services.map((service) => service.name).join(', ')}`}
        onClick={() => setExpanded((current) => !current)}
        sx={quietLineSx}
      >
        <Typography component="span" variant="caption" sx={{ fontWeight: 600, mr: 0.25 }}>
          {t('modal.streaming')}
        </Typography>
        {shown.map((service) =>
          service.logo ? (
            <ServiceLogo key={service.id} service={service} size={18} />
          ) : (
            <Typography key={service.id} component="span" variant="caption">
              {service.name}
            </Typography>
          ),
        )}
        {hiddenCount > 0 && (
          <Typography component="span" variant="caption">
            {shown.length > 0 ? `+${hiddenCount}` : t('modal.streamingOthers')}
          </Typography>
        )}
        <ExpandMoreIcon
          sx={{
            fontSize: 18,
            transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform 150ms',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        />
      </ButtonBase>
      <Unfold open={expanded}>
        <Box id={id} sx={{ pt: 1 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {services.map((service) => (
              <Box
                key={service.id}
                {...(link && { component: 'a', href: link, target: '_blank', rel: 'noreferrer' })}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 1,
                  height: 34,
                  pl: service.logo ? 0.75 : 1.5,
                  pr: 1.5,
                  borderRadius: `${PILL_RADIUS}px`,
                  border: `1px solid ${palette.borderMuted}`,
                  backgroundColor: isOwn(service) ? palette.fieldBg : 'transparent',
                  color: isOwn(service) ? palette.textOnDark : 'text.secondary',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  transition: 'border-color 150ms',
                  '&:hover, &:focus-visible': { borderColor: palette.primary },
                }}
              >
                <ServiceLogo service={service} size={22} />
                {service.name}
              </Box>
            ))}
          </Box>
          {/* TMDB's terms ask for the source. */}
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 1 }}>
            {t('modal.streamingSource')}
          </Typography>
        </Box>
      </Unfold>
    </Box>
  );
}
