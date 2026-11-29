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
export function Pedestal({
  highlight,
  height,
}: {
  highlight: boolean;
  height: number;
}) {
  const edge = highlight
    ? "rgba(245, 197, 24, 0.55)"
    : "rgba(255, 255, 255, 0.14)";
  return (
    <Box aria-hidden sx={{ position: "relative", mt: "-2px" }}>
      <Box
        sx={{
          height: 8,
          clipPath: "polygon(3% 0, 97% 0, 100% 100%, 0 100%)",
          background: highlight
            ? "linear-gradient(to bottom, rgba(245, 197, 24, 0.16), rgba(255, 255, 255, 0.05))"
            : "linear-gradient(to bottom, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.04))",
        }}
      />
      <Box
        sx={{
          height,
          borderTop: `1px solid ${edge}`,
          borderRadius: "0 0 4px 4px",
          background:
            "linear-gradient(to bottom, rgba(255, 255, 255, 0.07), rgba(255, 255, 255, 0.015))",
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
