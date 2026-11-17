import type { ReactNode, SVGProps } from "react";

export type IconName =
  | "grid"
  | "activity"
  | "file"
  | "users"
  | "megaphone"
  | "flask"
  | "layers"
  | "target"
  | "menu"
  | "search"
  | "bell"
  | "sun"
  | "moon"
  | "download"
  | "chevronDown"
  | "arrowUpRight"
  | "arrowUp"
  | "arrowDown"
  | "desktop"
  | "smartphone"
  | "tablet"
  | "check"
  | "help"
  | "settings"
  | "bolt"
  | "calendar"
  | "filter"
  | "more";

const paths: Record<IconName, ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  activity: <path d="M3 12h3.5l2.5-7 4 14 2.6-7H21" />,
  file: (
    <>
      <path d="M14 2H6.5A2.5 2.5 0 0 0 4 4.5v15A2.5 2.5 0 0 0 6.5 22h11a2.5 2.5 0 0 0 2.5-2.5V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a5.6 5.6 0 0 1 3.5 5.1" />
    </>
  ),
  megaphone: (
    <>
      <path d="M3 11a1 1 0 0 1 1-1h2.5L21 4.5v15L6.5 14H4a1 1 0 0 1-1-1z" />
      <path d="M11.6 17.2a3 3 0 1 1-5.6-1.9" />
    </>
  ),
  flask: (
    <>
      <path d="M9 2h6M10 2v6.2L4.4 18.6A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.8-2.4L14 8.2V2" />
      <path d="M7.5 15h9" />
    </>
  ),
  layers: (
    <>
      <path d="M12 2.5 2.8 7.2 12 11.9l9.2-4.7z" />
      <path d="m3 12 9 4.6 9-4.6M3 16.8l9 4.6 9-4.6" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.2" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8.4a6 6 0 0 0-12 0c0 6.6-2.6 7.1-2.6 9.1h17.2c0-2-2.6-2.5-2.6-9.1z" />
      <path d="M9.8 21a2.4 2.4 0 0 0 4.4 0" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  download: <path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 20h16" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  arrowUpRight: <path d="M7 17 17 7M8 7h9v9" />,
  arrowUp: <path d="M12 19V5m0 0-6 6m6-6 6 6" />,
  arrowDown: <path d="M12 5v14m0 0 6-6m-6 6-6-6" />,
  desktop: (
    <>
      <rect x="2.5" y="3.5" width="19" height="13" rx="2" />
      <path d="M8 21h8M12 16.5V21" />
    </>
  ),
  smartphone: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  tablet: (
    <>
      <rect x="4" y="2" width="16" height="20" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.6M12 17h.01" />
    </>
  ),
  settings: (
    <>
      <path d="M4 21v-6M4 9V3M12 21v-9M12 6V3M20 21v-4M20 11V3" />
      <circle cx="4" cy="12" r="2" />
      <circle cx="12" cy="9" r="2" />
      <circle cx="20" cy="14" r="2" />
    </>
  ),
  bolt: <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12z" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </>
  ),
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8z" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
};

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName;
  size?: number;
};

export function Icon({ name, size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
