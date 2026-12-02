import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import styles from "../auth.module.css";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ForgotPasswordPage() {
  return (
    <>
      <span className={styles.topIcon}>
        <Icon name="mail" size={18} />
      </span>

      <div className={styles.heading}>
        <h1 className={styles.title}>Recupera tu contraseña</h1>
        <p className={styles.subtitle}>
          Te enviaremos un enlace para crear una nueva.
        </p>
      </div>

      <ForgotPasswordForm />
    </>
  );
}
