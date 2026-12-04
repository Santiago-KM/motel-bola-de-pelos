# Verificación de Equipo 2 Pollo Asado

Actualización: 3 de diciembre de 2026, America/Mexico_City.

## Pruebas de la migración

- `npm test`: 13 pruebas aprobadas de precios, descuentos, traslapes, validaciones HTTP, rechazo de tokens falsos y preflight CORS.
- `npm run typecheck`: sin errores.
- `npm run build`: exportación web correcta y generación de service worker Workbox, manifest e iconos.
- `npm run test:integration`: aprobado contra **Supabase remoto**, con login real, ocho habitaciones, cotización, descuento grupal y dos reservas simultáneas para un mismo periodo: una creada (201) y otra rechazada (409).
- Se comprobaron acceso por propiedad (403), rol del panel (403/200), confirmación y cancelación; las reservas grupales requieren verificación y las cotizaciones del personal usan el perfil del cliente dueño.
- Los registros de la prueba se eliminan al finalizar.
- La publicación de GitHub Actions terminó correctamente. Se abrió la URL pública y se verificaron Home, el catálogo de ocho habitaciones y el login de Cliente Demo desde el navegador.
- La exportación final de Android e iOS generó ambos bundles Hermes correctamente, incluidos los módulos de cámara y notificaciones. No se generaron binarios firmados.

## Datos y seguridad

PostgreSQL y Auth de Supabase sustituyen MySQL y JWT propios. RLS está habilitado, el acceso directo de roles públicos está revocado y los RPC están restringidos a service_role. Las cuentas normales nunca reciben permisos administrativos desde metadatos.

El asesor de Supabase informa RLS sin políticas en cinco tablas: es deliberado para negar acceso directo y usar la API autorizada. También informa que la protección de contraseñas filtradas de Auth no está habilitada. Esta configuración se administra en el proyecto y debe revisarse antes de usar datos reales: [guía de contraseñas de Supabase](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

Las credenciales del personal y los entregables con matrículas permanecen fuera del repositorio público. Las cuentas cliente/docente/estudiante compartidas solo sirven para demostración.

## Alcance de la comprobación

La cámara y las notificaciones se implementaron con solicitud de permiso iniciada por el usuario. Requieren comprobación en un teléfono y navegador compatibles; no se afirma haber capturado imágenes de un dispositivo físico ni haber aceptado permisos del usuario.

La instalación PWA, el modo offline en un teléfono y la grabación de los MP4 individuales se deben evidenciar durante la presentación. No se atribuye una puntuación Lighthouse no medida. Los datos de diagnóstico del reporte académico son simulados, identificados como tales.
