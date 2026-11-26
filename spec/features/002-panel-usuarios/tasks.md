# Tareas · 002 Panel, navegación y usuarios

> **Estado:** definida. Nada implementado. Solo se escriben `spec.md`, `plan.md` y `tasks.md`.

## 1. Aprobaciones y decisiones

- [x] Aprobar la numeración 002 y mover el cierre de sesión a 003.
- [x] Aprobar datos simulados en el frontend, sin endpoint de usuarios.
- [x] Aprobar tres controles por fila: ver, borrar y checkbox.
- [x] Aprobar el usuario real de la sesión en la barra superior.
- [x] Aprobar marca configurable con nombre obligatorio, submensaje y URL de logo opcionales.
- [x] Decidido a partir del prompt: ocultar por completo la barra lateral en escritorio (sin modo de iconos).

## 2. Rutas y estructura

- [ ] Crear `frontend/app/(app)/old/page.tsx` y mover el contenido actual de `(app)/page.tsx`.
- [ ] Añadir metadatos propios a `/old` («Panel anterior · Referencia»).
- [ ] Verificar que `/old` conserva `Sidebar`, `Topbar`, gráficos y datos de demostración.
- [ ] Crear `frontend/app/(app)/(shell)/layout.tsx` con `AppShell`; el `AuthGuard` se hereda de `(app)/layout.tsx` y no se duplica.
- [ ] Crear `frontend/app/(app)/(shell)/page.tsx` (bienvenida).
- [ ] Crear `frontend/app/(app)/(shell)/users/page.tsx`.
- [ ] Confirmar que `/`, `/users` y `/old` resuelven sin conflictos y siguen protegidas.
- [ ] Comprobar que `/login` y `/demo` no cambian.

## 3. Marca y configuración

- [ ] Añadir `NEXT_PUBLIC_BRAND_NAME`, `NEXT_PUBLIC_BRAND_TAGLINE` y `NEXT_PUBLIC_BRAND_LOGO_URL` a `frontend/.env.example`.
- [ ] Añadir los valores locales a `frontend/.env.local` (sin versionar).
- [ ] Extender `frontend/config/env.ts` con `readText`, `readLogoUrl` y `env.brand`.
- [ ] Fallar el build si falta `NEXT_PUBLIC_BRAND_NAME`.
- [ ] Fallar el build si el logo no es `http(s)` ni una ruta que empiece por `/`.
- [ ] Implementar `Brand` con logo remoto o marca SVG interna.
- [ ] Añadir `alt="Logo de {nombre}"` al logo.
- [ ] Ocultar el submensaje cuando esté vacío.

## 4. Sesión compartida

- [ ] Crear `frontend/lib/session.tsx` con `SessionProvider` y `useSession`.
- [ ] Adaptar `AuthGuard` para envolver el contenido autorizado con el provider.
- [ ] Mantener intactos los estados de comprobación, error, reintento y redirección.
- [ ] Confirmar que no se añade ninguna petición nueva a la API.

## 5. Shell

- [ ] Crear `AppShell` con estado de colapso en escritorio y apertura en móvil.
- [ ] Crear `AppSidebar` con `Brand` y las dos entradas de navegación.
- [ ] Confirmar que la barra lateral no tiene submenús ni una tercera entrada.
- [ ] Marcar la entrada activa con `usePathname()` y `aria-current="page"`.
- [ ] Aplicar `is-collapsed` para ocultar la barra lateral en escritorio.
- [ ] Aplicar `nav-open` para el panel deslizante móvil.
- [ ] Añadir fondo oscurecido con botón accesible para cerrar.
- [ ] Gestionar Escape, clic en el fondo y cierre al navegar.
- [ ] Mover el foco al primer enlace al abrir y devolverlo al botón al cerrar.
- [ ] Evitar que los enlaces del panel cerrado sean enfocables.
- [ ] Comprobar en un móvil en vertical que la barra está oculta por defecto y se despliega de izquierda a derecha.

## 6. Barra superior

- [ ] Crear `AppTopbar` con el botón de menú a la izquierda.
- [ ] Añadir `aria-expanded` y `aria-controls` al botón de menú.
- [ ] Implementar `SystemDate` con `Intl.DateTimeFormat("es-ES")`.
- [ ] Formatear la fecha como `26 nov 2026` y quitar el punto final del mes.
- [ ] Calcular la fecha en el cliente tras montar, sin desajuste de hidratación.
- [ ] Implementar `ThemeToggle` con `data-theme` y `localStorage["northstar:theme"]`.
- [ ] Exponer el estado del tema con `aria-pressed`.
- [ ] Implementar `NotificationsMenu` con panel vacío «No tienes notificaciones.».
- [ ] Implementar `UserMenu` con iniciales, nombre, rol, correo, Perfil, Configuración y Cerrar sesión.
- [ ] Cerrar los desplegables con Escape y con clic fuera, devolviendo el foco.
- [ ] Añadir los iconos que falten a `Icon.tsx`: `trash`, `logout`, `close`, `user`.
- [ ] Replicar medidas, tipografías y separadores del grupo derecho de `/old`.
- [ ] Comprobar que el avatar queda centrado verticalmente respecto al nombre y el rol.
- [ ] No añadir buscador ni paleta de comandos.

## 7. Vista `/`

- [ ] Crear el encabezado «Bienvenido a {nombre de la compañía}».
- [ ] Añadir una línea de apoyo neutra.
- [ ] No incluir tarjetas, métricas ni gráficos.
- [ ] Confirmar que el resto del cuerpo queda vacío.

## 8. Referencia `/old`

- [ ] Confirmar que el dashboard anterior se ve igual que antes del cambio.
- [ ] Confirmar que no aparece en la navegación nueva.
- [ ] Confirmar que sigue requiriendo sesión.
- [ ] Dejar claro en el código que es una referencia congelada.

## 9. Usuarios: datos

- [ ] Crear `frontend/data/users.ts` con el tipo `DirectoryUser`.
- [ ] Incluir cuatro usuarios ficticios con el administrador local como primero.
- [ ] Usar fechas ISO 8601 en `createdAt` y `updatedAt`.
- [ ] No incluir contraseñas, tokens ni campos sensibles.

## 10. Usuarios: tabla y selección

- [ ] Crear `UsersTable` con estado local a partir del mock.
- [ ] Añadir encabezado, contador y `caption` accesible.
- [ ] Definir columnas: selección, nombre, correo, estado, alta y acciones.
- [ ] Envolver la tabla en un contenedor `role="region"` con `tabindex="0"` y nombre accesible.
- [ ] Usar `th` con `scope` y `<time dateTime>` para las fechas.
- [ ] Mostrar insignias «Verificado» y «Pendiente».
- [ ] Añadir checkbox por fila con etiqueta accesible.
- [ ] Añadir checkbox global que selecciona y deselecciona todo.
- [ ] Aplicar `indeterminate` por propiedad DOM cuando la selección es parcial.
- [ ] Garantizar área de clic de 44 × 44 px en los checkboxes.
- [ ] Renderizar el botón «borrar» deshabilitado y con etiqueta que indique que no está disponible.
- [ ] Confirmar que el borrado no modifica filas ni pide confirmación.

## 11. Usuarios: edición en línea

- [ ] Convertir nombre y correo en celdas activables con doble clic y con teclado.
- [ ] Mostrar un `<input>` con el valor actual al activar la edición.
- [ ] Enfocar el campo automáticamente y etiquetarlo.
- [ ] Conservar el valor en el estado local con Enter o al perder el foco.
- [ ] Descartar con Escape.
- [ ] Anunciar el resultado en una región `aria-live="polite"`.
- [ ] Mantener el resto de campos como no editables.
- [ ] Confirmar que recargar restaura el mock.

## 12. Usuarios: modal de detalle

- [ ] Crear `UserDetailDialog` con `<dialog>` nativo.
- [ ] Abrir con `showModal()` desde una ref al pulsar «ver».
- [ ] Nombrar el diálogo con `aria-labelledby`.
- [ ] Mostrar ID, nombre, correo, estado, alta y última actualización.
- [ ] Cerrar con Escape y con un botón «Cerrar» (`method="dialog"`).
- [ ] Poner `autofocus` en el botón de cierre.
- [ ] No añadir `role="dialog"`, `aria-modal` ni trampa de foco manual.
- [ ] Aplicar `overscroll-behavior: contain` a `dialog:modal` y `::backdrop`.
- [ ] Verificar que el foco vuelve al icono «ver».

## 13. Estilos y responsive

- [ ] Añadir los bloques de clases nuevos a `frontend/app/globals.css`.
- [ ] Usar solo tokens; añadir en ambos temas cualquier token nuevo.
- [ ] Implementar el layout de escritorio con la barra lateral visible.
- [ ] Implementar el panel móvil deslizante a 1024 px o menos.
- [ ] Simplificar la barra superior a 1280 px y ocultar la fecha a 760 px.
- [ ] Convertir la tabla en tarjetas apiladas a 760 px con etiquetas.
- [ ] Ocultar `thead` del layout y de lectores de pantalla en el modo apilado.
- [ ] Comprobar 1440, 1024, 760 y 390 px sin scroll horizontal.
- [ ] Revisar tema claro y oscuro en `/`, `/users` y `/old`.
- [ ] Respetar `prefers-reduced-motion`.

## 14. Accesibilidad

- [ ] Revisar orden de tabulación en las tres vistas.
- [ ] Verificar foco visible en botones, enlaces, celdas, checkboxes y modal.
- [ ] Verificar contraste de texto e indicadores de foco.
- [ ] Comprobar que Escape cierra menús, panel móvil y modal.
- [ ] Comprobar que los desplegables y el modal devuelven el foco.
- [ ] Revisar con lector de pantalla la tabla, el estado indeterminado y el modal.
- [ ] Comprobar que los iconos sin texto tienen nombre accesible.

## 15. Verificación manual

- [ ] Abrir `/` y comprobar la marca y las dos entradas.
- [ ] Abrir `/users` y comprobar los cuatro usuarios.
- [ ] Abrir `/old` y comparar con el dashboard anterior.
- [ ] Cambiar las tres variables de marca, reconstruir y comprobar el resultado.
- [ ] Ocultar y mostrar la barra lateral en escritorio.
- [ ] Abrir y cerrar la barra lateral en móvil con botón, fondo y Escape.
- [ ] Comprobar nombre, correo, rol e iniciales del usuario de la sesión.
- [ ] Abrir y cerrar el menú de usuario y el de notificaciones.
- [ ] Alternar tema, recargar y comprobar la persistencia.
- [ ] Comprobar la fecha del sistema en dos zonas horarias distintas.
- [ ] Abrir el modal desde «ver» y revisar todos los campos.
- [ ] Editar nombre y correo, confirmar, cancelar con Escape y recargar.
- [ ] Seleccionar filas y comprobar el estado indeterminado.
- [ ] Pulsar «borrar» y confirmar que no ocurre nada.
- [ ] Revisar DevTools: la única llamada a la API es `GET /api/v1/me`.

## 16. Checks finales y documentación

- [ ] `npm run lint`.
- [ ] `npm run typecheck`.
- [ ] `npm run build` con Node 22 LTS.
- [ ] Confirmar que no se añadieron dependencias.
- [ ] Confirmar que `backend/` no tiene cambios.
- [ ] Actualizar `spec/constitution/roadmap.md` al implementar la feature.
- [ ] Actualizar `spec/README.md` con el estado de la feature.
- [ ] Documentar las nuevas variables de entorno en `README.md`.
