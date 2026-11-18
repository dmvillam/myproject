import type { Metadata } from "next";
import styles from "./demo.module.css";

export const metadata: Metadata = {
  title: "Réplica · Admindek Analytics Dashboard",
};

export default function DemoIndexPage() {
  return (
    <iframe
      className={styles.frame}
      src="/demo-site/index.html"
      title="Réplica del Analytics Dashboard de Admindek"
    />
  );
}
