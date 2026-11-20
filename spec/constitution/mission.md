# Misión

## Qué construimos

Un panel de administración para centralizar la gestión de empresas y su operación diaria: trabajadores, inventario, activos, cotizaciones y servicios de entrega. Sustituye el dashboard de analítica demostrativo por una aplicación operativa que consume una API REST propia.

Las piezas principales del producto son:

1. **Panel web (React + Next.js)** — interfaz de administración, navegación y formularios de cada módulo.
2. **API REST (Laravel)** — reglas de negocio, persistencia, validación y control de acceso.
3. **Módulos de dominio** — empresas y trabajadores, inventario y activos, cotizaciones y servicios de entrega, entre otros por definir.

## Para quién

- Personal administrativo que gestiona empresas, trabajadores y catálogos.
- Responsables de operaciones que controlan inventario, activos, cotizaciones y entregas.
- Gerencia o supervisión que necesita consultar el estado de la operación.

Los roles, permisos y el alcance exacto de cada perfil todavía están por definir.

## Principios

- **Una sola fuente de verdad** — los datos y las reglas de negocio viven en la API; el frontend no duplica lógica.
- **Spec antes que código** — cada módulo se define con alcance, contrato y criterios de aceptación antes de implementarse.
- **Operación clara** — flujos directos, estados visibles y errores que indiquen qué hacer a continuación.
- **Accesibilidad y consistencia** — la misma calidad semántica y visual en tema claro, oscuro y pantallas pequeñas.
- **Seguridad por diseño** — permisos y datos sensibles se definen antes de exponer endpoints.

## Qué NO es

- No es el dashboard de analítica de demostración ni una réplica del template de referencia.
- No es un sitio público, una tienda ni una landing page.
- No es un ERP contable o fiscal completo; se limita a los módulos que se acuerden.
- No asume multiempresa ni aislamiento de datos por empresa hasta que se defina explícitamente.
- No es una aplicación móvil nativa; la interfaz es web y responsive.
