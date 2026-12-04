# Verificación de la entrega

Fecha: 1 de diciembre de 2026, America/Mexico_City.

## Compilación y tipos

- Dependencias instaladas y `package-lock.json` generado.
- `npm run typecheck`: correcto, sin errores TypeScript.
- `npm run build`: correcto. Expo exporta la aplicación web y Workbox precachea 19 archivos; manifest e iconos incluidos.
- `npm exec -w client -- expo export --platform android --platform ios --output-dir dist-native-check`: correcto. Se generaron bundles Hermes para Android e iOS; esta comprobación no sustituye probarlos en un teléfono.
- Se usa Expo SDK 58 con sus versiones de módulos nativos compatibles. Las excepciones de dependencias de build están declaradas en `overrides` en la raíz.

## Pruebas automatizadas

- `npm test`: 11 pruebas aprobadas (precios, descuentos, validación, traslapes, errores HTTP y acceso anónimo).
- `npm run test:integration`: aprobado contra MySQL 8 real en el contenedor del proyecto.
- La prueba integrada cubre login, ocho habitaciones, cotización general y grupal, dos peticiones concurrentes al mismo cuarto y periodo (201 y 409), propiedad de reservas, permisos del panel, confirmación y cancelación.
- También comprueba que recepción/administración cotizan con el perfil del dueño de la reserva y que una reserva grupal no puede confirmarse sin verificar acompañantes.
- Los registros creados por la prueba integrada se eliminan al terminar; los datos iniciales permanecen.
- La prueba integrada requiere API y MySQL iniciados, cuentas demo y las ocho habitaciones del seed. Se debe ejecutar únicamente en desarrollo.

## Revisión visual

Se abrió la versión compilada en localhost:4173. Se comprobaron inicio, formulario de acceso, login de administrador, panel con ocupación real y formulario de edición de habitación. La sesión de prueba se cerró después.

## Seguridad de dependencias

`npm audit`: cero vulnerabilidades al cerrar la verificación. El resultado completo se conserva en `npm-audit.json`. Esto corresponde al árbol y la base de avisos consultados durante la entrega.

## Límites

No se certifica una puntuación Lighthouse ni instalación en un dispositivo físico. El README contiene los pasos para probar instalación, actualizaciones y desconexión. La compilación web y su service worker se generaron correctamente; el modo avión y la instalación nativa requieren comprobación adicional en el dispositivo de destino. No se generaron APK, AAB ni IPA firmados.
