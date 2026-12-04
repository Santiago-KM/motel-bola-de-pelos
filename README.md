# Motel Bola de Pelos

PWA académica de reservaciones con **React Native, TypeScript, Expo y Supabase**. Proyecto de **Equipo 2: Pollo Asado**, IDGS 10-A. Interfaz en español; sin pagos ni facturación.

- **Aplicación pública:** https://santiago-km.github.io/motel-bola-de-pelos/
- **Repositorio:** https://github.com/Santiago-KM/motel-bola-de-pelos
- **Estado de API:** https://ietisjrbwvqnfszrekpx.supabase.co/functions/v1/motel-api/health

## Arquitectura

```text
client/                         Cliente React Native para Android, iOS y web
  src/components/               Campos accesibles, botones, confirmaciones y PWA
  src/context/                  Sesión y estado de conexión
  src/hooks/                    Red y carga de recursos
  src/screens/                  Inicio, acceso, catálogo, reservas y dispositivo
    admin/                      Gestión de habitaciones, promociones y usuarios
  src/services/api/             HTTP centralizado, caché y almacenamiento seguro
  src/services/notifications.ts Notificaciones locales consentidas
  src/theme/                    Colores y estilos
  src/types/                    Tipos y navegación
  public/                       Manifest e iconos instalables
  scripts/                      Build PWA con Workbox e iconos
server/                         Proxy Express opcional para desarrollo
  src/domain/                   Reglas de precios de referencia y pruebas puras
  src/config/                   Entorno del proxy
  scripts/                      Prueba remota e inicialización administrativa
  tests/                        Pruebas unitarias y de HTTP
supabase/
  functions/motel-api/           API REST alojada en Edge Functions
  migrations/                   Historial SQL reproducible
  config.toml                   Configuración de funciones
database/                       Esquema PostgreSQL y catálogo de referencia
.github/workflows/              Verificación y publicación de GitHub Pages
output/                         Entregables personales y accesos; excluido de Git
```

Los datos remotos y la autenticación residen en **Supabase PostgreSQL + Auth**. La API desplegada valida cada JWT con `getUser`, obtiene el rol desde `usuarios` y llama funciones SQL transaccionales. `service_role` existe únicamente dentro del servidor de Supabase; no se envía al cliente. Las tablas tienen RLS habilitado y permisos directos de `anon` y `authenticated` revocados: el acceso pasa por la API que valida identidad, rol y propiedad. Las funciones RPC solo son ejecutables por `service_role`.

El cliente web está alojado con HTTPS en GitHub Pages. No depende de que la computadora del equipo esté encendida. Android e iOS usan el mismo código React Native; las pruebas de bundles no equivalen a una prueba física o a un binario firmado.

## Ejecutar

Requisitos: Node.js 24, npm y acceso a internet para la API. No se necesita MySQL ni Docker para usar el proyecto publicado.

```powershell
npm ci
Copy-Item client/.env.example client/.env
npm run dev
```

Expo web abre en `http://localhost:8081`. El proxy opcional escucha en `http://localhost:3001/api`. El cliente usa directamente Supabase por defecto. Para iniciar solo el cliente: `npm run web -w client`; para Android: `npm run android`; para iOS se requiere macOS/Xcode o un dispositivo compatible con Expo.

## Variables

| Variable                                | Ubicación        | Uso                                                        |
| --------------------------------------- | ---------------- | ---------------------------------------------------------- |
| EXPO_PUBLIC_API_URL                     | client/.env      | URL pública de Edge Functions                              |
| EXPO_PUBLIC_BASE_PATH                   | client/.env o CI | Vacía localmente; `/motel-bola-de-pelos` para GitHub Pages |
| PORT, HOST                              | server/.env      | Puerto y dirección del proxy opcional                      |
| CORS_ORIGINS                            | server/.env      | Orígenes web del proxy, separados por comas                |
| SUPABASE_API_URL                        | server/.env      | API a la que reenvía Express                               |
| SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | server/.env      | Solo para inicializar cuentas en un proyecto propio        |

No publiques `.env`, contraseñas del personal, tokens, `service_role` ni archivos de `output/` o `tmp/`. Las variables `EXPO_PUBLIC_` se incluyen en el bundle y solo pueden contener información pública.

## Demostración

En el sitio académico se pueden usar `cliente@motel.test`, `docente@motel.test` o `estudiante@motel.test` con contraseña `DemoMotel2026!`. Esas cuentas contienen exclusivamente datos de demostración y son compartidas: no introduzcas información personal. Las contraseñas de administración y recepción se entregan privadamente en `output/ACCESOS-DEMOSTRACION.txt`.

El registro nuevo usa Supabase Auth y puede requerir confirmación por correo. Nunca asigna permisos de personal ni valida credenciales automáticamente. Los tokens nativos se guardan en SecureStore; web utiliza almacenamiento del origen. El cliente renueva el access token con el refresh token y borra la caché privada al cerrar sesión o perder la sesión.

## Base de datos propia

El proyecto publicado ya está inicializado. Para otro proyecto Supabase:

1. Crea el proyecto y aplica, en orden, los archivos de `supabase/migrations/` con la CLI oficial o el SQL Editor. No apliques adicionalmente `database/schema.sql` ni `database/seed.sql`: son referencias del esquema y catálogo.
2. Despliega `supabase/functions/motel-api`. La configuración de gateway permite las rutas públicas; el handler valida identidad en todas las rutas privadas.
3. Cambia `EXPO_PUBLIC_API_URL` a la URL de tu función.
4. Para crear las cinco cuentas demo con la API administrativa oficial, configura `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` solo en `server/.env`, y ejecuta `npm run db:init` una sola vez sobre tu proyecto de prueba. El script genera contraseñas aleatorias de personal y las guarda en `output/`. No publiques esa clave ni ejecutes este seed sobre datos reales.

Antes de usar cualquier comando de la CLI, consulta `npx supabase --help`: el comportamiento local/remoto depende de la versión. La CLI del repositorio está fijada en el lockfile.

## Pruebas y compilación

```powershell
npm test
npm run typecheck
npm run build
npm run preview -w client
```

La PWA compilada se sirve en `http://localhost:4173`. Expo en desarrollo no registra un service worker. Para la prueba integrada, configura `TEST_ADMIN_PASSWORD` con el acceso privado del entorno de demostración y ejecuta `npm run test:integration`. Crea reservas de prueba, comprueba concurrencia, permisos y descuentos, y elimina sus registros al terminar. No la ejecutes en un entorno con datos reales.

Para comprobar los bundles nativos:

```powershell
npm exec -w client -- expo export --platform android --platform ios --output-dir dist-native-check
```

## Instalar y probar offline

1. Abre la web publicada en Chrome/Edge y recorre habitaciones y promociones. Inicia sesión y carga Mis reservaciones.
2. Instala desde el aviso de la app o el menú del navegador. Safari utiliza Compartir → Añadir a inicio. La disponibilidad del aviso depende del navegador.
3. En DevTools activa Offline y recarga. El app shell, consultas ya guardadas y reservas cargadas pueden consultarse; la app muestra Sin conexión y deshabilita escrituras. Las reservas nunca se encolan para enviarse después.
4. Vuelve a conectar y actualiza la lista para verificar disponibilidad real.

Workbox precachea el shell; las imágenes usan stale-while-revalidate y las consultas públicas network-first. AsyncStorage conserva las consultas en todas las plataformas. La caché es un respaldo y puede contener información anterior.

## Cámara, notificaciones y vistas

La sección **Mi dispositivo** permite:

- Pedir permiso y capturar una foto con la cámara. Se guarda exclusivamente en el dispositivo, se visualiza offline y se puede borrar.
- Pedir permiso y mostrar una notificación local de prueba. Al crear o editar una reserva se muestra una confirmación si el usuario lo autorizó. No hay push remoto ni envío en segundo plano.
- Consultar una vista de disponibilidad generada por PostgreSQL/Edge Functions, con hora del servidor y conteos remotos. Express también ofrece `/estado`, una página HTML generada en el servidor opcional.

Los permisos requieren interacción del usuario. Las notificaciones web necesitan HTTPS, navegador compatible y service worker activo; en iOS pueden requerir instalar primero la PWA. La captura web depende del soporte del navegador y, en equipos de escritorio, puede abrir un selector de archivo. Prueba en un teléfono para evidenciar el uso de cámara física.

## Reglas de reservación

- MXN por hora iniciada. Salida posterior a entrada, entrada futura y capacidad suficiente.
- Las reservas nuevas quedan pendientes. Cada creación/edición bloquea la fila de habitación con `FOR UPDATE`, consulta traslapes y recalcula importes en una sola transacción.
- Estudiante validado: 10%; docente validado: 15%; docente validado con alumnos registrados: 25%. Porcentajes editables; se aplica la mejor promoción vigente sin acumular.
- Se guardan base, descuento y total. La confirmación grupal exige verificación del personal.
- Transiciones: pendiente → confirmada/cancelada; confirmada → en_curso/cancelada; en_curso → finalizada. La entrada marca ocupada y la salida deja limpieza.
- Clientes solo acceden a sus reservas. Recepción consulta y opera todas; administración gestiona catálogo, promociones y permisos.
- Cancelar conserva historial. Eliminar una reserva exige administración y no se permite durante una estancia en curso. Habitaciones y promociones se desactivan para preservar referencias.
- Fechas ISO 8601 con zona, almacenadas en UTC. El panel usa America/Mexico_City para las entradas del día.

## API REST

Base: `https://ietisjrbwvqnfszrekpx.supabase.co/functions/v1/motel-api`. Para rutas privadas usa `Authorization: Bearer ACCESS_TOKEN`. Errores: `{ "error": "mensaje" }`.

| Método      | Ruta                                                  | Acceso                                            |
| ----------- | ----------------------------------------------------- | ------------------------------------------------- |
| GET         | /health, /vista-servidor                              | Público                                           |
| POST        | /auth/login, /auth/registro, /auth/refresh            | Público; Auth valida credenciales                 |
| GET         | /auth/me                                              | Autenticado                                       |
| POST        | /auth/logout                                          | Autenticado                                       |
| GET         | /habitaciones, /habitaciones/:id                      | Público                                           |
| GET         | /habitaciones/disponibles?entrada=&salida=&huespedes= | Público                                           |
| POST        | /habitaciones                                         | Admin                                             |
| PUT, DELETE | /habitaciones/:id                                     | Admin                                             |
| PATCH       | /habitaciones/:id/condicion                           | Personal                                          |
| GET         | /promociones                                          | Público, vigentes                                 |
| POST        | /promociones                                          | Admin                                             |
| PUT, DELETE | /promociones/:id                                      | Admin                                             |
| POST        | /reservaciones/cotizar                                | Autenticado                                       |
| GET, POST   | /reservaciones                                        | Propias o todas según rol; crear propia           |
| GET, PUT    | /reservaciones/:id                                    | Propietario o personal                            |
| PATCH       | /reservaciones/:id/estado                             | Cliente cancela; personal confirma/entrada/salida |
| DELETE      | /reservaciones/:id                                    | Admin                                             |
| GET         | /clientes, /admin/resumen, /admin/habitaciones        | Personal                                          |
| GET         | /admin/promociones                                    | Admin                                             |
| PATCH       | /usuarios/:id/validacion                              | Personal                                          |
| PATCH       | /usuarios/:id/rol                                     | Admin                                             |

## Publicación

El workflow `Verificar y publicar PWA` instala con `npm ci`, ejecuta pruebas y TypeScript, compila con la ruta de GitHub Pages y despliega el artefacto. Los cambios se publican al subir a `main`. No contiene claves privadas. Las migraciones y Edge Functions se despliegan por separado a Supabase.

La entrega académica Word, los guiones PDF y los accesos privados están en `output/`, fuera del repositorio público para no exponer matrículas ni credenciales. El MP4 debe grabarlo cada integrante, aparecer en cámara y durar de uno a dos minutos, en inglés.

## Referencias

- [Expo PWA](https://docs.expo.dev/guides/progressive-web-apps/)
- [Supabase Auth getUser](https://supabase.com/docs/reference/javascript/auth-getuser)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [GitHub Pages con Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

Consulta `VERIFICACION.md` para la evidencia ejecutada y las comprobaciones pendientes.
