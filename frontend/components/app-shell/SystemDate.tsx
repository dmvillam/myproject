"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";

const formatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function toLocalIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

export function SystemDate() {
  const hydrated = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );
  const now = hydrated ? new Date() : null;

  return (
    <span className="app-date">
      <Icon name="calendar" size={15} />
      <time dateTime={now ? toLocalIsoDate(now) : undefined}>
        {now ? formatter.format(now).replace(/\.$/, "") : ""}
      </time>
    </span>
  );
}
