import { areaPath, smoothPath, toPoints } from "./utils";

type SparklineProps = {
  points: number[];
  label: string;
};

export function Sparkline({ points, label }: SparklineProps) {
  const width = 104;
  const height = 36;
  const min = Math.min(...points) - 2;
  const max = Math.max(...points) + 2;
  const scaled = toPoints(points, width, height, min, max);

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <path className="sparkline-area" d={areaPath(scaled, height)} />
      <path className="sparkline-line" d={smoothPath(scaled)} />
    </svg>
  );
}
