import Link from "next/link";

export function AccessDeniedPanel() {
  return (
    <section
      className="access-denied"
      aria-labelledby="access-denied-title"
    >
      <h1 id="access-denied-title">No tienes acceso a esta sección</h1>
      <p>Tu rol no incluye el permiso Visible para este módulo.</p>
      <Link className="button button-action" href="/">
        Volver al inicio
      </Link>
    </section>
  );
}
