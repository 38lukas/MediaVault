'use client';

import { Box, MenuItem, Rating } from '@mui/material';
import { Select } from '@/components/common/Select';
import { useT } from '@/i18n';
import { ratingWord } from '@/i18n/labels';
import { StarIcon } from '@/lib/icons';
import { palette } from '@/lib/palette';
import { CONTROL_RADIUS } from '@/lib/theme';
import { useRatingFormat, useRatingPoints } from '@/lib/useRatingFormat';
import { toStars } from '@/utils/rating';

interface StarRatingProps {
  // Stored rating, 1 to 10.
  value?: number | null;
  readOnly?: boolean;
  onChange?: (rating: number | null) => void;
  size?: 'small' | 'medium' | 'large';
}

// A rating the way the user wants it: five stars with halves, or points from 1 to 10.
export function StarRating({ value, readOnly = false, onChange, size = 'medium' }: StarRatingProps) {
  const points = useRatingPoints();
  if (points) {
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
  const { label } = useRatingFormat();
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
