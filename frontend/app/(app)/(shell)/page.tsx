import { env } from "@/config/env";

export default function HomePage() {
  return (
    <section className="app-welcome" aria-labelledby="welcome-title">
      <h1 id="welcome-title">Bienvenido a {env.brand.name}</h1>
      <p>Usa el menú lateral para navegar por el panel.</p>
    </section>
  );
}
