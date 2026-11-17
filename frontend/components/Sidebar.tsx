import { Icon } from "@/components/Icon";
import { navGroups } from "@/data/dashboard";

export function Sidebar() {
  return (
    <aside className="sidebar" id="navegacion">
      <a className="brand" href="#contenido" aria-label="Northstar Analytics, ir al contenido">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 32 32" fill="none">
            <path
              d="M16 2.5 19.6 12.4 29.5 16 19.6 19.6 16 29.5 12.4 19.6 2.5 16 12.4 12.4Z"
              fill="currentColor"
            />
            <circle cx="16" cy="16" r="2.4" fill="var(--sidebar)" />
          </svg>
        </span>
        <span className="brand-copy">
          <strong>Northstar</strong>
          <small>Analytics workspace</small>
        </span>
      </a>

      <nav className="sidebar-nav" aria-label="Navegación principal">
        {navGroups.map((group) => (
          <div className="nav-group" key={group.title}>
            <p className="nav-title">{group.title}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.label}>
                  <a
                    className={`nav-link${item.active ? " is-active" : ""}`}
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                  >
                    <Icon name={item.icon} size={18} />
                    <span>{item.label}</span>
                    {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="status-card">
          <div className="status-top">
            <span className="status-dot" aria-hidden="true" />
            <span>Sistemas operativos</span>
          </div>
          <p>
            Uptime <strong>99,98 %</strong> en los últimos 30 días.
          </p>
          <a href="#estado">
            Ver estado <Icon name="arrowUpRight" size={14} />
          </a>
        </div>

        <div className="account">
          <span className="avatar" aria-hidden="true">
            MD
          </span>
          <span className="account-copy">
            <strong>Mara Duarte</strong>
            <small>Analista principal</small>
          </span>
          <button className="icon-button icon-button-ghost" type="button" aria-label="Opciones de la cuenta">
            <Icon name="more" size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
