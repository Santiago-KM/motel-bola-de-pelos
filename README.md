# Motel Bola de Pelos

Aplicación de reservación y administración con **React Native + TypeScript + Expo**, navegación nativa, API Express y MySQL 8. El mismo cliente funciona en Android, iOS y web mediante React Native Web. La versión web incluye manifest, Workbox, instalación y consulta offline.

## Estructura

```text
client/
  App.tsx                     Proveedores y navegación
  index.ts                    Entrada de Expo para el monorepo
  assets/                     Identidad e icono nativo
  public/                     Manifest e iconos web
  scripts/                    Generación de iconos y build PWA
  src/
    components/               Controles reutilizables, confirmaciones y PWA
    context/                  Sesión y conexión
    hooks/                    Conexión y carga de recursos
    screens/                  Inicio, acceso, habitaciones y reservaciones
      admin/                  Panel y formularios de administración
    services/
      api/                    Cliente HTTP, token y almacenamiento
      validation.ts           Validaciones de formularios y fechas
    theme/                    Paleta y estilos React Native
    types/                    Tipos y rutas
server/
  scripts/init-db.js           Instalación segura de BD y usuarios demo
  src/
    config/                   Entorno y pool MySQL
    domain/                   Esquemas y reglas puras de precios
    middleware/               JWT y autorización por roles
    routes/                   Endpoints REST
    services/                 Transacciones y estados de reservación
    app.js                    Express y errores centralizados
    index.js                  Inicio y apagado del servidor
  tests/                      Pruebas de reglas y HTTP
database/
  schema.sql                  Tablas, índices, restricciones y relaciones
  seed.sql                    Habitaciones y promociones
docker-compose.yml            MySQL local con volumen persistente
package.json                  Workspaces y comandos conjuntos
```

## Requisitos

- Node.js 24.3 o posterior y npm.
- MySQL 8, instalado directamente o con Docker Desktop iniciado.
- Expo Go compatible con el SDK configurado o una compilación de desarrollo para Android/iOS. El simulador iOS y las compilaciones locales para iOS necesitan macOS y Xcode; en Windows se puede probar web y Android.

## Instalación

Desde la raíz, en PowerShell:

```powershell
npm install
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Edita `server/.env`: reemplaza `JWT_SECRET` con un secreto aleatorio de al menos 32 caracteres y configura MySQL. Los `.env` locales están excluidos de Git. Para generar un secreto: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.

```powershell
docker compose up -d mysql
docker compose ps
npm run db:init
npm run dev
```

Espera a que MySQL esté `healthy` antes de inicializar. El cliente abre en [localhost:8081](http://localhost:8081) y la API en [localhost:3001/api/health](http://localhost:3001/api/health). El inicializador aplica `schema.sql`, `seed.sql` y genera hashes bcrypt para las cuentas demo; rechaza una base con tablas existentes para evitar sobrescribir datos. Sin Docker, crea primero una base vacía `motel` con `utf8mb4`, otorga permisos al usuario y configura sus credenciales.

En terminales independientes también puedes ejecutar:

```powershell
npm run dev -w server
npm run start -w client
```

Escanea el QR de Expo con un dispositivo compatible, o usa `npm run android`. En un dispositivo físico, `localhost` se refiere al teléfono: cambia `EXPO_PUBLIC_API_URL` en `client/.env` por `http://IP_LAN_DE_TU_PC:3001/api` y reinicia Expo. La computadora y el teléfono deben compartir red. Para web desde otra dirección, añádela a `CORS_ORIGINS`.

## Variables

| Archivo     | Variable                                        | Uso                                              |
| ----------- | ----------------------------------------------- | ------------------------------------------------ |
| server/.env | PORT, HOST                                      | Puerto y dirección de escucha; 3001 y 0.0.0.0    |
| server/.env | DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME | Conexión MySQL                                   |
| server/.env | JWT_SECRET                                      | Firma de tokens, mínimo 32 caracteres            |
| server/.env | CORS_ORIGINS                                    | Orígenes web permitidos, separados por coma      |
| client/.env | EXPO_PUBLIC_API_URL                             | URL pública de la API; no debe contener secretos |

La conexión MySQL local permite la recuperación de la clave pública (`DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`). Para una base remota, usa `false` y configura `DB_SSL_CA` con la ruta al certificado CA; la API verifica el certificado del servidor.

## Cuentas de demostración

Todas usan `DemoMotel2026!`. Solo para desarrollo.

| Correo                | Rol       | Tipo                |
| --------------------- | --------- | ------------------- |
| admin@motel.test      | admin     | general             |
| recepcion@motel.test  | recepcion | general             |
| docente@motel.test    | cliente   | docente validado    |
| estudiante@motel.test | cliente   | estudiante validado |
| cliente@motel.test    | cliente   | general             |

Las cuentas nuevas nunca se registran como personal ni con credenciales validadas. Administración puede asignar roles; recepción puede verificar credenciales. El rol se consulta en MySQL en cada petición autenticada.

## Compilación, instalación y offline

```powershell
npm run typecheck
npm test
npm run build
npm run preview -w client
```

`build` exporta Expo para web y genera `client/dist/sw.js` con Workbox. `preview` sirve el resultado en [localhost:4173](http://localhost:4173). Expo en desarrollo no registra el service worker. Mantén la API encendida para probar el flujo completo.

1. Abre la versión compilada, visita habitaciones y promociones, inicia sesión y carga Mis reservaciones.
2. En DevTools revisa Application → Manifest y Service Workers. Usa el aviso **Instalar app** si el navegador lo permite; Safari utiliza su menú Compartir → Añadir a inicio.
3. Activa Offline en DevTools, recarga y consulta los datos cargados. La aplicación muestra el banner Sin conexión y bloquea las escrituras. Las reservas nunca se encolan para guardarse después.
4. Vuelve a conectar y usa Actualizar para obtener los datos actuales. Una nueva compilación muestra el aviso de actualización cuando su service worker termina de instalarse.

En producción sirve `client/dist` con HTTPS y fallback de rutas a `index.html`; la API debe usar HTTPS y estar permitida en CORS. `localhost` cuenta como contexto seguro. Una IP LAN con HTTP no ofrece instalación PWA completa. Android e iOS nativos usan instalación nativa, no manifest ni service worker.

El app shell se precachea. Las imágenes usan stale-while-revalidate y las consultas públicas usan network-first con caducidad. AsyncStorage conserva las últimas consultas y reservaciones para las tres plataformas. Los datos privados se purgan al cerrar sesión, cambiar de cuenta o recibir 401; los tokens nativos se guardan en SecureStore. Web guarda el token en almacenamiento local y requiere proteger el origen frente a XSS. El servidor siempre comprueba el token, la propiedad y la disponibilidad para cada escritura.

Los iconos provisionales están en `client/public/icons` (192, 512 y 512 maskable). Sustituye también `client/assets/icon.png` para la app nativa, o modifica el SVG y ejecuta `node client/scripts/generate-icons.cjs` desde la raíz. Los iconos son recursos vectoriales propios, no imágenes generadas por IA.

Guía técnica usada para la adaptación PWA: [Expo: Progressive web apps](https://docs.expo.dev/guides/progressive-web-apps/).

## API

Prefijo `/api`. Autenticación `Authorization: Bearer TOKEN`. Los errores responden `{ "error": "mensaje" }`. Fechas de entrada JSON en ISO 8601 con zona; la interfaz las captura en horario local y las convierte a UTC.

| Método | Ruta                                                  | Permiso y función                                  |
| ------ | ----------------------------------------------------- | -------------------------------------------------- |
| GET    | /health                                               | Comprueba API y MySQL                              |
| POST   | /auth/registro                                        | Público; nombre, correo, password, tipo_cliente    |
| POST   | /auth/login                                           | Público; correo y password; limitación de intentos |
| GET    | /auth/me                                              | Usuario actual                                     |
| GET    | /habitaciones                                         | Público; filtro opcional huespedes                 |
| GET    | /habitaciones/disponibles?entrada=&salida=&huespedes= | Público; fechas ISO con zona                       |
| GET    | /habitaciones/:id                                     | Público; detalle                                   |
| POST   | /habitaciones                                         | Admin; crear                                       |
| PUT    | /habitaciones/:id                                     | Admin; actualizar                                  |
| DELETE | /habitaciones/:id                                     | Admin; desactivar y conservar historial            |
| PATCH  | /habitaciones/:id/condicion                           | Personal; disponible, limpieza o mantenimiento     |
| GET    | /promociones                                          | Público; vigentes                                  |
| POST   | /promociones                                          | Admin; crear                                       |
| PUT    | /promociones/:id                                      | Admin; actualizar                                  |
| DELETE | /promociones/:id                                      | Admin; desactivar                                  |
| POST   | /reservaciones/cotizar                                | Autenticado; cálculo sin guardar                   |
| POST   | /reservaciones                                        | Autenticado; crear reserva propia                  |
| GET    | /reservaciones                                        | Cliente: propias; personal: todas                  |
| GET    | /reservaciones/:id                                    | Propietario o personal                             |
| PUT    | /reservaciones/:id                                    | Propietario o personal; recalcula importes         |
| PATCH  | /reservaciones/:id/estado                             | Cancelar; personal: confirmar, entrada y salida    |
| DELETE | /reservaciones/:id                                    | Admin; eliminación física salvo estancias en curso |
| GET    | /clientes                                             | Personal; directorio de usuarios                   |
| PATCH  | /usuarios/:id/validacion                              | Personal; booleano validado                        |
| PATCH  | /usuarios/:id/rol                                     | Admin; cliente, recepcion o admin                  |
| GET    | /admin/resumen                                        | Personal; ocupación, estados y entradas del día    |
| GET    | /admin/habitaciones                                   | Personal; incluye inactivas                        |
| GET    | /admin/promociones                                    | Admin; incluye inactivas y vencidas                |

Cuerpo para cotizar, crear y editar:

```json
{
  "id_habitacion": 1,
  "fecha_hora_entrada": "2027-01-15T20:00:00Z",
  "fecha_hora_salida": "2027-01-16T00:00:00Z",
  "numero_huespedes": 2,
  "alumnos_acompanantes": []
}
```

Transiciones: pendiente → confirmada/cancelada; confirmada → en_curso/cancelada; en_curso → finalizada. Clientes solo cancelan sus reservas pendientes o confirmadas. Para confirmar un grupo, el personal envía `alumnos_verificados: true` después de comprobar los acompañantes. La entrada marca la habitación ocupada; la salida la deja en limpieza.

## Decisiones y alcance

- Se sustituyeron la aplicación DOM, Vite y su router por componentes React Native, Expo/Metro y React Navigation. Las dependencias `react` y `react-dom` son necesarias para el runtime de React Native y su destino web; no se deben renombrar ni sustituir literalmente.
- Tarifa en MXN por hora iniciada, sin pagos, impuestos ni facturación. No se suman promociones. El servidor elige la mejor según perfil validado, vigencia y alumnos registrados. Guarda base, descuento y total.
- Los horarios se guardan en UTC. Las entradas del día del panel usan UTC−6, horario de Ciudad de México. La UI muestra el horario del dispositivo.
- El bloqueo de la fila de habitación con `SELECT FOR UPDATE` serializa las reservas concurrentes, incluso cuando todavía no existen reservas para ese cuarto. Una segunda consulta detecta traslapes dentro de la transacción y al confirmar. Intervalos adyacentes son válidos.
- Se requiere que la condición actual sea disponible para crear o confirmar. Recepción debe liberar limpieza antes de nuevas estancias. Las ediciones solo se permiten antes de la entrada y restablecen la verificación de acompañantes.
- Los registros nuevos quedan pendientes hasta la confirmación del personal. No hay correos transaccionales, recuperación automática de contraseña, pagos, alimentos ni integraciones externas. El enlace de recuperación explica el contacto presencial.
- Las fotos son placeholders de Unsplash. En producción usa recursos propios con autorización. Los clientes y permisos se administran sin mostrar hashes ni contraseñas.
- Consultar offline puede mostrar datos anteriores; solo el servidor garantiza disponibilidad actual. La cotización no aparta una habitación.
- Para distribuir binarios, configura las credenciales de Apple/Google y el proceso de compilación de Expo. El repositorio incluye el cliente nativo; no incluye binarios firmados.

Consulta `VERIFICACION.md` para los resultados y límites de las comprobaciones realizadas en este entorno.

Para repetir la prueba real de la API después de inicializar la base y encender el servidor: `npm run test:integration`. Para verificar los bundles nativos sin firmar binarios: `npm exec -w client -- expo export --platform android --platform ios --output-dir dist-native-check`.
