import type { ReactNode } from "react";
import { Icon } from "@/components/Icon";
import { env } from "@/config/env";
import styles from "./auth.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className={styles.sky}>
      <span className={styles.brand}>
        <span className={styles.brandMark}>
          <Icon name="brandMark" size={15} />
        </span>
        {env.brand.name}
      </span>

      <div className={styles.card}>{children}</div>
    </main>
  );
}
