import { areaPath, smoothPath, toPoints, type Point } from "./utils";

type ForecastChartProps = {
  months: string[];
  actual: number[];
  projected: number[];
  target: number[];
};

const WIDTH = 760;
const HEIGHT = 460;
const PAD = { top: 18, right: 20, bottom: 32, left: 52 };
const MAX = 300;

export function ForecastChart({
  months,
  actual,
  projected,
  target,
}: ForecastChartProps) {
  const chartWidth = WIDTH - PAD.left - PAD.right;
  const chartHeight = HEIGHT - PAD.top - PAD.bottom;

  const shift = (points: Point[]): Point[] =>
    points.map(([x, y]) => [x + PAD.left, y + PAD.top]);

  const actualPoints = shift(toPoints(actual, chartWidth, chartHeight, 0, MAX));
  const projectedPoints = shift(toPoints(projected, chartWidth, chartHeight, 0, MAX));
  const targetPoints = shift(toPoints(target, chartWidth, chartHeight, 0, MAX));
  const baseline = PAD.top + chartHeight;
  const last = actualPoints[actualPoints.length - 1];
  const projectedLast = projectedPoints[projectedPoints.length - 1];

  const ticks = [0, 100, 200, 300];

  return (
    <svg
      className="forecast-chart"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label="Ingresos mensuales frente a la previsión y el objetivo anual."
    >
      <defs>
        <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.18" />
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
              {tick === 0 ? "0" : `$${tick}k`}
            </text>
          </g>
        );
      })}

      {months.map((month, index) => {
        const x = PAD.left + (index / (months.length - 1)) * chartWidth;
        return (
          <text
            key={month}
            className="chart-axis"
            x={x}
            y={HEIGHT - 9}
            textAnchor="middle"
          >
            {month}
          </text>
        );
      })}

      <path
        className="forecast-area"
        d={areaPath(actualPoints, baseline)}
        fill="url(#forecastFill)"
      />
      <path className="forecast-target" d={smoothPath(targetPoints)} fill="none" />
      <path className="forecast-projected" d={smoothPath(projectedPoints)} fill="none" />
      <path className="forecast-actual" d={smoothPath(actualPoints)} fill="none" />
      <circle className="chart-dot-halo" cx={last[0]} cy={last[1]} r={7} />
      <circle className="chart-dot" cx={last[0]} cy={last[1]} r={3.4} />
      <g className="chart-annotation">
        <rect
          x={projectedLast[0] - 44}
          y={projectedLast[1] - 30}
          width={40}
          height={20}
          rx={6}
        />
        <text x={projectedLast[0] - 24} y={projectedLast[1] - 16} textAnchor="middle">
          $278k
        </text>
      </g>
    </svg>
  );
}
