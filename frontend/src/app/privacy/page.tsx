'use client';

import NextLink from 'next/link';
import { Box, Container, Link, Typography } from '@mui/material';
import { useT } from '@/i18n';
import { richText } from '@/i18n/rich';
import { palette } from '@/lib/palette';

const NAME = 'Lukas Stieneke';
const EMAIL = 'mediavault31@gmail.com';

const SECTIONS = [
  'controller', 'account', 'friends', 'steam', 'hosting', 'images', 'browser', 'duration', 'rights',
] as const;

// Privacy policy. Outside the (main) group, so it can be read without logging in.
export default function PrivacyPage() {
  const t = useT();
  const values = { name: NAME, email: <Link href={`mailto:${EMAIL}`}>{EMAIL}</Link> };
  return (
    <Container component="main" maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Link component={NextLink} href="/" underline="hover" sx={{ display: 'inline-block', py: 1 }}>
        {t('privacy.back')}
      </Link>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700, mt: 1, overflowWrap: 'anywhere' }}>
        {t('privacy.title')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('privacy.date')}
      </Typography>
      {SECTIONS.map((id) => (
        <Box key={id} component="section" sx={{ mt: 3.5 }}>
          <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700, color: palette.primary, mb: 0.5 }}>
            {t(`privacy.${id}`)}
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
            {richText(t(`privacy.${id}.text`), values)}
          </Typography>
        </Box>
      ))}
    </Container>
  );
}
