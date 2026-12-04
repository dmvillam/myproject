import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { SetPasswordForm } from "./SetPasswordForm";
import styles from "../auth.module.css";

export const metadata: Metadata = {
  title: "Establece tu contraseña",
  robots: {
    index: false,
    follow: false,
  },
  referrer: "no-referrer",
};

export default function PasswordSetPage() {
  return (
    <>
      <span className={styles.topIcon}>
        <Icon name="lock" size={18} />
      </span>

      <div className={styles.heading}>
        <h1 className={styles.title}>Establece tu contraseña</h1>
        <p className={styles.subtitle}>
          Elige una contraseña para empezar a usar tu cuenta.
        </p>
      </div>

      <Suspense fallback={<p className={styles.hint}>Cargando…</p>}>
        <SetPasswordForm />
      </Suspense>
    </>
  );
}
