# Salón TIC — Inventario y préstamos

Aplicación web para consultar y administrar el inventario tecnológico de un salón TIC, registrar solicitudes de préstamo, gestionar aprobaciones y mantener la disponibilidad de los equipos. Este documento describe el estado implementado, instalación, operación y cómo ejecutar cada grupo de pruebas y evaluaciones.

Este repositorio reúne la aplicación completa:

- `backend/NestJs-SupaBase`: API NestJS, autenticación, lógica de negocio y persistencia MySQL/MariaDB.
- `frontend`: aplicación web React para usuarios y administradores.
- `docs`: planes y documentación de arquitectura.
- `evaluation`: pruebas estructurales, mediciones ATAM, métricas e informes.

## Propósito y alcance

- Dar a los usuarios una sesión JWT y permitirles consultar inventario/disponibilidad y solicitar préstamos.
- Dar a los administradores permisos para mantener inventario/categorías, revisar cuentas, asignar roles, crear préstamos y gestionar solicitudes y devoluciones.
- Evitar que usuarios consulten los préstamos de otras cuentas o que la API exponga hashes de contraseñas.
- Mantener las reglas de negocio y autorización en NestJS; React oculta acciones no permitidas solo como apoyo de experiencia, nunca como control de seguridad.
- Evaluar arquitectura con especificaciones ejecutables, pruebas de carga ATAM, métricas, escaneo de deuda y diagramas C4.

## Roles y lógica principal

| Acción | Usuario (`user`) | Administrador (`admin`) |
|---|---:|---:|
| Registrarse e iniciar sesión | Sí | Sí |
| Ver inventario activo, stock y disponibilidad | Sí | Sí |
| Solicitar préstamo propio | Sí; inicia `pending` | Sí |
| Consultar solicitudes propias | Sí | Sí |
| Crear préstamo administrativo, aprobar/rechazar y registrar devolución | No | Sí |
| Crear/editar/eliminar inventario y categorías | No | Sí |
| Revisar usuarios y cambiar roles | No | Sí |

El registro recibe **correo, tipo de documento, número de documento y contraseña**. El servidor siempre asigna `user`; el campo `role` enviado por un cliente no concede permisos. Tipos permitidos: `CC` cédula de ciudadanía, `TI` tarjeta de identidad, `RC` registro civil, `CE` cédula de extranjería, `PA` pasaporte y `PPT` Permiso por Protección Temporal. La contraseña requiere al menos 8 caracteres alfanuméricos, con letras y números.

Un usuario crea una solicitud pendiente; no se reduce stock hasta que el administrador la aprueba. La aprobación descuenta una unidad mediante una actualización transaccional/condicional. Rechazo no descuenta stock; devolución lo incrementa una sola vez. Las transiciones inválidas responden con error HTTP explícito.

## Arquitectura

El backend aplica MVC en el borde HTTP y separación hexagonal incremental:

```text
React SPA ── REST/JSON + JWT ──> Controllers / Guards NestJS
                                      │
                                      ▼
                              Services / reglas
                                      │
                       Puerto de repositorio de auth
                                      │
                                      ▼
                          Adaptadores TypeORM / SQL
                                      └──> RabbitMQ opcional (eventos)
```

Los modelos de persistencia MVC son las entidades TypeORM de `backend/NestJs-SupaBase/src/entities/`, cada una mapeada a una tabla MySQL. Los repositorios de `src/repositories/` realizan las consultas y los servicios aplican reglas de negocio. El puerto de autenticación está en `src/domain/ports/`; otros servicios aún dependen directamente de TypeORM.

**Persistencia:** MySQL/MariaDB exclusivamente mediante TypeORM. El frontend solo conoce la API HTTP; no se usa un motor local alternativo ni un proveedor de identidad externo.

RabbitMQ es opcional y no es autoridad de stock. Al apagarlo, los cambios críticos siguen persistiendo en SQL y se registra que los eventos no se publicaron. `GET /health` es un liveness check simple; no indica readiness de base de datos o broker.

### Tecnologías

- **Backend:** NestJS, TypeScript, TypeORM, MySQL/MariaDB, JWT, Passport, bcrypt nativo, Vitest y Supertest.
- **Frontend:** React 18, TypeScript, Vite, React Router, Axios, Tailwind CSS, Radix UI y Lucide.
- **Evaluación:** Python 3, scripts de simulación, `matplotlib` para gráficas, CSV/JSON y HTML/Mermaid para C4.

### Estructura principal

```text
backend/NestJs-SupaBase/
├── src/auth/                 # DTOs, JWT, guards y endpoints de sesión
├── src/controllers/          # Adaptadores MVC HTTP
├── src/services/             # Reglas y orquestación
├── src/repositories/         # Persistencia TypeORM
├── src/domain/ports/         # Contratos independientes para auth
├── src/entities/             # Modelos MVC/TypeORM mapeados a MySQL
├── src/modules/              # Composición NestJS
├── src/migrations/           # Cambio incremental de esquema
└── test/                     # E2E con base aislada
frontend/src/
├── contexts/                 # Estado de sesión/roles
├── services/api.ts           # Cliente HTTP y endpoints
├── hooks/                    # Estado de inventario y préstamos
├── pages/                    # Login, registro, inventario, préstamos y admin
└── components/               # Layout y componentes por dominio
evaluation/
├── atam_performance_test.py
├── generate_c4.py
├── generate_risk_register.py
├── metrics/
└── python_simulations/
```

## API principal

| Método | Ruta | Acceso | Función |
|---|---|---|---|
| `POST` | `/auth/register` | Público | Registrar usuario `user` y emitir token JWT |
| `POST` | `/auth/login` | Público | Validar correo/contraseña y emitir token |
| `GET` | `/auth/me` | Autenticado | Devolver perfil mínimo |
| `GET` | `/health` | Público | Liveness HTTP |
| `GET` | `/inventory`, `/inventory/available` | Autenticado | Consultar inventario/stock |
| CRUD | `/inventory`, `/categories` | Admin (lectura también usuario) | Mantener inventario/categorías |
| `POST` | `/loans` | Autenticado | Admin crea préstamo; user crea solicitud pendiente |
| `GET` | `/loans/me` | Autenticado | Consultar préstamos propios por identidad |
| `GET` | `/loans` | Admin | Consultar préstamos del sistema |
| `PATCH` | `/loans/:id/approve`, `/reject` | Admin | Resolver una solicitud pendiente |
| `PATCH` | `/loans/:id/return` | Admin | Registrar devolución |
| `GET/PATCH` | `/users`, `/users/:id` | Admin | Revisar cuentas y asignar rol |

Swagger está disponible en `http://localhost:3000/api-docs`.

## Requisitos

- Node.js 20.19+ (Node 22.13+ recomendado) y npm.
- MySQL 8+ o MariaDB compatible con `mysql2`; la API se configura exclusivamente para MySQL.
- Python 3.10+ para los scripts de evaluación. En Windows, instala Python con `python.exe` en `PATH`; si usas el launcher de Windows, reemplaza `python` por `py -3` en los comandos.
- RabbitMQ solo si se necesitan publicar eventos; no es necesario para desarrollo o pruebas e2e.

## Instalación y configuración (PowerShell)

Desde la carpeta del proyecto `ATAM`:

```powershell
# Backend
Set-Location backend\NestJs-SupaBase
Copy-Item .env.example .env
npm install
```

El archivo `backend\NestJs-SupaBase\.npmrc` evita instalar drivers opcionales de bases de datos no utilizados por TypeORM; el backend admite únicamente MySQL/MariaDB.

Edita `backend\NestJs-SupaBase\.env` antes de iniciar. Crea las bases y el usuario de aplicación en MySQL con un cliente administrativo (usa contraseñas propias, no estas de ejemplo):

```sql
CREATE DATABASE tic_inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE tic_inventory_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE tic_inventory_perf CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'tic_app'@'localhost' IDENTIFIED BY 'REPLACE_WITH_A_PRIVATE_PASSWORD';
CREATE USER 'tic_app'@'127.0.0.1' IDENTIFIED BY 'REPLACE_WITH_A_PRIVATE_PASSWORD';
GRANT ALL PRIVILEGES ON tic_inventory.* TO 'tic_app'@'localhost';
GRANT ALL PRIVILEGES ON tic_inventory_test.* TO 'tic_app'@'localhost';
GRANT ALL PRIVILEGES ON tic_inventory_perf.* TO 'tic_app'@'localhost';
GRANT ALL PRIVILEGES ON tic_inventory.* TO 'tic_app'@'127.0.0.1';
GRANT ALL PRIVILEGES ON tic_inventory_test.* TO 'tic_app'@'127.0.0.1';
GRANT ALL PRIVILEGES ON tic_inventory_perf.* TO 'tic_app'@'127.0.0.1';
```

- Configura `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` en `.env`. El usuario configurado en el driver debe usar un plugin de autenticación compatible con `mysql2` (por ejemplo, `mysql_native_password`); el plugin GSSAPI no es compatible con este cliente.
- `DB_POOL_SIZE=64` limita el pool SQL. Los scripts de inicio fijan `UV_THREADPOOL_SIZE=128` antes de lanzar Node para permitir el hash bcrypt concurrente; establecer esta variable dentro del proceso llega demasiado tarde para configurar el pool de libuv.
- Cambia `JWT_SECRET` por un valor aleatorio privado de al menos 32 caracteres. No uses el texto de ejemplo en producción ni lo subas al repositorio.
- `E2E_DB_NAME=tic_inventory_test` es una base separada que las pruebas vacían entre casos. No configures ese nombre para la base que contenga datos reales.
- Deja `RABBITMQ_DISABLED=true` para desarrollar sin broker. Para habilitarlo, establece `false` y proporciona credenciales propias.
- `FRONTEND_ORIGIN` acepta uno o más orígenes separados por coma.

Ejecuta la migración explícita desde `backend\NestJs-SupaBase` después de crear la base y configurar `.env`. La migración base crea las tablas que falten sin reemplazar las existentes; las migraciones incrementales quedan registradas en `migrations`.

```powershell
npm run migration:run
```

### Credenciales del administrador

El proyecto no incluye credenciales demo ni una contraseña de administrador predeterminada. Las credenciales de la cuenta existente dependen de la configuración local y no se pueden recuperar desde el hash almacenado en MySQL; consúltalas con quien aprovisionó esa cuenta. No publiques contraseñas ni datos personales en este README o en el repositorio.

En desarrollo local, las credenciales configuradas para el bootstrap se consultan en `backend\NestJs-SupaBase\.env`, archivo ignorado por Git; el README intencionalmente no publica la contraseña.

Para aprovisionar el administrador al iniciar la API, configura `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` y `BOOTSTRAP_ADMIN_DOCUMENT_NUMBER` en el archivo local `backend\NestJs-SupaBase\.env` (opcionalmente `BOOTSTRAP_ADMIN_DOCUMENT_TYPE`) antes de arrancarla. La contraseña debe ser alfanumérica, tener al menos 8 caracteres y se almacena como hash; para documento CC, el número debe contener solo dígitos. Completa las variables con credenciales privadas; no uses valores de ejemplo en producción.

Al inicio, el backend crea la cuenta una sola vez si el correo aún no existe y la persiste en MySQL. Si el mismo correo ya pertenece a un administrador, el bootstrap no modifica sus credenciales; si pertenece a un usuario normal, el backend informa el conflicto y no lo eleva automáticamente. El bootstrap requiere que las migraciones MySQL estén aplicadas y que las tres variables obligatorias estén completas. Mantén `.env` fuera del control de versiones.

```powershell
# Opcional: carga categorías, datos de ejemplo y primer admin si se configuró el entorno
npm run seed

# Backend en modo desarrollo (terminal 1)
npm run start:dev
```

`start:dev` compila y ejecuta el backend una vez; tras cambios en el código, reinícialo para recompilar.

En otra terminal, desde la raíz `ATAM`:

```powershell
Set-Location frontend
@'
VITE_API_BASE_URL=http://localhost:3000
'@ | Set-Content .env
npm install
npm run dev
```

Abre el URL de Vite (normalmente `http://localhost:5173`). Para comprobar liveness y documentación, visita `http://localhost:3000/health` y `http://localhost:3000/api-docs`.

### Entorno virtual Python para evaluación

El backend es NestJS/Node.js y se ejecuta con `npm`; el entorno virtual Python se usa para los generadores y pruebas ATAM, no sustituye `node_modules`.

```powershell
# Desde la raíz ATAM; se crea una sola vez
python -m venv evaluation\.venv
.\evaluation\.venv\Scripts\python.exe -m pip install -r evaluation\requirements.txt
.\evaluation\.venv\Scripts\Activate.ps1
```

### Prueba desde otro PC de la red local (opcional)

1. Asigna al equipo servidor una IP privada estable.
2. En backend `.env`, configura `HOST=0.0.0.0` y `FRONTEND_ORIGIN=http://<IP_SERVIDOR>:5173`.
3. En `frontend/.env`, configura `VITE_API_BASE_URL=http://<IP_SERVIDOR>:3000`.
4. Reinicia ambos servidores y prueba `http://<IP_SERVIDOR>:5173` y `http://<IP_SERVIDOR>:3000/health` desde el otro PC.
5. Si es necesario, permite los puertos solo en el perfil privado de Windows Firewall. No expongas la API o MySQL a Internet ni compartas el secreto JWT.

## Pruebas y especificaciones

Ejecuta cada comando desde la carpeta indicada. Los tests unitarios no necesitan base de datos. Los tests e2e requieren `tic_inventory_test` en MySQL, nunca deben usar la base de desarrollo/producción y desactivan RabbitMQ.

### 1. Pruebas unitarias del backend

```powershell
Set-Location backend\NestJs-SupaBase
npm test
```

**Objetivo:** comprobar reglas aisladas de servicios/controladores. Las specs de `AuthService` cubren token, registro, rol por defecto, contraseña, tipos de documento, duplicados y credenciales incorrectas.  
**Resultado esperado:** Vitest termina con código `0` y todas las pruebas pasan.

### 2. Pruebas HTTP end-to-end del backend

```powershell
# Ejecutar una vez si tic_inventory_test aún no tiene esquema migrado
$env:DB_NAME = 'tic_inventory_test'
npm run migration:run
Remove-Item Env:\DB_NAME

npm run test:e2e
```

**Objetivo:** verificar el contrato real de NestJS y sus guards sobre MySQL, con un esquema dedicado definido por `E2E_DB_NAME`. Antes de ejecutarlos, verifica que `DB_NAME` no apunta a datos reales y que el usuario tenga permisos sobre el esquema de pruebas. Cada caso vacía sus tablas. Las specs comprueban:

- Rutas privadas sin token (`401`) y ruta pública.
- Registro sin fuga de hash y rechazo de escalación al rol admin.
- Solicitudes pendientes no descuentan stock.
- Usuario A ve sus solicitudes, no el listado global y no puede operar como admin.
- Una aprobación consume stock y otra solicitud sobre la última unidad falla con `409`.
- El listado administrativo no devuelve `password_hash`.
- Un cambio de rol tiene efecto en el siguiente request incluso si se presenta un JWT anterior.

**Resultado esperado:** todos los casos pasan; al terminar, los datos de test permanecen vacíos en el esquema dedicado y no se alteran otras bases.

### 3. Verificación de tipos y build del backend

```powershell
npx tsc --noEmit -p tsconfig.json
npm run build

```

**Objetivo:** comprobar tipos y generar `dist/`.  
**Resultado esperado:** ambos comandos terminan con código `0`. Si `nest build` falla por incompatibilidad de la CLI/Node del entorno, usa el type-check para aislar errores de TypeScript y revisa el mensaje del build.

### 4. Build del frontend

```powershell
Set-Location ..\..\frontend
npm run build
```

**Objetivo:** validar tipos React/TypeScript y generar la SPA de producción en `dist/`.  
**Resultado esperado:** el comando finaliza correctamente e imprime el tamaño de los assets. El `package.json` declara `npm run lint`, pero el frontend no declara ESLint ni su configuración; ese comando actualmente falla y no se considera una verificación disponible.

### 5. Simulaciones estructurales Python

```powershell
Set-Location ..\evaluation
python python_simulations\run_all.py
```

**Objetivo y contenido:** runner que consolida cinco verificaciones estáticas:

| Script | Qué comprueba | Qué no comprueba |
|---|---|---|
| `test_mvc_structure.py` | Archivos de controllers/services/repositories/modules/entities/DTOs | No ejecuta rutas |
| `test_database_schema.py` | Entidades y columnas esperadas | No conecta ni migra una DB real |
| `test_rabbitmq_simulation.py` | Declaración de exchanges/routing keys y flujo esperado | No requiere ni prueba un broker activo |
| `test_crud_coverage.py` | Rutas esperadas de administración y registro | No prueba autorización HTTP |
| `test_atam_scenarios.py` | Presencia de reglas/estructura asociadas a ATAM | No mide latencia real |

**Resultado esperado:** cada script reporta `PASS`; si alguno falla, el runner termina con código distinto de cero.

### 6. Carga ATAM de autenticación

Inicia el backend apuntando a la base dedicada de rendimiento y ejecútalo contra ella:

```powershell
# Terminal 1: desde backend\NestJs-SupaBase; migrar primero si es la primera ejecución
$env:DB_NAME = 'tic_inventory_perf'
npm run migration:run
npm run start:dev

# Terminal 2: desde evaluation
python atam_performance_test.py --scenario auth-register --base-url http://localhost:3000 --requests 100 --concurrency 100 --threshold-ms 500
```

**Objetivo:** enviar 100 registros únicos a `/auth/register`, medir cada petición de extremo a extremo y comparar latencia con 500 ms.  
**Resultado esperado:** JSON resumen con tasa de éxito, p50/p95/p99/máximo y cumplimiento del umbral; archivos `reports\atam\raw_results.csv` y `summary.json`. El comando devuelve `0` solo si los 100 registros son exitosos y todos están bajo el umbral; de lo contrario devuelve `1`.  
**Importante:** cada registro crea una cuenta. No ejecutes carga en producción ni en una base compartida.

**Medición local MySQL (2026-12-02):** 100/100 registros exitosos; promedio 856.293 ms, p50 725.530 ms, p95 1390.056 ms, p99 1396.506 ms, máximo 1398.868 ms; 0/100 bajo 500 ms. El escenario sí se ejecutó contra MariaDB 10.4.32, pero **no cumple el umbral** en este entorno. Los datos se guardaron en `evaluation\reports\atam\raw_results.csv` y su gráfica/resumen en `evaluation\reports\`. Mantén el esquema de rendimiento aislado del que contiene datos reales y repite la medición tras cambios de infraestructura.

### 7. Gráficas y resumen estadístico

```powershell
python -m pip install -r requirements.txt
python metrics\generate_charts.py --input reports\atam\raw_results.csv --output-dir reports --threshold-ms 500
```

**Objetivo:** generar una gráfica de latencia por solicitud y un resumen de media/p50/p95/p99/máximo.  
**Resultado esperado:** `reports\atam_auth_register_latency.png` y `reports\atam_summary.json`. Si el CSV no existe, está vacío o es inválido, informa el error y termina con código distinto de cero.

### 8. Escaneo de deuda técnica

```powershell
python metrics\debt_scanner.py --format text
python metrics\debt_scanner.py --format json --output reports\debt.json
```

**Objetivo:** recorrer Python/TypeScript/TSX excluyendo `.venv`, `node_modules`, `dist` y otros artefactos; reporta complejidad heurística alta y archivos TypeScript de más de 500 líneas.  
**Resultado esperado:** resumen legible o JSON con archivos analizados/hallazgos. El modo normal informa hallazgos sin fallar; errores de lectura/sintaxis fallan. `--max-findings N` hace que exceder el límite acordado devuelva código `1`. La métrica es un detector inicial, no reemplaza revisión ni análisis semántico.

Resultado de referencia actual: 124 archivos y 44 hallazgos heurísticos, disponible en [`evaluation/reports/debt.json`](evaluation/reports/debt.json).

### 9. Generación C4 y registro de riesgos

```powershell
python generate_c4.py
python generate_risk_register.py --format md
python generate_risk_register.py --format html
python generate_risk_register.py --format json
```

**Objetivo:** producir el HTML C1/C2 y renderizar el catálogo versionado `evaluation/data/risk_register.json`.  
**Resultado esperado:** `reports\architecture-c4.html` y un `reports\risk-register.<formato>` navegable/legible. El HTML de diagramas carga Mermaid desde CDN.

## Migraciones y despliegue

En desarrollo, TypeORM sincroniza el esquema MySQL. Para una base existente y respaldada, la migración incremental de documentos y solicitudes puede ejecutarse con `npm run migration:run`; inspecciona el esquema y falla si faltan las tablas base. No ejecutes migraciones contra una base sin respaldo. La migración no es un bootstrap completo de una base de producción vacía.

Para producción:

- `NODE_ENV=production`, `JWT_SECRET` privado de 32+ caracteres, DB externa y `synchronize=false`.
- Aplicar migraciones revisadas antes de desplegar.
- Configurar CORS con los dominios permitidos, TLS/reverse proxy, credenciales reales y logging sin secretos.
- Las entidades TypeORM son los modelos MVC de persistencia y solo soportan MySQL/MariaDB.

## Documentación de arquitectura

- [Plan de implementación y criterios de aceptación](docs/PLAN_IMPLEMENTACION_AUTH_RBAC.md)
- [Documento C4 y decisiones actuales](docs/architecture-document.md)
- [Árbol de utilidad ATAM](docs/utility-tree.md)
- [Diagrama C4 generado en HTML](evaluation/reports/architecture-c4.html)

