import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";
import { ResetPasswordForm } from "./ResetPasswordForm";
import styles from "../auth.module.css";

export const metadata: Metadata = {
  title: "Restablecer contraseña",
  robots: {
    index: false,
    follow: false,
  },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <>
      <span className={styles.topIcon}>
        <Icon name="lock" size={18} />
      </span>

      <div className={styles.heading}>
        <h1 className={styles.title}>Nueva contraseña</h1>
        <p className={styles.subtitle}>
          Elige una contraseña segura para tu cuenta.
        </p>
      </div>

      <Suspense fallback={<p className={styles.hint}>Cargando…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
