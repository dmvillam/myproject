import { readdir } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import styles from "../demo.module.css";

type Props = {
  params: Promise<{ slug: string[] }>;
};

export const dynamicParams = false;

async function listPages(dir: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...(await listPages(path.join(dir, entry.name), rel)));
    } else if (entry.name.endsWith(".html") && rel !== "index.html") {
      files.push(rel.replace(/\.html$/, ""));
    }
  }

  return files;
}

export async function generateStaticParams() {
  const pages = await listPages(path.join(process.cwd(), "public", "demo-site"));
  return pages.map((page) => ({ slug: page.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Réplica · ${slug.join(" / ")} · Admindek` };
}

export default async function DemoSitePage({ params }: Props) {
  const { slug } = await params;
  const page = slug.map(encodeURIComponent).join("/");

  return (
    <iframe
      className={styles.frame}
      src={`/demo-site/${page}.html`}
      title={`Réplica de la página ${slug.join(" / ")} del template Admindek`}
    />
  );
}
