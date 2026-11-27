import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { env } from "@/config/env";

export function Brand() {
  const { name, tagline, logoUrl } = env.brand;

  return (
    <Link className="app-brand" href="/" aria-label={`${name}, ir al panel`}>
      {logoUrl ? (
        <Image
          className="app-brand-logo"
          src={logoUrl}
          alt={`Logo de ${name}`}
          width={38}
          height={38}
          unoptimized
        />
      ) : (
        <span className="app-brand-mark" aria-hidden="true">
          <Icon name="brandMark" size={22} />
        </span>
      )}

      <span className="app-brand-copy">
        <strong>{name}</strong>
        {tagline ? <small>{tagline}</small> : null}
      </span>
    </Link>
  );
}
