import { hashString, mulberry32 } from '../../shared/rng';

type SceneProps = {
  /** Usually the puzzle date, so every day gets its own skyline. */
  seed: string;
  /** Where the nearest ridge sits, as a share of the scene height (0 top, 1 bottom). */
  horizon?: number;
  className?: string;
};

const W = 160;
const H = 100;

function ridge(
  rng: () => number,
  base: number,
  amp: number,
  sharp: number,
  step: number
): string {
  const waves = Array.from({ length: 4 }, (_, i) => ({
    f: (0.018 + rng() * 0.03) * (i + 1),
    p: rng() * Math.PI * 2,
    a: amp / (i + 1.2),
  }));
  const pts: string[] = [];
  for (let x = -4; x <= W + 4; x += step) {
    let y = 0;
    for (const w of waves) {
      const s = Math.sin(x * w.f + w.p);
      y += w.a * (sharp > 0 ? Math.abs(s) * sharp + s * (1 - sharp) : s);
    }
    y += (rng() - 0.5) * amp * 0.08;
    pts.push(`${x.toFixed(1)} ${(base - y).toFixed(2)}`);
  }
  return `M-4 ${H + 2} L${pts.join(' L')} L${W + 4} ${H + 2} Z`;
}

/**
 * A flat, screen-printed upland: three ridges, a mist band, the sun or moon,
 * a far-off cairn on the middle ridge. Drawn from the seed, so it changes daily.
 */
export const Scene = ({ seed, horizon = 0.72, className }: SceneProps) => {
  const rng = mulberry32(hashString(`scene-${seed}`));
  const h = horizon * H;
  const far = ridge(rng, h - 26, 14, 0.75, 2);
  const mid = ridge(rng, h - 12, 8, 0.35, 2.5);
  const near = ridge(rng, h + 2, 4.5, 0, 3);
  const sunX = (rng() < 0.5 ? W * 0.28 : W * 0.72) + (rng() - 0.5) * 14;
  const sunY = 12 + rng() * 10;
  const cairnX = 30 + rng() * (W - 60);
  const stars = Array.from({ length: 34 }, () => ({
    x: rng() * W,
    y: rng() * (h - 30),
    r: 0.18 + rng() * 0.35,
    o: 0.35 + rng() * 0.6,
  }));
  const trail = `M${cairnX + 2} ${h - 9} C ${cairnX + 18} ${h - 4}, ${cairnX - 10} ${h + 2}, ${cairnX + 6} ${h + 12}`;

  return (
    <svg
      className={`scene ${className ?? ''}`}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width={W} height={H} className="scene-sky" />
      <g className="scene-stars">
        {stars.map((star, i) => (
          <circle key={i} cx={star.x} cy={star.y} r={star.r} opacity={star.o} />
        ))}
      </g>
      <circle className="scene-sun" cx={sunX} cy={sunY} r={7} />
      <g className="scene-moon">
        <circle cx={sunX} cy={sunY} r={5} />
        <circle
          cx={sunX + 2.2}
          cy={sunY - 1.4}
          r={4.3}
          className="scene-moon-cut"
        />
      </g>
      <path d={far} className="scene-far" />
      <rect x={0} y={h - 20} width={W} height={7} className="scene-mist" />
      <path d={mid} className="scene-mid" />
      <g
        className="scene-tiny-cairn"
        transform={`translate(${cairnX} ${h - 14.6})`}
      >
        <ellipse cx={0} cy={4.1} rx={1.9} ry={0.9} />
        <ellipse cx={0.2} cy={2.6} rx={1.4} ry={0.75} />
        <ellipse cx={-0.1} cy={1.3} rx={0.9} ry={0.6} />
      </g>
      <path d={trail} className="scene-trail" />
      <path d={near} className="scene-near" />
    </svg>
  );
};
