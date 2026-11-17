type DonutProps = {
  segments: { label: string; share: number; tone: string }[];
  total: string;
  caption: string;
};

export function Donut({ segments, total, caption }: DonutProps) {
  const stops = segments.map((segment, index) => {
    const start = segments
      .slice(0, index)
      .reduce((total, item) => total + item.share, 0);
    const end = start + segment.share;
    return `${segment.tone} ${start}% ${end}%`;
  });

  const description = segments
    .map((segment) => `${segment.label} ${segment.share.toLocaleString("es-ES")} %`)
    .join(", ");

  return (
    <div
      className="donut"
      role="img"
      aria-label={`Distribución de sesiones por dispositivo: ${description}`}
      style={{ background: `conic-gradient(${stops.join(", ")})` }}
    >
      <div className="donut-hole">
        <strong>{total}</strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}
