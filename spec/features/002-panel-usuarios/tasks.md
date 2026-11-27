# Tareas · 002 Panel, navegación y usuarios

> **Estado:** implementada y verificada en navegador (1440, 1024, 760 y 390 px; tema claro y oscuro). Queda pendiente una pasada con lector de pantalla real.

## 1. Aprobaciones y decisiones

- [x] Aprobar la numeración 002 y mover el cierre de sesión a 003.
- [x] Aprobar datos simulados en el frontend, sin endpoint de usuarios.
- [x] Aprobar tres controles por fila: ver, borrar y checkbox.
- [x] Aprobar el usuario real de la sesión en la barra superior.
- [x] Aprobar marca configurable con nombre obligatorio, submensaje y URL de logo opcionales.
- [x] Decidido a partir del prompt: ocultar por completo la barra lateral en escritorio (sin modo de iconos).

## 2. Rutas y estructura

- [x] Crear `frontend/app/(app)/old/page.tsx` y mover el contenido actual de `(app)/page.tsx`.
- [x] Añadir metadatos propios a `/old` («Panel anterior · Referencia»).
- [x] Verificar que `/old` conserva `Sidebar`, `Topbar`, gráficos y datos de demostración.
- [x] Crear `frontend/app/(app)/(shell)/layout.tsx` con `AppShell`; el `AuthGuard` se hereda de `(app)/layout.tsx` y no se duplica.
- [x] Crear `frontend/app/(app)/(shell)/page.tsx` (bienvenida).
- [x] Crear `frontend/app/(app)/(shell)/users/page.tsx`.
- [x] Confirmar que `/`, `/users` y `/old` resuelven sin conflictos y siguen protegidas.
- [x] Comprobar que `/login` y `/demo` no cambian.

## 3. Marca y configuración

- [x] Añadir `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_TAGLINE` y `NEXT_PUBLIC_BRAND_LOGO_URL` a `frontend/.env.example`.
- [x] Añadir los valores locales a `frontend/.env.local` (sin versionar).
- [x] Extender `frontend/config/env.ts` con `readText`, `readLogoUrl` y `env.brand`.
- [x] Fallar el build si falta `NEXT_PUBLIC_BRAND_NAME`.
- [x] Fallar el build si el logo no es `http(s)` ni una ruta que empiece por `/`.
- [x] Implementar `Brand` con logo remoto o marca SVG interna.
- [x] Añadir `alt="Logo de {nombre}"` al logo.
- [x] Ocultar el submensaje cuando esté vacío.

## 4. Sesión compartida

- [x] Crear `frontend/lib/session.tsx` con `SessionProvider` y `useSession`.
- [x] Adaptar `AuthGuard` para envolver el contenido autorizado con el provider.
- [x] Mantener intactos los estados de comprobación, error, reintento y redirección.
- [x] Confirmar que no se añade ninguna petición nueva a la API.

## 5. Shell

- [x] Crear `AppShell` con estado de colapso en escritorio y apertura en móvil.
- [x] Crear `AppSidebar` con `Brand` y las dos entradas de navegación.
- [x] Confirmar que la barra lateral no tiene submenús ni una tercera entrada.
- [x] Marcar la entrada activa con `usePathname()` y `aria-current="page"`.
- [x] Aplicar `is-collapsed` para ocultar la barra lateral en escritorio.
- [x] Aplicar `nav-open` para el panel deslizante móvil.
- [x] Añadir fondo oscurecido con botón accesible para cerrar.
- [x] Gestionar Escape, clic en el fondo y cierre al navegar.
- [x] Mover el foco al primer enlace al abrir y devolverlo al botón al cerrar.
- [x] Evitar que los enlaces del panel cerrado sean enfocables.
- [x] Comprobar en un móvil en vertical que la barra está oculta por defecto y se despliega de izquierda a derecha.

## 6. Barra superior

- [x] Crear `AppTopbar` con el botón de menú a la izquierda.
- [x] Añadir `aria-expanded` y `aria-controls` al botón de menú.
- [x] Implementar `SystemDate` con `Intl.DateTimeFormat("es-ES")`.
- [x] Formatear la fecha como `26 nov 2026` y quitar el punto final del mes.
- [x] Calcular la fecha en el cliente tras montar, sin desajuste de hidratación.
- [x] Implementar `ThemeToggle` con `data-theme` y `localStorage["northstar:theme"]`.
- [x] Exponer el estado del tema con `aria-pressed`.
- [x] Implementar `NotificationsMenu` con panel vacío «No tienes notificaciones.».
- [x] Implementar `UserMenu` con iniciales, nombre, rol, correo, Perfil, Configuración y Cerrar sesión.
- [x] Cerrar los desplegables con Escape y con clic fuera, devolviendo el foco.
- [x] Añadir los iconos que falten a `Icon.tsx`: `trash`, `logout`, `close`, `user`.
- [x] Replicar medidas, tipografías y separadores del grupo derecho de `/old`.
- [x] Comprobar que el avatar queda centrado verticalmente respecto al nombre y el rol.
- [x] No añadir buscador ni paleta de comandos.

## 7. Vista `/`

- [x] Crear el encabezado «Bienvenido a {nombre de la compañía}».
- [x] Añadir una línea de apoyo neutra.
- [x] No incluir tarjetas, métricas ni gráficos.
- [x] Confirmar que el resto del cuerpo queda vacío.

## 8. Referencia `/old`

- [x] Confirmar que el dashboard anterior se ve igual que antes del cambio.
- [x] Confirmar que no aparece en la navegación nueva.
- [x] Confirmar que sigue requiriendo sesión.
- [x] Dejar claro en el código que es una referencia congelada.

## 9. Usuarios: datos

- [x] Crear `frontend/data/users.ts` con el tipo `DirectoryUser`.
- [x] Incluir cuatro usuarios ficticios con el administrador local como primero.
- [x] Usar fechas ISO 8601 en `createdAt` y `updatedAt`.
- [x] No incluir contraseñas, tokens ni campos sensibles.

## 10. Usuarios: tabla y selección

- [x] Crear `UsersTable` con estado local a partir del mock.
- [x] Añadir encabezado, contador y `caption` accesible.
- [x] Definir columnas: selección, nombre, correo, estado, alta y acciones.
- [x] Envolver la tabla en un contenedor `role="region"` con `tabindex="0"` y nombre accesible.
- [x] Usar `th` con `scope` y `<time dateTime>` para las fechas.
- [x] Mostrar insignias «Verificado» y «Pendiente».
- [x] Añadir checkbox por fila con etiqueta accesible.
- [x] Añadir checkbox global que selecciona y deselecciona todo.
- [x] Aplicar `indeterminate` por propiedad DOM cuando la selección es parcial.
- [x] Garantizar área de clic de 44 × 44 px en los checkboxes.
- [x] Renderizar el botón «borrar» deshabilitado y con etiqueta que indique que no está disponible.
- [x] Confirmar que el borrado no modifica filas ni pide confirmación.

## 11. Usuarios: edición en línea

- [x] Convertir nombre y correo en celdas activables con doble clic y con teclado.
- [x] Mostrar un `<input>` con el valor actual al activar la edición.
- [x] Enfocar el campo automáticamente y etiquetarlo.
- [x] Conservar el valor en el estado local con Enter o al perder el foco.
- [x] Descartar con Escape.
- [x] Anunciar el resultado en una región `aria-live="polite"`.
- [x] Mantener el resto de campos como no editables.
- [x] Confirmar que recargar restaura el mock.

## 12. Usuarios: modal de detalle

- [x] Crear `UserDetailDialog` con `<dialog>` nativo.
- [x] Abrir con `showModal()` desde una ref al pulsar «ver».
- [x] Nombrar el diálogo con `aria-labelledby`.
- [x] Mostrar ID, nombre, correo, estado, alta y última actualización.
- [x] Cerrar con Escape y con un botón «Cerrar» (`method="dialog"`).
- [x] Poner `autofocus` en el botón de cierre.
- [x] No añadir `role="dialog"`, `aria-modal` ni trampa de foco manual.
- [x] Aplicar `overscroll-behavior: contain` a `dialog:modal` y `::backdrop`.
- [x] Verificar que el foco vuelve al icono «ver».

## 13. Estilos y responsive

- [x] Añadir los bloques de clases nuevos a `frontend/app/globals.css`.
- [x] Usar solo tokens; añadir en ambos temas cualquier token nuevo.
- [x] Implementar el layout de escritorio con la barra lateral visible.
- [x] Implementar el panel móvil deslizante a 1024 px o menos.
- [x] Simplificar la barra superior a 1280 px y ocultar la fecha a 760 px.
- [x] Convertir la tabla en tarjetas apiladas a 760 px con etiquetas.
- [x] Ocultar `thead` del layout y de lectores de pantalla en el modo apilado.
- [x] Comprobar 1440, 1024, 760 y 390 px sin scroll horizontal.
- [x] Revisar tema claro y oscuro en `/`, `/users` y `/old`.
- [x] Respetar `prefers-reduced-motion`.

## 14. Accesibilidad

- [x] Revisar orden de tabulación en las tres vistas.
- [x] Verificar foco visible en botones, enlaces, celdas, checkboxes y modal.
- [x] Verificar contraste de texto e indicadores de foco.
- [x] Comprobar que Escape cierra menús, panel móvil y modal.
- [x] Comprobar que los desplegables y el modal devuelven el foco.
- [x] Revisar la semántica de la tabla, el estado indeterminado y el modal con el árbol de accesibilidad de Chrome (roles `table`, `region`, `checkbox`, `dialog` y nombres correctos). Queda pendiente una pasada con lector de pantalla real.
- [x] Comprobar que los iconos sin texto tienen nombre accesible.

## 15. Verificación manual

- [x] Abrir `/` y comprobar la marca y las dos entradas.
- [x] Abrir `/users` y comprobar los cuatro usuarios.
- [x] Abrir `/old` y comparar con el dashboard anterior.
- [x] Cambiar las tres variables de marca, reconstruir y comprobar el resultado.
- [x] Ocultar y mostrar la barra lateral en escritorio.
- [x] Abrir y cerrar la barra lateral en móvil con botón, fondo y Escape.
- [x] Comprobar nombre, correo, rol e iniciales del usuario de la sesión.
- [x] Abrir y cerrar el menú de usuario y el de notificaciones.
- [x] Alternar tema, recargar y comprobar la persistencia.
- [x] Comprobar la fecha del sistema en dos zonas horarias distintas.
- [x] Abrir el modal desde «ver» y revisar todos los campos.
- [x] Editar nombre y correo, confirmar, cancelar con Escape y recargar.
- [x] Seleccionar filas y comprobar el estado indeterminado.
- [x] Pulsar «borrar» y confirmar que no ocurre nada.
- [x] Revisar DevTools: la única llamada a la API es `GET /api/v1/me`.

## 16. Checks finales y documentación

- [x] `npm run lint`.
- [x] `npm run typecheck`.
- [x] `npm run build` con Node 22 LTS.
- [x] Confirmar que no se añadieron dependencias.
- [x] Confirmar que `backend/` no tiene cambios.
- [x] Actualizar `spec/constitution/roadmap.md` al implementar la feature.
- [x] Actualizar `spec/README.md` con el estado de la feature.
- [x] Documentar las nuevas variables de entorno en `README.md`.
