'use client';

import NextLink from 'next/link';
import { Box, Link, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { SettingGroup } from './parts';

// TMDB requires its unchanged logo and this exact sentence in an "About" or "Credits" section.
const TMDB_NOTICE = 'This product uses the TMDB API but is not endorsed or certified by TMDB.';

const SOURCES = [
  { id: 'tmdb', name: 'TMDB', href: 'https://www.themoviedb.org' },
  { id: 'justwatch', name: 'JustWatch', href: 'https://www.justwatch.com' },
  { id: 'igdb', name: 'IGDB', href: 'https://www.igdb.com' },
  { id: 'openlibrary', name: 'Open Library', href: 'https://openlibrary.org' },
  { id: 'steam', name: 'Steam', href: 'https://store.steampowered.com' },
] as const;

// Where the data comes from, with the notices the providers ask for.
export function AboutPage() {
  const t = useT();
  return (
    <>
      <SettingGroup title={t('settings.about.sources')}>
        {SOURCES.map(({ id, name, href }) => (
          <Box key={id} sx={{ py: 1.5 }}>
            <Link href={href} target="_blank" rel="noopener" color="inherit" underline="hover" sx={{ fontWeight: 600 }}>
              {name}
            </Link>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t(`settings.about.${id}`)}
            </Typography>
            {id === 'tmdb' && (
              <Box sx={{ mt: 1.25 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/tmdb.svg" alt="The Movie Database (TMDB)" width={138} height={10} style={{ display: 'block' }} />
                <Typography variant="caption" component="p" lang="en" sx={{ color: 'text.secondary', mt: 0.75 }}>
                  {TMDB_NOTICE}
                </Typography>
              </Box>
            )}
          </Box>
        ))}
      </SettingGroup>
      <Link component={NextLink} href="/privacy" variant="body2" color="text.secondary" underline="hover" sx={{ display: 'inline-block', mt: 1.5, py: 1 }}>
        {t('privacy.title')}
      </Link>
    </>
  );
}
