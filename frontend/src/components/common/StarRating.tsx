'use client';

import { Box, MenuItem, Rating } from '@mui/material';
import { Select } from '@/components/common/Select';
import { useT } from '@/i18n';
import { ratingWord } from '@/i18n/labels';
import { StarIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { CONTROL_RADIUS } from '@/lib/theme';
import { RARITIES, RARITY, rarityOf } from '@/lib/rarity';
import { useRatingDisplay, useRatingFormat } from '@/lib/useRatingFormat';
import type { RatingDisplay } from '@/types/media';
import { toStars } from '@/utils/rating';

interface StarRatingProps {
  // Stored rating, 1 to 10.
  value?: number | null;
  readOnly?: boolean;
  onChange?: (rating: number | null) => void;
  size?: 'small' | 'medium' | 'large';
  // Shows it this way instead of the user's own.
  display?: RatingDisplay;
}

// A rating the way the user wants it: five stars with halves, points from 1 to 10, or a rarity.
export function StarRating({ value, readOnly = false, onChange, size = 'medium', display: as }: StarRatingProps) {
  const own = useRatingDisplay();
  const display = as ?? own;
  if (display === 'rarity') {
    return readOnly ? (
      <RarityName value={value} small={size === 'small'} />
    ) : (
      <RaritySelect value={value} onChange={onChange} />
    );
  }
  if (display === 'points') {
    return readOnly ? (
      <Points value={value} small={size === 'small'} />
    ) : (
      <PointsSelect value={value} onChange={onChange} />
    );
  }

  return (
    <Rating
      value={toStars(value)}
      max={5}
      precision={0.5}
      readOnly={readOnly}
      size={size}
      onChange={(_event, stars) => {
        onChange?.(stars == null ? null : Math.round(stars * 2));
      }}
      sx={{
        color: palette.primary,
        // Larger touch targets for editable ratings on phones.
        ...(!readOnly && { '& .MuiRating-icon': { fontSize: { xs: '1.9rem', sm: '1em' } } }),
        '& .MuiRating-iconEmpty': {
          color: 'grey.600',
        },
      }}
    />
  );
}

function Points({ value, small = false }: { value?: number | null; small?: boolean }) {
  const { label } = useRatingFormat('points');
  const t = useT();
  return (
    <Box
      component="span"
      role="img"
      aria-label={value == null ? t('rating.unrated') : label(value)}
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        fontSize: small ? '0.8125rem' : '1rem',
        lineHeight: 1.4,
        fontWeight: 700,
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      }}
    >
      <StarIcon sx={{ fontSize: '1.25em', color: value == null ? 'grey.600' : palette.primary }} />
      <span>
        {value ?? '–'}
        <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>
          /10
        </Box>
      </span>
    </Box>
  );
}

const POINTS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

function PointsSelect({ value, onChange }: Pick<StarRatingProps, 'value' | 'onChange'>) {
  const t = useT();
  return (
    <Select
      value={value ?? ''}
      displayEmpty
      onChange={(event) => onChange?.(Number(event.target.value) || null)}
      renderValue={() => <Points value={value} />}
      SelectDisplayProps={{ 'aria-label': t('modal.rating') }}
      sx={{
        '&&&&': { minHeight: 0, height: { xs: 40, sm: 34 } },
        borderRadius: `${CONTROL_RADIUS}px`,
        '& .MuiSelect-select.MuiSelect-select': { display: 'flex', alignItems: 'center', pl: 1, pr: 3.75 },
        '& .MuiSelect-icon': { right: 6, fontSize: '1.25rem' },
      }}
    >
      <MenuItem value="" sx={{ color: 'text.secondary' }}>
        {t('rating.unrated')}
      </MenuItem>
      {POINTS.map((rating) => (
        <MenuItem key={rating} value={rating} sx={{ gap: 1.5 }}>
          <Box component="span" sx={{ width: '2ch', textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {rating}
          </Box>
          <Box component="span" sx={{ color: 'text.secondary' }}>
            {ratingWord(t, rating / 2)}
          </Box>
        </MenuItem>
      ))}
    </Select>
  );
}

// The rarity's gem and name in its color.
export function RarityName({ value, small = false }: { value?: number | null; small?: boolean }) {
  const t = useT();
  const rarity = value == null ? null : rarityOf(value);
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        fontSize: small ? '0.8125rem' : '1rem',
        lineHeight: 1.4,
        fontWeight: 700,
        whiteSpace: 'nowrap',
        color: rarity ? RARITY[rarity].ink : 'text.secondary',
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: '0.6em',
          height: '0.6em',
          m: '0.1em',
          flexShrink: 0,
          borderRadius: '2px',
          transform: 'rotate(45deg)',
          ...(rarity ? { background: RARITY[rarity].edge } : { border: '1px solid currentColor' }),
        }}
      />
      {rarity ? t(`rating.rarity.${rarity}`) : t('rating.unrated')}
    </Box>
  );
}

function RaritySelect({ value, onChange }: Pick<StarRatingProps, 'value' | 'onChange'>) {
  const t = useT();
  const rarity = value == null ? null : rarityOf(value);
  return (
    <Select
      // Choosing the rarity it already has is no change, so the exact rating stays.
      value={rarity ?? ''}
      displayEmpty
      onChange={(event) => {
        const chosen = RARITIES.find((id) => id === event.target.value);
        onChange?.(chosen ? RARITY[chosen].saves : null);
      }}
      renderValue={() => (rarity ? t(`rating.rarity.${rarity}`) : t('rating.rate'))}
      SelectDisplayProps={{ 'aria-label': t('modal.rating') }}
      MenuProps={{
        slotProps: {
          paper: { sx: { '& .MuiMenuItem-root': { minHeight: { xs: 40, sm: 32 }, px: 1, py: 0 } } },
          list: { sx: { py: 0.5 } },
        },
      }}
      sx={{
        flex: '1 1 auto',
        '&&&&': { minHeight: 0, height: { xs: 40, sm: 34 }, minWidth: 0 },
        borderRadius: `${CONTROL_RADIUS}px`,
        // The longest name just fits beside the heart.
        '&&&& .MuiSelect-select.MuiSelect-select': {
          pl: 1,
          pr: 2.5,
          textOverflow: 'clip',
          fontSize: { xs: '0.875rem', sm: '0.75rem' },
          fontWeight: 700,
          color: rarity ? RARITY[rarity].ink : 'text.secondary',
        },
        '&&&& .MuiSelect-icon': { right: 2, fontSize: '1.125rem' },
      }}
    >
      {[...[...RARITIES].reverse(), null].map((id) => (
        <MenuItem key={id} value={id ?? ''}>
          <RarityName value={id && RARITY[id].saves} small />
        </MenuItem>
      ))}
    </Select>
  );
}
