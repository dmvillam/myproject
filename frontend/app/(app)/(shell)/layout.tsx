import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell/AppShell";

type ShellLayoutProps = {
  children: ReactNode;
};

export default function ShellLayout({ children }: ShellLayoutProps) {
  return <AppShell>{children}</AppShell>;
}
