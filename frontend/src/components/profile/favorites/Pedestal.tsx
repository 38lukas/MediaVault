'use client';

import { Box } from '@mui/material';

export function CrownMark() {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      aria-hidden
      sx={{ width: 34, height: 34, display: "block" }}
    >
      <path
        fill="currentColor"
        d="M3.2 17.2 5.4 8.4 9.5 12.1 12 4.2l2.5 7.9 4.1-3.7 2.2 8.8H3.2Zm1.4 1.5h14.8v1.7H4.6v-1.7Z"
      />
    </Box>
  );
}

// Front-face height per slot: middle highest, edges lowest.
export const PEDESTAL_HEIGHTS = [8, 14, 20, 14, 8];

// Low plinth under each favorite cover: lit top surface, front face and a soft floor shadow.
// Follows the card's --on / --motion: light falls on it while the shadow of the lifted cover spreads and softens.
export function Pedestal({
  highlight,
  occupied,
  height,
}: {
  highlight: boolean;
  occupied: boolean;
  height: number;
}) {
  const rgb = highlight ? "245, 197, 24" : "255, 255, 255";
  const strength = highlight ? 1 : occupied ? 0.75 : 0.35;
  return (
    <Box aria-hidden sx={{ position: "relative", mt: "-2px", zIndex: -1 }}>
      <Box
        sx={{
          position: "relative",
          height: 8,
          clipPath: "polygon(3% 0, 97% 0, 100% 100%, 0 100%)",
          background: `linear-gradient(to bottom, rgba(${rgb}, ${highlight ? 0.16 : 0.09}), rgba(255, 255, 255, 0.04))`,
        }}
      >
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse 55% 160% at 50% 40%, rgba(${rgb}, 0.7), transparent)`,
            opacity: `calc(var(--on) * ${strength})`,
            transition: "opacity 0.25s",
          }}
        />
        {occupied && (
          <Box
            sx={{
              position: "absolute",
              inset: "0 6%",
              background: "radial-gradient(closest-side, rgba(0, 0, 0, 0.75), transparent)",
              opacity: "calc(1 - var(--on) * 0.45)",
              transform: "scaleX(calc(1 - var(--on) * var(--motion) * 0.25))",
              transition: "opacity 0.25s, transform 0.3s",
            }}
          />
        )}
      </Box>
      <Box
        sx={{
          position: "relative",
          height,
          borderTop: `1px solid rgba(${rgb}, ${highlight ? 0.55 : 0.14})`,
          borderRadius: "0 0 4px 4px",
          background:
            "linear-gradient(to bottom, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.015))",
          // Lit front edge with light running down the face.
          "&::before": {
            content: '""',
            position: "absolute",
            inset: "-1px 0 0",
            borderRadius: "inherit",
            background: `linear-gradient(to right, transparent, rgba(${rgb}, 0.95), transparent) top / 100% 1px no-repeat, radial-gradient(ellipse 50% 100% at 50% 0, rgba(${rgb}, 0.28), transparent)`,
            opacity: `calc(var(--on) * ${strength})`,
            transition: "opacity 0.25s",
          },
        }}
      />
      <Box
        sx={{
          position: "absolute",
          left: "8%",
          right: "8%",
          bottom: -10,
          height: 10,
          background:
            "radial-gradient(ellipse at center, rgba(0, 0, 0, 0.45), transparent 70%)",
          pointerEvents: "none",
        }}
      />
    </Box>
  );
}
