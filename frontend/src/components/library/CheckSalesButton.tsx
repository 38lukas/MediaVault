'use client';

import { useEffect, useState } from 'react';
import { ButtonBase, CircularProgress } from '@mui/material';
import { useT } from '@/i18n';
import { LocalOfferOutlinedIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { useCheckSalesMutation, useGetNotificationSettingsQuery } from '@/redux/api';

const RESULT_MS = 5000;

// Quiet button beside the wishlist divider: checks the Steam prices now instead of once a day.
// What it finds lands in the notifications, so it is hidden while sales are turned off there.
export function CheckSalesButton() {
  const t = useT();
  const { data: settings } = useGetNotificationSettingsQuery();
  const [checkSales, { data, isLoading, isError, isSuccess }] = useCheckSalesMutation();
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    if (!showResult) return;
    const timer = window.setTimeout(() => setShowResult(false), RESULT_MS);
    return () => window.clearTimeout(timer);
  }, [showResult]);

  if (!settings?.sales) return null;

  const found = showResult && isSuccess && data.count > 0;
  let label = t('library.checkSales');
  if (isLoading) label = t('library.checkingSales');
  else if (showResult && isError) label = t('library.salesFailed');
  else if (found) label = t('library.salesFound', { count: data.count });
  else if (showResult) label = t('library.salesNone', { percent: settings.min_discount });

  return (
    <ButtonBase
      title={t('library.checkSalesHint')}
      aria-disabled={isLoading}
      onClick={async () => {
        if (isLoading) return;
        setShowResult(false);
        await checkSales();
        setShowResult(true);
      }}
      sx={{
        flexShrink: 0,
        gap: 0.75,
        minHeight: { xs: 40, sm: 32 },
        px: 1,
        borderRadius: 1.5,
        fontFamily: 'inherit',
        fontSize: '0.8125rem',
        fontWeight: 600,
        color: found ? palette.primary : 'text.secondary',
        transition: 'color 200ms',
        '@keyframes checkSalesIn': { from: { opacity: 0 } },
        animation: 'checkSalesIn 200ms ease-out',
        '&:hover': { color: found ? palette.primary : palette.textOnDark },
        '&.Mui-focusVisible': { outline: `2px solid ${palette.primary}`, outlineOffset: -2 },
      }}
    >
      {isLoading ? (
        <CircularProgress size={14} thickness={5} color="inherit" sx={{ m: '1px' }} />
      ) : (
        <LocalOfferOutlinedIcon sx={{ fontSize: 16 }} />
      )}
      {/* Fixed width: the line beside it stays still when the text changes. */}
      <span aria-live="polite" style={{ minWidth: '6.75rem', textAlign: 'left' }}>
        {label}
      </span>
    </ButtonBase>
  );
}
