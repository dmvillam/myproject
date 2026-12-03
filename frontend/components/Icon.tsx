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
  | "more"
  | "brandMark"
  | "loginArrow"
  | "mail"
  | "lock"
  | "eye"
  | "eyeOff"
  | "trash"
  | "logout"
  | "close"
  | "user"
  | "plus"
  | "copy"
  | "edit"
  | "google"
  | "facebook"
  | "apple";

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
  brandMark: (
    <>
      <circle cx="7" cy="15.4" r="4.6" fill="currentColor" stroke="none" />
      <rect x="12.4" y="11.4" width="8.2" height="8.2" rx="1.1" fill="currentColor" stroke="none" />
      <path d="M11.6 3.4 17.3 11.2H5.9z" fill="currentColor" stroke="none" />
    </>
  ),
  loginArrow: (
    <>
      <path d="M14 3.2h4.3A2.5 2.5 0 0 1 20.8 5.7v12.6a2.5 2.5 0 0 1-2.5 2.5H14" strokeWidth="2" />
      <path d="M2.8 12h11m0 0-4.2-4.2M13.8 12l-4.2 4.2" strokeWidth="2" />
    </>
  ),
  mail: (
    <>
      <rect x="2.6" y="5" width="18.8" height="14" rx="2.4" />
      <path d="m3.6 7.2 7.2 5.4a2 2 0 0 0 2.4 0l7.2-5.4" />
    </>
  ),
  lock: (
    <>
      <rect x="4.6" y="10" width="14.8" height="10.8" rx="2.4" fill="currentColor" stroke="none" />
      <path d="M8 10V7.4a4 4 0 0 1 8 0V10" strokeWidth="2" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  eyeOff: (
    <>
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      <path d="M10.7 5.1A10.4 10.4 0 0 1 12 5c7 0 10 7 10 7a13.2 13.2 0 0 1-1.7 2.7" />
      <path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
      <path d="M2 2l20 20" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9.5 7V4.5h5V7" />
      <path d="M6.5 7l.8 12.5h9.4L17.5 7" />
      <path d="M10.2 11v5.5M13.8 11v5.5" />
    </>
  ),
  logout: (
    <>
      <path d="M9.5 3.5h-4A1.5 1.5 0 0 0 4 5v14a1.5 1.5 0 0 0 1.5 1.5h4" />
      <path d="M13 8l4 4-4 4M9 12h8" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h9" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
      <path d="m13.5 6.5 3 3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20.5a7.2 7.2 0 0 1 14.4 0" />
    </>
  ),
  google: (
    <path
      fill="currentColor"
      stroke="none"
      d="M23.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.2 3.5-8.8zM12 24c3.2 0 6-1.1 7.9-2.9l-3.8-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24zM5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8zM12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1C6.2 6.9 8.9 4.8 12 4.8z"
    />
  ),
  facebook: (
    <path
      fill="currentColor"
      stroke="none"
      d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.5c-.3 0-1.2-.1-2.3-.1-2.2 0-3.7 1.3-3.7 3.8v2.3H8v3h2.6V21z"
    />
  ),
  apple: (
    <path
      fill="currentColor"
      stroke="none"
      d="M16.4 1.4c0 1.1-.4 2.2-1.3 3.2-1 1.1-2.2 1.8-3.5 1.7 0-1.2.5-2.4 1.3-3.3.4-.5 1-.9 1.6-1.2.6-.3 1.3-.5 1.8-.5zM20.9 17c-.3.8-.5 1.1-.9 1.8-.6 1-1.5 2.2-2.5 2.2-.9 0-1.2-.6-2.5-.6-1.3 0-1.6.6-2.5.6-1 0-1.8-1-2.4-2-1.7-2.6-2.2-5.7-1.1-7.3.8-1.2 1.9-1.9 3.1-1.9 1 0 1.7.6 2.5.6.8 0 1.3-.6 2.5-.6 1 0 2 .5 2.8 1.4-2.5 1.4-2.1 4.8.6 5.8z"
    />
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
