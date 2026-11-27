const dateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/**
 * Formatea una fecha ISO 8601 como `26 nov 2026`. Usa UTC para que el
 * resultado coincida en servidor y cliente.
 */
export function formatDate(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return dateFormatter.format(date).replace(/\.$/, "");
}
