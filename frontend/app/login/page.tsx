import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { LoginForm } from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Iniciar sesión · Northstar",
  description:
    "Accede al panel de administración con tu correo y contraseña.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginPage() {
  return (
    <main className={styles.sky}>
      <span className={styles.brand}>
        <span className={styles.brandMark}>
          <Icon name="brandMark" size={15} />
        </span>
        Northstar
      </span>

      <div className={styles.card}>
        <span className={styles.topIcon}>
          <Icon name="loginArrow" size={18} />
        </span>

        <div className={styles.heading}>
          <h1 className={styles.title}>Accede al panel</h1>
          <p className={styles.subtitle}>
            Gestiona empresas, inventario y operaciones desde un solo lugar.
          </p>
        </div>

        <LoginForm />
      </div>
    </main>
  );
}
