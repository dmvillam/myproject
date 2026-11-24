import type { ReactNode } from "react";
import { AuthGuard } from "@/components/AuthGuard";

type AppLayoutProps = {
  children: ReactNode;
};

export default function AppLayout({ children }: AppLayoutProps) {
  return <AuthGuard>{children}</AuthGuard>;
}
