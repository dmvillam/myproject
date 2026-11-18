import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Sign in with email - Ebolt",
  description:
    "Página de inicio de sesión estática: acceso con email, contraseña o cuenta social.",
};

export default function LoginPage() {
  return (
    <main className={styles.sky}>
      <a className={styles.brand} href="#">
        <span className={styles.brandMark}>
          <Icon name="brandMark" size={15} />
        </span>
        Ebolt
      </a>

      <div className={styles.card}>
        <span className={styles.topIcon}>
          <Icon name="loginArrow" size={18} />
        </span>

        <div className={styles.heading}>
          <h1 className={styles.title}>Sign in with email</h1>
          <p className={styles.subtitle}>
            Make a new doc to bring your words, data, and teams together. For
            free
          </p>
        </div>

        <form>
          <div className={styles.field}>
            <Icon name="mail" size={15} className={styles.fieldIcon} />
            <input
              className={styles.input}
              type="email"
              name="email"
              placeholder="Email"
              aria-label="Email"
              autoComplete="email"
              required
            />
          </div>

          <div className={styles.field}>
            <Icon name="lock" size={15} className={styles.fieldIcon} />
            <input
              className={styles.input}
              type="password"
              name="password"
              id="password"
              placeholder="Password"
              aria-label="Password"
              autoComplete="current-password"
              required
            />
            <span className={styles.reveal} aria-hidden="true">
              <Icon name="eyeOff" size={16} />
            </span>
          </div>

          <div className={styles.options}>
            <div className={styles.check}>
              <input
                className={styles.checkbox}
                type="checkbox"
                id="remember"
                name="remember"
              />
              <label className={styles.checkLabel} htmlFor="remember">
                Keep me signed in
              </label>
            </div>
            <a className={styles.forgot} href="#">
              Forgot password?
            </a>
          </div>

          <button className={styles.submit} type="submit">
            Get Started
          </button>
        </form>

        <div className={styles.divider}>Or sign in with</div>

        <div className={styles.socials}>
          <div className={styles.socialCol}>
            <button
              className={styles.social}
              type="button"
              aria-label="Sign in with Google"
            >
              <Icon name="google" size={16} className={styles.google} />
            </button>
          </div>
          <div className={styles.socialCol}>
            <button
              className={styles.social}
              type="button"
              aria-label="Sign in with Facebook"
            >
              <Icon name="facebook" size={16} className={styles.facebook} />
            </button>
          </div>
          <div className={styles.socialCol}>
            <button
              className={styles.social}
              type="button"
              aria-label="Sign in with Apple"
            >
              <Icon name="apple" size={16} className={styles.apple} />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
