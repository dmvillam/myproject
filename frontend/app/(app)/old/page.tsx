import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Icon } from "@/components/Icon";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { Donut } from "@/components/charts/Donut";
import { ForecastChart } from "@/components/charts/ForecastChart";
import { Sparkline } from "@/components/charts/Sparkline";
import { TrafficChart } from "@/components/charts/TrafficChart";
import {
  activities,
  channels,
  devices,
  forecast,
  goals,
  kpis,
  regions,
  traffic,
} from "@/data/dashboard";

export const metadata: Metadata = {
  title: { absolute: "Panel anterior · Referencia" },
};

export default function OldDashboardPage() {
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Sidebar />

      <div className="shell">
        <Topbar />

        <main className="content" id="contenido">
          <div className="page-heading">
            <div>
              <nav className="breadcrumbs" aria-label="Miga de pan">
                <a href="#resumen">Panel</a>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Analítica</span>
              </nav>
              <h1>Analítica de producto</h1>
              <p className="page-sub">
                <span className="pulse-dot" aria-hidden="true" />
                Actualizado hace 4 minutos · 1–30 nov 2026
              </p>
            </div>

            <div className="page-actions">
              <span className="period-note">Comparado con 1–31 oct</span>
              <a className="button button-primary" href="#rendimiento">
                <Icon name="file" size={16} />
                Ver informe de canales
              </a>
            </div>
          </div>

          <section className="kpi-grid" aria-label="Indicadores clave del periodo">
            {kpis.map((kpi) => (
              <article className={`kpi${kpi.featured ? " kpi-featured" : ""}`} key={kpi.label}>
                <div className="kpi-top">
                  <h2>{kpi.label}</h2>
                  <span className={`delta ${kpi.trend === "up" ? "is-up" : "is-down"}`}>
                    <Icon name={kpi.trend === "up" ? "arrowUp" : "arrowDown"} size={13} />
                    {kpi.delta}
                  </span>
                </div>
                <p className="kpi-value">{kpi.value}</p>
                <div className="kpi-bottom">
                  <p className="kpi-note">{kpi.note}</p>
                  <Sparkline points={kpi.points} label={`Tendencia de ${kpi.label.toLowerCase()}`} />
                </div>
              </article>
            ))}
          </section>

          <div className="dashboard-grid">
            <section className="card span-8" aria-labelledby="traffic-title">
              <header className="card-head">
                <div>
                  <h2 id="traffic-title">Tráfico en tiempo real</h2>
                  <p>Sesiones por hora durante las últimas 24 horas</p>
                </div>
                <span className="live-badge">
                  <span className="live-dot" aria-hidden="true" />
                  En vivo
                </span>
              </header>

              <div className="card-body">
                <div className="mini-stats">
                  <div className="mini-stat">
                    <span className="stat-icon" aria-hidden="true">
                      <Icon name="users" size={18} />
                    </span>
                    <div>
                      <small>Sesiones</small>
                      <strong>47.829</strong>
                    </div>
                  </div>
                  <div className="mini-stat">
                    <span className="stat-icon is-muted" aria-hidden="true">
                      <Icon name="activity" size={18} />
                    </span>
                    <div>
                      <small>Páginas vistas</small>
                      <strong>186.247</strong>
                    </div>
                  </div>
                </div>

                <TrafficChart
                  current={traffic.current}
                  previous={traffic.previous}
                  labels={traffic.labels}
                />

                <div className="chart-legend">
                  <span>
                    <i className="legend-line is-current" aria-hidden="true" />
                    Periodo actual
                  </span>
                  <span>
                    <i className="legend-line is-previous" aria-hidden="true" />
                    Periodo anterior
                  </span>
                  <em>Pico: 2.520 sesiones a las 15:00</em>
                </div>
              </div>
            </section>

            <section className="card span-4" aria-labelledby="device-title">
              <header className="card-head">
                <div>
                  <h2 id="device-title">Dispositivos</h2>
                  <p>Distribución de las sesiones</p>
                </div>
                <button className="icon-button icon-button-quiet" type="button" aria-label="Opciones de dispositivos">
                  <Icon name="more" size={18} />
                </button>
              </header>

              <div className="card-body">
                <div className="donut-wrap">
                  <Donut
                    segments={devices.map((device) => ({
                      label: device.label,
                      share: device.share,
                      tone: device.tone,
                    }))}
                    total="128k"
                    caption="sesiones"
                  />
                </div>

                <ul className="device-list">
                  {devices.map((device) => (
                    <li key={device.label}>
                      <span className="device-icon" style={{ color: device.tone }} aria-hidden="true">
                        <Icon name={device.icon} size={17} />
                      </span>
                      <span className="device-name">{device.label}</span>
                      <span className="device-share">
                        {device.share.toLocaleString("es-ES")} %
                      </span>
                      <span className="progress" aria-hidden="true">
                        <span
                          style={{
                            width: `${device.share}%`,
                            background: device.tone,
                          }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="card-footnote">Sesiones únicas · 1–30 nov 2026</p>
              </div>
            </section>

            <section className="card span-8" aria-labelledby="forecast-title">
              <header className="card-head">
                <div>
                  <h2 id="forecast-title">Ingresos y previsión</h2>
                  <p>Ingresos mensuales frente al objetivo anual</p>
                </div>
                <ul className="chart-legend is-compact" aria-label="Series del gráfico">
                  <li>
                    <i className="legend-line is-current" aria-hidden="true" />
                    Real
                  </li>
                  <li>
                    <i className="legend-line is-projected" aria-hidden="true" />
                    Previsión
                  </li>
                  <li>
                    <i className="legend-line is-target" aria-hidden="true" />
                    Objetivo
                  </li>
                </ul>
              </header>

              <div className="card-body">
                <ForecastChart
                  months={forecast.months}
                  actual={forecast.actual}
                  projected={forecast.projected}
                  target={forecast.target}
                />
                <div className="metric-strip">
                  <div>
                    <small>Ingresos acumulados</small>
                    <strong>$8,4M</strong>
                  </div>
                  <div>
                    <small>Ticket medio</small>
                    <strong>$412</strong>
                  </div>
                  <div>
                    <small>Churn mensual</small>
                    <strong>1,8 %</strong>
                  </div>
                </div>
                <div className="forecast-callout">
                  <span className="callout-icon" aria-hidden="true">
                    <Icon name="bolt" size={16} />
                  </span>
                  <p>
                    <strong>La previsión supera el objetivo anual un 39 %.</strong> El crecimiento se
                    acelera desde junio.
                  </p>
                </div>
                <p className="chart-note">
                  <strong>$2,78M</strong> de cierre proyectado · <span className="positive">+18,4 %</span>{" "}
                  frente a 2025
                </p>
              </div>
            </section>

            <section className="card span-4" aria-labelledby="markets-title">
              <header className="card-head">
                <div>
                  <h2 id="markets-title">Mercados principales</h2>
                  <p>Ingresos atribuidos por región</p>
                </div>
              </header>

              <div className="card-body">
                <ul className="region-list">
                  {regions.map((region) => (
                    <li key={region.name}>
                      <div className="region-top">
                        <span>{region.name}</span>
                        <strong>{region.revenue}</strong>
                      </div>
                      <span className="progress" aria-hidden="true">
                        <span
                          style={{
                            width: `${region.share}%`,
                            background: region.tone,
                          }}
                        />
                      </span>
                      <div className="region-meta">
                        <small>{region.share} % de los ingresos</small>
                        <span className={`delta ${region.trend === "up" ? "is-up" : "is-down"}`}>
                          <Icon
                            name={region.trend === "up" ? "arrowUp" : "arrowDown"}
                            size={12}
                          />
                          {region.delta}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="card-divider" />

                <h3 className="subhead">Objetivos del año</h3>
                <div className="goal-list">
                  {goals.map((goal) => (
                    <div className="goal" key={goal.label}>
                      <div className="goal-top">
                        <span>{goal.label}</span>
                        <strong>{goal.value} %</strong>
                      </div>
                      <span className="progress" aria-hidden="true">
                        <span style={{ width: `${goal.value}%` }} />
                      </span>
                      <small>{goal.detail}</small>
                    </div>
                  ))}
                </div>
                <p className="card-footnote">Datos consolidados a 30 nov 2026 · USD</p>
              </div>
            </section>

            <section className="card span-8 table-card" id="rendimiento" aria-labelledby="channels-title">
              <header className="card-head">
                <div>
                  <h2 id="channels-title">Rendimiento por canal</h2>
                  <p>Sesiones, conversión e ingresos atribuidos</p>
                </div>
                <a className="text-link" href="#rendimiento">
                  Ver todo
                  <Icon name="arrowUpRight" size={15} />
                </a>
              </header>

              <div className="table-scroll">
                <table>
                  <caption className="sr-only">
                    Rendimiento de los canales de adquisición en el periodo seleccionado
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Canal</th>
                      <th scope="col">Sesiones</th>
                      <th scope="col">Conversión</th>
                      <th scope="col">Ingresos</th>
                      <th scope="col">Variación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {channels.map((channel) => (
                      <tr key={channel.source}>
                        <th scope="row">{channel.source}</th>
                        <td className="num">{channel.sessions}</td>
                        <td className="num">{channel.conversion}</td>
                        <td className="num">{channel.revenue}</td>
                        <td>
                          <span className={`delta ${channel.trend === "up" ? "is-up" : "is-down"}`}>
                            <Icon
                              name={channel.trend === "up" ? "arrowUp" : "arrowDown"}
                              size={12}
                            />
                            {channel.delta}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="table-foot">
                <span>Total del periodo</span>
                <span>
                  <strong>45.125</strong> sesiones · <strong>$367.120</strong> ingresos
                </span>
              </div>
            </section>

            <section className="card span-4" id="actividad" aria-labelledby="activity-title">
              <header className="card-head">
                <div>
                  <h2 id="activity-title">Actividad reciente</h2>
                  <p>Eventos del workspace en vivo</p>
                </div>
                <span className="live-badge">
                  <span className="live-dot" aria-hidden="true" />
                  Live
                </span>
              </header>

              <div className="card-body">
                <ul className="activity-list">
                  {activities.map((activity) => (
                    <li key={activity.title}>
                      <span
                        className="activity-dot"
                        style={{ "--dot": activity.tone } as CSSProperties}
                        aria-hidden="true"
                      />
                      <div>
                        <strong>{activity.title}</strong>
                        <p>{activity.detail}</p>
                        <small>{activity.time}</small>
                      </div>
                    </li>
                  ))}
                </ul>

                <a className="text-link activity-link" href="#actividad">
                  Ver toda la actividad
                  <Icon name="arrowUpRight" size={15} />
                </a>
              </div>
            </section>
          </div>

          <footer className="page-footer" id="estado">
            <p>© 2026 Northstar Analytics · Datos de demostración</p>
            <nav aria-label="Enlaces del pie">
              <a href="#documentacion">Documentación</a>
              <a href="#estado">Estado</a>
              <a href="#privacidad">Privacidad</a>
            </nav>
          </footer>
        </main>
      </div>
    </>
  );
}
