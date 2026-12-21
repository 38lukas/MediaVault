import { createTheme, responsiveFontSizes } from '@mui/material';
import { palette } from '@/lib/palette';

// Shared sizes so every control lines up: inputs, selects and buttons are all 40px tall.
export const CONTROL_HEIGHT = 40;
export const CONTROL_RADIUS = 8; // buttons, inputs, selects, menus
export const SURFACE_RADIUS = 12; // dialogs and cards
export const PILL_RADIUS = 999; // chips, status pills
export const MOBILE_NAV_HEIGHT = 64; // phone bottom navigation, without the safe-area inset

// Default breakpoints, used for phone media queries inside styleOverrides.
const PHONE = createTheme().breakpoints.down('sm');

const HOVER_BG = 'rgba(255, 255, 255, 0.04)';

// Outlined controls (buttons, toggle pills, icon buttons with a border): gray border with
// primary text until selected; selected adds the primary border and a light fill.
// Selected = aria-pressed="true" (toggles, tabs) or aria-current="page" (navigation).
export const OUTLINED_IDLE = {
  borderColor: palette.borderMuted,
  color: palette.primary,
  '&:hover': {
    borderColor: palette.borderStrong,
    color: palette.primary,
    backgroundColor: HOVER_BG,
  },
} as const;
export const OUTLINED_SELECTED = {
  borderColor: palette.primary,
  color: palette.primary,
  backgroundColor: palette.selectedBg,
  '&:hover': {
    borderColor: palette.primary,
    color: palette.primary,
    backgroundColor: palette.selectedBg,
  },
} as const;
// Tab-style toggles (media modal tabs, library type pills): gray until hovered or selected.
export const TAB_IDLE = {
  borderColor: palette.borderMuted,
  color: 'rgba(255, 255, 255, 0.7)', // MUI dark-mode text.secondary
  '&:hover': {
    borderColor: palette.primary,
    color: palette.primary,
    backgroundColor: 'transparent',
  },
} as const;
const SELECTED_SELECTOR = '&[aria-pressed="true"], &[aria-current="page"]';

// Build the dark MUI theme for MediaVault. Component looks live here, not in per-component sx.
export function createMediaVaultTheme(primaryColor: string, primaryContrast: string) {
  return responsiveFontSizes(createTheme({
    palette: {
      mode: 'dark',
      primary: {
        main: primaryColor,
        contrastText: primaryContrast,
      },
      background: {
        default: palette.bg,
        paper: palette.paper,
      },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            minHeight: CONTROL_HEIGHT,
            paddingInline: 16,
            borderRadius: CONTROL_RADIUS,
            fontWeight: 600,
            textTransform: 'none',
            whiteSpace: 'nowrap',
            variants: [
              // Outlined buttons are gray until selected. Error (destructive) buttons stay red.
              {
                props: ({ variant, color }) => variant === 'outlined' && color !== 'error',
                style: { ...OUTLINED_IDLE, [SELECTED_SELECTOR]: OUTLINED_SELECTED },
              },
            ],
          },
          sizeSmall: { minHeight: 32, paddingInline: 12 },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { [PHONE]: { minWidth: 40, minHeight: 40 } } },
      },
      MuiContainer: {
        styleOverrides: { root: { [PHONE]: { paddingLeft: 12, paddingRight: 12 } } },
      },
      MuiTabs: {
        defaultProps: { variant: 'scrollable', scrollButtons: 'auto', allowScrollButtonsMobile: true },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiFormControl: { defaultProps: { size: 'small' } },
      MuiAutocomplete: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          paper: {
            marginTop: 4,
            borderRadius: CONTROL_RADIUS,
            backgroundColor: palette.surfaceElevated,
            backgroundImage: 'none',
            border: `1px solid ${palette.border}`,
          },
        },
      },
      // Text fields, selects and autocompletes all render an OutlinedInput.
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: CONTROL_RADIUS,
            backgroundColor: 'transparent',
            '& .MuiOutlinedInput-notchedOutline': { borderColor: palette.borderStrong },
            // 16px on phones so iOS does not zoom in on focus.
            [PHONE]: { '& input, & textarea, & .MuiSelect-select': { fontSize: 16 } },
            // Hover and focus outlines use the primary color (the MUI default is white).
            '&:hover:not(.Mui-disabled) .MuiOutlinedInput-notchedOutline': {
              borderColor: palette.primary,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: palette.primary,
              borderWidth: 1,
            },
            // Number fields without spinner arrows.
            '& input[type="number"]': { MozAppearance: 'textfield' },
            '& input[type="number"]::-webkit-outer-spin-button, & input[type="number"]::-webkit-inner-spin-button':
              { WebkitAppearance: 'none', margin: 0 },
          },
          // Single-line small fields are exactly CONTROL_HEIGHT; multiline grows.
          sizeSmall: {
            '&:not(.MuiInputBase-multiline)': { minHeight: CONTROL_HEIGHT },
          },
        },
      },
      MuiInputBase: {
        styleOverrides: {
          root: { [PHONE]: { '& input, & textarea, & .MuiSelect-select': { fontSize: 16 } } },
        },
      },
      MuiInputLabel: {
        styleOverrides: { root: { '&.Mui-focused': { color: palette.primary } } },
      },
      MuiSelect: {
        styleOverrides: {
          // Same arrow position as the Autocomplete arrow.
          icon: { right: 10 },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            marginTop: 4,
            borderRadius: CONTROL_RADIUS,
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.border}`,
            maxWidth: 'calc(100vw - 24px)',
          },
        },
      },
      MuiPopover: {
        styleOverrides: { paper: { maxWidth: 'calc(100vw - 24px)' } },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: SURFACE_RADIUS,
            backgroundColor: palette.surface,
            border: `1px solid ${palette.border}`,
            [PHONE]: {
              margin: 12,
              width: 'calc(100% - 24px)',
              maxWidth: 'calc(100% - 24px)',
              maxHeight: 'calc(100% - 24px)',
            },
            // Full-screen dialogs (phones) fill the viewport and clear the home indicator.
            '&.MuiDialog-paperFullScreen': {
              margin: 0,
              border: 'none',
              borderRadius: 0,
              width: '100%',
              maxWidth: '100%',
              height: '100%',
              maxHeight: '100%',
              paddingBottom: 'env(safe-area-inset-bottom)',
            },
          },
        },
      },
      MuiDialogTitle: {
        styleOverrides: { root: { [PHONE]: { paddingLeft: 16, paddingRight: 16 } } },
      },
      MuiDialogContent: {
        styleOverrides: { root: { [PHONE]: { paddingLeft: 16, paddingRight: 16 } } },
      },
      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: '12px 24px 20px',
            [PHONE]: {
              paddingLeft: 16,
              paddingRight: 16,
              flexWrap: 'wrap',
              gap: 8,
              '& > :not(style) ~ :not(style)': { marginLeft: 0 },
            },
          },
        },
      },
      // Pills are fully round everywhere (chips and the status pills).
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: PILL_RADIUS, fontWeight: 600 },
        },
      },
      MuiTooltip: {
        defaultProps: { enterTouchDelay: 0, leaveTouchDelay: 3000 },
        styleOverrides: {
          tooltip: {
            borderRadius: CONTROL_RADIUS,
            backgroundColor: palette.surfaceElevated,
            border: `1px solid ${palette.border}`,
            fontSize: '0.8rem',
          },
        },
      },
    },
  }));
}
