'use client';

import { keyframes } from '@emotion/react';
import { Box } from '@mui/material';
import { GradientRing, Orbiter, RING_INSET, RING_RADIUS, RingBevel, RingGlow, pulse } from './FrameParts';

// ---------- Forest: mossy gold ring, swaying leaves on the corners, fireflies circling. ----------

const leafSway = keyframes({
  '0%, 100%': { transform: 'rotate(var(--leaf-angle))' },
  '50%': { transform: 'rotate(calc(var(--leaf-angle) + 14deg))' },
});
const fireflyBlink = keyframes({ '0%, 100%': { opacity: 0.15 }, '50%': { opacity: 1 } });

const LEAVES = [
  { top: -8, left: -6, angle: -35, size: 26, duration: 3.2, delay: 0 },
  { top: -4, left: 18, angle: -70, size: 16, duration: 2.7, delay: -1 },
  { bottom: -8, right: -6, angle: 145, size: 26, duration: 3.6, delay: -1.5 },
  { bottom: 16, right: -9, angle: 110, size: 16, duration: 2.9, delay: -0.6 },
];

function Leaf({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 0.55} viewBox="0 0 20 11" style={{ display: 'block', overflow: 'visible' }}>
      <path d="M0,5.5 C4,-1 15,-1 20,5.5 C15,12 4,12 0,5.5Z" fill="#5f9441" />
      <path d="M0,5.5 C4,-1 15,-1 20,5.5" fill="#86b85a" />
      <path d="M1,5.5 L19,5.5" stroke="#2f5523" strokeWidth={0.8} />
    </svg>
  );
}

export function ForestFrame() {
  return (
    <>
      <RingGlow color="rgba(150,210,110,0.45)" duration={6} />
      <RingBevel
        gradient="conic-gradient(#16331c, #3d6b33, #1c3f22, #6d7a35, #1f4a28, #14301c, #4a7a3a, #16331c)"
        line="rgba(222,240,160,0.55)"
        glow="rgba(180,225,110,0.35)"
      />
      <GradientRing
        duration={14}
        gradient="conic-gradient(#2e5a2f, #6fa04a, #d8c76a, #6fa04a, #24462a, #4f8a3c, #c9b45c, #2e5a2f)"
      />
      {LEAVES.map((leaf, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            top: leaf.top,
            left: leaf.left,
            bottom: leaf.bottom,
            right: leaf.right,
            '--leaf-angle': `${leaf.angle}deg`,
            transformOrigin: '0% 50%',
            willChange: 'transform',
            animation: `${leafSway} ${leaf.duration}s ease-in-out ${leaf.delay}s infinite`,
          }}
        >
          <Leaf size={leaf.size} />
        </Box>
      ))}
      {[0, 1, 2, 3].map((index) => (
        <Orbiter key={index} duration={11 + index * 2.5} delay={-index * 3.1} reverse={index % 2 === 1}>
          <Box
            sx={{
              width: 5,
              height: 5,
              borderRadius: '50%',
              backgroundColor: '#f4ff9a',
              boxShadow: '0 0 6px 2px rgba(230,255,120,0.8)',
              willChange: 'opacity',
              animation: `${fireflyBlink} ${2 + index * 0.6}s ease-in-out ${-index}s infinite`,
            }}
          />
        </Orbiter>
      ))}
    </>
  );
}

// ---------- Aurora: shifting aurora ring, green/violet glow trading places, twinkling sparkles. ----------

const sparkle = keyframes({
  '0%, 100%': { opacity: 0, transform: 'scale(0.4) rotate(0deg)' },
  '50%': { opacity: 1, transform: 'scale(1) rotate(45deg)' },
});

const SPARKLES = [
  { top: -7, left: '22%', size: 12, duration: 2.6, delay: 0 },
  { top: '30%', right: -8, size: 10, duration: 3.1, delay: -1.2 },
  { bottom: -6, left: '60%', size: 13, duration: 2.8, delay: -0.5 },
  { top: '62%', left: -7, size: 9, duration: 3.4, delay: -2 },
  { top: -5, right: '18%', size: 8, duration: 2.2, delay: -1.6 },
];

export function AuroraFrame() {
  return (
    <>
      <RingGlow color="rgba(60,255,170,0.55)" duration={6} />
      <RingGlow color="rgba(170,90,255,0.55)" duration={6} delay={-3} />
      <RingBevel
        gradient="conic-gradient(#0c4a4a, #1c5a86, #3a2a80, #6a2a78, #2a2f86, #125f78, #0f6a56, #0c4a4a)"
        line="rgba(205,255,238,0.65)"
        glow="rgba(110,235,215,0.45)"
      />
      <GradientRing
        duration={7}
        gradient="conic-gradient(#3cffaa, #28c8ff, #7a6bff, #ff5ac8, #7a6bff, #28c8ff, #3cffaa)"
      />
      {SPARKLES.map((star, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            top: star.top,
            left: star.left,
            right: star.right,
            bottom: star.bottom,
            width: star.size,
            height: star.size,
            willChange: 'transform, opacity',
            animation: `${sparkle} ${star.duration}s ease-in-out ${star.delay}s infinite`,
          }}
        >
          <svg viewBox="0 0 10 10" width="100%" height="100%" style={{ display: 'block' }}>
            <path d="M5,0 L6,4 L10,5 L6,6 L5,10 L4,6 L0,5 L4,4Z" fill="#eafff6" />
          </svg>
        </Box>
      ))}
    </>
  );
}

// ---------- Neon city: glowing glass tube from pink to cyan, two loose tubes hugging the corners, traffic lights. ----------

// Tube that loses contact for a moment now and then.
const hum = keyframes({ '0%, 78%, 82%, 87%, 100%': { opacity: 1 }, '80%': { opacity: 0.45 }, '85%': { opacity: 0.65 } });

// On a 180 x 180 grid, just outside the ring; the short pieces continue the line.
const TUBES = [
  { path: 'M120,-4H155A29,29 0 0 1 184,25V66M184,76V83', color: '#19e3ff', duration: 9, delay: -2 },
  { path: 'M60,184H25A29,29 0 0 1 -4,155V114M-4,104V97', color: '#ff3d9a', duration: 12, delay: -7 },
];

export function CityFrame() {
  return (
    <>
      <RingGlow color="rgba(255,50,140,0.5)" duration={6} />
      <RingGlow color="rgba(40,200,255,0.5)" duration={6} delay={-3} />
      <RingBevel
        gradient="conic-gradient(#1b0c36, #451a66, #1a1f58, #0f3a5e, #2a1454, #5a1a58, #1b0c36)"
        line="rgba(255,205,240,0.5)"
        glow="rgba(230,90,220,0.4)"
      />
      <GradientRing duration={12} gradient="conic-gradient(#ff3d9a, #b14dff, #3f7dff, #19e3ff, #3f7dff, #b14dff, #ff3d9a)" />
      {/* White-hot core of the tube. */}
      <Box
        sx={{
          position: 'absolute',
          inset: `${RING_INSET + 1.25}px`,
          borderRadius: `${RING_RADIUS - 1.25}px`,
          border: '1.5px solid rgba(255,240,255,0.6)',
          filter: 'blur(0.4px)',
        }}
      />
      {/* Headlights one way, tail lights the other. */}
      <GradientRing duration={5} gradient="conic-gradient(transparent 0 84%, rgba(255,255,255,0.95) 95%, transparent 97%)" />
      <GradientRing duration={8} reverse gradient="conic-gradient(transparent 3%, rgba(255,120,170,0.95) 5%, transparent 16%)" />

      {TUBES.map(({ path, color, duration, delay }) => (
        <Box
          key={color}
          sx={{ position: 'absolute', inset: 0, willChange: 'opacity', animation: `${hum} ${duration}s linear ${delay}s infinite` }}
        >
          <svg viewBox="0 0 180 180" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}>
            <g fill="none" strokeLinecap="round">
              <path d={path} stroke={color} strokeOpacity={0.14} strokeWidth={9} />
              <path d={path} stroke={color} strokeOpacity={0.28} strokeWidth={5.5} />
              <path d={path} stroke={color} strokeWidth={2.6} />
              <path d={path} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={0.9} />
            </g>
          </svg>
        </Box>
      ))}
    </>
  );
}

// ---------- Ocean sunset: warm sunset ring, waves rolling along the bottom, rising bubbles. ----------

const roll = keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
const rise = keyframes({
  '0%': { transform: 'translateY(0) scale(0.6)', opacity: 0 },
  '20%': { opacity: 0.9 },
  '100%': { transform: 'translateY(-90px) scale(1)', opacity: 0 },
});

// Sine strip twice as wide as its box, so rolling by half loops.
function waveStrip(amplitude: number, waves: number, base: number): string {
  let path = 'M0,30';
  for (let x = 0; x <= 400; x += 5) {
    path += `L${x},${(base + amplitude * Math.sin((x / 200) * waves * 2 * Math.PI)).toFixed(1)}`;
  }
  return `${path}L400,30Z`;
}
const WAVE_BACK = waveStrip(2.5, 3, 14);
const WAVE_FRONT = waveStrip(3, 2, 19);

const BUBBLES = [
  { left: -4, bottom: 30, size: 6, duration: 3.6, delay: 0 },
  { left: 4, bottom: 10, size: 4, duration: 4.4, delay: -1.8 },
  { right: -3, bottom: 24, size: 5, duration: 3.9, delay: -0.9 },
  { right: 6, bottom: 8, size: 3, duration: 4.8, delay: -2.6 },
];

export function OceanFrame() {
  return (
    <>
      <RingGlow color="rgba(255,160,90,0.5)" duration={7} />
      <RingBevel
        gradient="conic-gradient(#a0522f, #7a2f52, #3d2160, #2a1c55, #5a2a62, #a3444f, #c06a35, #a0522f)"
        line="rgba(255,232,190,0.65)"
        glow="rgba(255,185,110,0.45)"
      />
      <GradientRing
        duration={12}
        gradient="conic-gradient(#ffe08a, #ffa552, #e0607a, #8a3f74, #3a2a6e, #8a3f74, #e0607a, #ffa552, #ffe08a)"
      />
      {/* Waves along the bottom edge, clipped to the frame's rounded bottom. */}
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          // Sits on the ring's bottom edge, so it never covers the picture.
          bottom: -9,
          height: 20,
          overflow: 'hidden',
          borderRadius: `0 0 ${RING_RADIUS + 2}px ${RING_RADIUS + 2}px`,
        }}
      >
        {[
          { path: WAVE_BACK, color: 'rgba(224,96,122,0.85)', duration: 6 },
          { path: WAVE_FRONT, color: 'rgba(58,42,110,0.95)', duration: 4 },
        ].map((wave) => (
          <Box
            key={wave.duration}
            sx={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: '200%',
              willChange: 'transform',
              animation: `${roll} ${wave.duration}s linear infinite`,
            }}
          >
            <svg viewBox="0 0 400 30" preserveAspectRatio="none" width="100%" height="100%" style={{ display: 'block' }}>
              <path d={wave.path} fill={wave.color} />
            </svg>
          </Box>
        ))}
      </Box>
      {BUBBLES.map((bubble, index) => (
        <Box
          key={index}
          sx={{
            position: 'absolute',
            left: bubble.left,
            right: bubble.right,
            bottom: bubble.bottom,
            width: bubble.size,
            height: bubble.size,
            borderRadius: '50%',
            border: '1px solid rgba(255,230,200,0.9)',
            backgroundColor: 'rgba(255,230,200,0.15)',
            willChange: 'transform, opacity',
            animation: `${rise} ${bubble.duration}s ease-out ${bubble.delay}s infinite`,
          }}
        />
      ))}
      {/* Sun glint on top. */}
      <Box
        sx={{
          position: 'absolute',
          top: -9,
          left: '50%',
          width: 18,
          height: 18,
          translate: '-50% 0',
          borderRadius: '50%',
          background: 'radial-gradient(circle, #fff6d0 0%, #ffd27f 35%, rgba(255,160,90,0) 70%)',
          willChange: 'opacity',
          animation: `${pulse} 3s ease-in-out infinite`,
        }}
      />
    </>
  );
}
