import type { IconName } from "@/components/Icon";

export type NavItem = {
  label: string;
  icon: IconName;
  href: string;
  badge?: string;
  active?: boolean;
};

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export type Kpi = {
  label: string;
  value: string;
  delta: string;
  note: string;
  trend: "up" | "down";
  points: number[];
  featured?: boolean;
};

export type Device = {
  label: string;
  share: number;
  icon: IconName;
  tone: string;
};

export type Region = {
  name: string;
  revenue: string;
  share: number;
  delta: string;
  trend: "up" | "down";
  tone: string;
};

export type Channel = {
  source: string;
  sessions: string;
  conversion: string;
  revenue: string;
  delta: string;
  trend: "up" | "down";
};

export type Activity = {
  title: string;
  detail: string;
  time: string;
  tone: string;
};

export const navGroups: NavGroup[] = [
  {
    title: "Panel",
    items: [
      { label: "Resumen", icon: "grid", href: "#resumen" },
      { label: "Analítica", icon: "activity", href: "#analitica", active: true },
      { label: "Informes", icon: "file", href: "#informes" },
    ],
  },
  {
    title: "Crecimiento",
    items: [
      { label: "Adquisición", icon: "users", href: "#adquisicion" },
      { label: "Campañas", icon: "megaphone", href: "#campanas" },
      { label: "Experimentos", icon: "flask", href: "#experimentos", badge: "3" },
    ],
  },
  {
    title: "Clientes",
    items: [
      { label: "Audiencias", icon: "layers", href: "#audiencias" },
      { label: "Retención", icon: "target", href: "#retencion" },
    ],
  },
];

export const kpis: Kpi[] = [
  {
    label: "Ingresos recurrentes",
    value: "$847.290",
    delta: "+12,5 %",
    note: "frente al mes anterior",
    trend: "up",
    points: [28, 31, 30, 35, 33, 38, 42, 41, 47, 45, 52, 56],
    featured: true,
  },
  {
    label: "Usuarios activos",
    value: "24.689",
    delta: "+8,2 %",
    note: "frente a la semana anterior",
    trend: "up",
    points: [30, 33, 31, 36, 40, 38, 43, 47, 45, 50, 52, 55],
  },
  {
    label: "Pedidos",
    value: "1.847",
    delta: "−2,1 %",
    note: "frente a ayer",
    trend: "down",
    points: [52, 49, 53, 51, 48, 50, 46, 44, 47, 43, 41, 38],
  },
  {
    label: "Tasa de conversión",
    value: "3,47 %",
    delta: "+0,3 pts",
    note: "frente al mes anterior",
    trend: "up",
    points: [34, 33, 36, 35, 38, 37, 40, 39, 42, 41, 44, 46],
  },
];

export const traffic = {
  current: [
    820, 760, 690, 640, 610, 720, 980, 1420, 1880, 2240, 2360, 2290, 2180,
    2260, 2410, 2520, 2440, 2310, 2180, 2020, 1840, 1520, 1180, 960,
  ],
  previous: [
    780, 700, 640, 600, 580, 660, 880, 1240, 1660, 1950, 2040, 1990, 1900,
    1960, 2080, 2140, 2060, 1960, 1850, 1720, 1580, 1320, 1040, 860,
  ],
  labels: ["00", "04", "08", "12", "16", "20", "24"],
};

export const forecast = {
  months: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
  actual: [128, 142, 136, 158, 171, 166, 184, 196, 188, 204, 221, 236],
  projected: [128, 142, 136, 158, 171, 182, 198, 214, 230, 246, 262, 278],
  target: [140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 200],
};

export const devices: Device[] = [
  { label: "Escritorio", share: 45.8, icon: "desktop", tone: "var(--device-1)" },
  { label: "Móvil", share: 38.7, icon: "smartphone", tone: "var(--device-2)" },
  { label: "Tablet", share: 15.5, icon: "tablet", tone: "var(--device-3)" },
];

export const regions: Region[] = [
  { name: "Norteamérica", revenue: "$247.890", share: 41, delta: "+24,5 %", trend: "up", tone: "var(--device-1)" },
  { name: "Europa", revenue: "$198.456", share: 33, delta: "+18,2 %", trend: "up", tone: "var(--device-2)" },
  { name: "Asia-Pacífico", revenue: "$156.789", share: 18, delta: "+31,7 %", trend: "up", tone: "var(--device-3)" },
  { name: "Latinoamérica", revenue: "$89.234", share: 8, delta: "−5,3 %", trend: "down", tone: "var(--negative)" },
];

export const goals = [
  { label: "Objetivo mensual", value: 78, detail: "$847k de $1,08M" },
  { label: "Objetivo trimestral", value: 92, detail: "$2,76M de $3,0M" },
  { label: "Objetivo anual", value: 65, detail: "$8,4M de $12,9M" },
];

export const channels: Channel[] = [
  { source: "Búsqueda orgánica", sessions: "18.420", conversion: "4,8 %", revenue: "$128.450", delta: "+14,2 %", trend: "up" },
  { source: "Email", sessions: "9.860", conversion: "6,1 %", revenue: "$94.320", delta: "+9,4 %", trend: "up" },
  { source: "Social pago", sessions: "7.245", conversion: "2,9 %", revenue: "$61.780", delta: "−3,1 %", trend: "down" },
  { source: "Directo", sessions: "6.120", conversion: "5,4 %", revenue: "$57.910", delta: "+2,7 %", trend: "up" },
  { source: "Referidos", sessions: "3.480", conversion: "3,2 %", revenue: "$24.660", delta: "+6,8 %", trend: "up" },
];

export const activities: Activity[] = [
  {
    title: "Nueva cuenta de empresa",
    detail: "Helio Studio se unió al plan Scale.",
    time: "hace 2 min",
    tone: "var(--device-1)",
  },
  {
    title: "Pago recibido",
    detail: "$299,00 de Sarah Johnson.",
    time: "hace 5 min",
    tone: "var(--positive)",
  },
  {
    title: "Alerta de rendimiento",
    detail: "La latencia de la API superó los 400 ms.",
    time: "hace 12 min",
    tone: "var(--warning)",
  },
  {
    title: "Informe publicado",
    detail: "Resumen semanal de adquisición listo.",
    time: "hace 1 h",
    tone: "var(--device-3)",
  },
  {
    title: "Pago rechazado",
    detail: "No se pudo procesar el plan de Emma Wilson.",
    time: "hace 2 h",
    tone: "var(--negative)",
  },
];
