import { gradeName } from '../art/format';

/** Difficulty as five pebbles and a hill-walking grade. */
export const Grade = ({ difficulty }: { difficulty: number }) => (
  <span
    className="grade"
    aria-label={`Grade ${difficulty} of 5, ${gradeName(difficulty)}`}
  >
    <span className="grade-pips" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= difficulty ? 'on' : ''} />
      ))}
    </span>
    <span className="grade-name">{gradeName(difficulty)}</span>
  </span>
);
