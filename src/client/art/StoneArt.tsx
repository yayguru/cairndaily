import type { ReactElement } from 'react';
import { hashString, mulberry32 } from '../../shared/rng';
import type { Cell, StoneColor } from '../../shared/types';
import { stoneRects } from './geometry';

type Mineral = {
  base: string;
  marks: string;
  accent: string;
  kind: 'strata' | 'speckle' | 'vein' | 'grain';
};

const MINERALS: Record<StoneColor, Mineral> = {
  slate: {
    base: '#6f6c67',
    marks: '#56534f',
    accent: '#87847e',
    kind: 'strata',
  },
  sandstone: {
    base: '#c8a26b',
    marks: '#b08953',
    accent: '#dcbd8a',
    kind: 'strata',
  },
  granite: {
    base: '#8b908b',
    marks: '#4f544f',
    accent: '#c7cbc4',
    kind: 'speckle',
  },
  iron: { base: '#97573b', marks: '#6c3925', accent: '#b8714f', kind: 'grain' },
  moss: {
    base: '#6c7a52',
    marks: '#4f5c3a',
    accent: '#a9b37f',
    kind: 'speckle',
  },
  flint: { base: '#50555a', marks: '#3a3e42', accent: '#6c7378', kind: 'vein' },
  clay: { base: '#b77b58', marks: '#9b6243', accent: '#cf9572', kind: 'grain' },
  quartz: {
    base: '#ddd6c8',
    marks: '#bdb4a4',
    accent: '#f6f1e7',
    kind: 'vein',
  },
};

const TILE = 3;

function patternMarks(color: StoneColor) {
  const mineral = MINERALS[color];
  const rng = mulberry32(hashString(`cairn-${color}`));
  const marks: ReactElement[] = [];
  if (mineral.kind === 'strata') {
    for (let i = 0; i < 9; i += 1) {
      const y = (i / 9) * TILE + rng() * 0.12;
      const wave = 0.05 + rng() * 0.08;
      marks.push(
        <path
          key={`s${i}`}
          d={`M0 ${y} C ${TILE * 0.33} ${y - wave}, ${TILE * 0.66} ${y + wave}, ${TILE} ${y}`}
          stroke={i % 3 === 0 ? mineral.accent : mineral.marks}
          strokeWidth={0.035 + rng() * 0.05}
          fill="none"
          opacity={0.55 + rng() * 0.35}
        />
      );
    }
  } else if (mineral.kind === 'vein') {
    for (let i = 0; i < 4; i += 1) {
      const x0 = rng() * TILE;
      const y0 = rng() * TILE;
      const x1 = x0 + 0.6 + rng() * 1.2;
      const y1 = y0 + (rng() - 0.5) * 1.4;
      marks.push(
        <path
          key={`v${i}`}
          d={`M${x0} ${y0} Q ${(x0 + x1) / 2 + 0.2} ${(y0 + y1) / 2 - 0.3} ${x1} ${y1}`}
          stroke={i % 2 ? mineral.accent : mineral.marks}
          strokeWidth={0.03 + rng() * 0.04}
          fill="none"
          opacity={0.8}
        />
      );
    }
  }
  const dots =
    mineral.kind === 'speckle' ? 46 : mineral.kind === 'grain' ? 30 : 12;
  for (let i = 0; i < dots; i += 1) {
    marks.push(
      <circle
        key={`d${i}`}
        cx={rng() * TILE}
        cy={rng() * TILE}
        r={0.02 + rng() * (mineral.kind === 'speckle' ? 0.07 : 0.04)}
        fill={rng() > 0.45 ? mineral.marks : mineral.accent}
        opacity={0.75}
      />
    );
  }
  return marks;
}

const COLORS = Object.keys(MINERALS) as StoneColor[];

/**
 * Shared SVG defs: one textured pattern per mineral, the pebble lighting filter,
 * and the chalk hatching used for the outline. Render once per document.
 */
export const CairnDefs = () => (
  <svg
    width="0"
    height="0"
    aria-hidden="true"
    focusable="false"
    style={{ position: 'absolute' }}
  >
    <defs>
      {COLORS.map((color) => (
        <pattern
          key={color}
          id={`cairn-tex-${color}`}
          patternUnits="userSpaceOnUse"
          width={TILE}
          height={TILE}
        >
          <rect width={TILE} height={TILE} fill={MINERALS[color].base} />
          {patternMarks(color)}
        </pattern>
      ))}
      <pattern
        id="cairn-hatch"
        patternUnits="userSpaceOnUse"
        width="0.34"
        height="0.34"
        patternTransform="rotate(-38)"
      >
        <rect
          width="0.34"
          height="0.34"
          style={{ fill: 'var(--outline-fill)' }}
        />
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="0.34"
          strokeWidth="0.07"
          style={{ stroke: 'var(--outline-hatch)' }}
        />
      </pattern>
      <filter
        id="cairn-pebble"
        x="-30%"
        y="-30%"
        width="160%"
        height="175%"
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation="0.17" result="soft" />
        <feDiffuseLighting
          in="soft"
          surfaceScale="1.5"
          diffuseConstant="1.16"
          lightingColor="#fff"
          result="diffuse"
        >
          <feDistantLight azimuth="235" elevation="52" />
        </feDiffuseLighting>
        <feSpecularLighting
          in="soft"
          surfaceScale="1.5"
          specularConstant="0.4"
          specularExponent="16"
          lightingColor="#fff6e6"
          result="spec"
        >
          <feDistantLight azimuth="235" elevation="40" />
        </feSpecularLighting>
        <feComposite
          in="SourceGraphic"
          in2="diffuse"
          operator="arithmetic"
          k1="0.62"
          k2="0.44"
          result="lit"
        />
        <feComposite in="spec" in2="SourceAlpha" operator="in" result="shine" />
        <feComposite
          in="lit"
          in2="shine"
          operator="arithmetic"
          k2="1"
          k3="0.55"
          result="stone"
        />
        <feTurbulence
          type="fractalNoise"
          baseFrequency="2.6"
          numOctaves="2"
          seed="7"
          result="noise"
        />
        <feColorMatrix
          in="noise"
          type="matrix"
          values="0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 0 0.04  1.25 0 0 0 -0.62"
          result="grit"
        />
        <feComposite
          in="grit"
          in2="SourceAlpha"
          operator="in"
          result="gritIn"
        />
        <feGaussianBlur
          in="SourceAlpha"
          stdDeviation="0.09"
          result="shadowBlur"
        />
        <feOffset in="shadowBlur" dx="0.02" dy="0.06" result="shadowOff" />
        <feFlood
          style={{ floodColor: 'var(--stone-shadow)' }}
          result="shadowInk"
        />
        <feComposite
          in="shadowInk"
          in2="shadowOff"
          operator="in"
          result="shadow"
        />
        <feMerge>
          <feMergeNode in="shadow" />
          <feMergeNode in="stone" />
          <feMergeNode in="gritIn" />
        </feMerge>
      </filter>
    </defs>
  </svg>
);

type StoneBodyProps = {
  cells: readonly Cell[];
  rows: number;
  color: StoneColor;
  plain?: boolean;
};

/** A stone drawn in board units. `plain` skips the lighting filter (for ghosts). */
export const StoneBody = ({
  cells,
  rows,
  color,
  plain = false,
}: StoneBodyProps) => (
  <g
    fill={`url(#cairn-tex-${color})`}
    filter={plain ? undefined : 'url(#cairn-pebble)'}
  >
    {stoneRects(cells, rows).map((rect, index) => (
      <rect
        key={index}
        x={rect.x}
        y={rect.y}
        width={rect.w}
        height={rect.h}
        rx={rect.r}
      />
    ))}
  </g>
);
