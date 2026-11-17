import { areaPath, smoothPath, toPoints, type Point } from "./utils";

type TrafficChartProps = {
  current: number[];
  previous: number[];
  labels: string[];
};

const WIDTH = 760;
const HEIGHT = 260;
const PAD = { top: 14, right: 16, bottom: 30, left: 46 };
const MAX = 3000;

export function TrafficChart({ current, previous, labels }: TrafficChartProps) {
  const chartWidth = WIDTH - PAD.left - PAD.right;
  const chartHeight = HEIGHT - PAD.top - PAD.bottom;

  const shift = (points: Point[]): Point[] =>
    points.map(([x, y]) => [x + PAD.left, y + PAD.top]);

  const currentPoints = shift(toPoints(current, chartWidth, chartHeight, 0, MAX));
  const previousPoints = shift(toPoints(previous, chartWidth, chartHeight, 0, MAX));
  const baseline = PAD.top + chartHeight;
  const last = currentPoints[currentPoints.length - 1];

  const ticks = [0, 1000, 2000, 3000];
  const labelIndexes = [0, 4, 8, 12, 16, 20, current.length - 1];

  return (
    <svg
      className="traffic-chart"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="Sesiones por hora: el tráfico actual supera al del periodo anterior en la mayor parte del día."
    >
      <defs>
        <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {ticks.map((tick) => {
        const y = PAD.top + chartHeight - (tick / MAX) * chartHeight;
        return (
          <g key={tick}>
            <line
              className="chart-grid"
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={y}
              y2={y}
            />
            <text className="chart-axis" x={PAD.left - 10} y={y + 3} textAnchor="end">
              {tick === 0 ? "0" : `${tick / 1000}k`}
            </text>
          </g>
        );
      })}

      {labelIndexes.map((index, i) => {
        const x =
          PAD.left + (index / (current.length - 1)) * chartWidth;
        return (
          <text
            key={`${index}-${i}`}
            className="chart-axis"
            x={x}
            y={HEIGHT - 8}
            textAnchor={i === 0 ? "start" : i === labelIndexes.length - 1 ? "end" : "middle"}
          >
            {labels[i] ?? index}
          </text>
        );
      })}

      <path
        className="traffic-area"
        d={areaPath(currentPoints, baseline)}
        fill="url(#trafficFill)"
      />
      <path
        className="traffic-previous"
        d={smoothPath(previousPoints)}
        fill="none"
      />
      <path
        className="traffic-current"
        d={smoothPath(currentPoints)}
        fill="none"
      />
      <circle className="chart-dot-halo" cx={last[0]} cy={last[1]} r={7} />
      <circle className="chart-dot" cx={last[0]} cy={last[1]} r={3.4} />
    </svg>
  );
}
