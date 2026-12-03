# Salón TIC — Inventario y préstamos

Aplicación web para consultar y administrar el inventario tecnológico de un salón TIC, registrar solicitudes de préstamo, gestionar aprobaciones y mantener la disponibilidad de los equipos. Este documento describe el estado implementado, instalación, operación y cómo ejecutar cada grupo de pruebas y evaluaciones.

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

- **Backend:** NestJS, TypeScript, TypeORM, MySQL/MariaDB, JWT, Passport y bcrypt nativo.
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
├── specs/                    # Specs Python estructurales y de aceptación HTTP
└── reports/                  # Informes, datos y gráficos generados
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
- RabbitMQ solo si se necesitan publicar eventos; no es necesario para desarrollo ni para las specs.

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
- `tic_inventory_test` es la base aislada para las specs HTTP; no la uses para datos reales.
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

### Entorno virtual Python para evaluación y specs

El backend es NestJS/Node.js y se ejecuta con `npm`; Python ejecuta las specs, benchmarks y generadores de reportes, no sustituye `node_modules`.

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

Todas las specs automatizadas se ejecutan con Python. Las pruebas de API son pruebas de caja negra contra NestJS/MySQL; antes de iniciarlas, verifica que el backend esté conectado a `tic_inventory_test`. No las ejecutes contra desarrollo/producción. El runner crea datos identificables y los limpia al terminar.

Desde PowerShell, inicializa el entorno virtual una sola vez (desde la raíz `ATAM`):

```powershell
python -m venv evaluation\.venv
.\evaluation\.venv\Scripts\python.exe -m pip install -r evaluation\requirements.txt
```

#### Specs estructurales

```powershell
Set-Location evaluation
.\.venv\Scripts\python.exe run_specs.py --suite architecture
```

Verifica estructura MVC, modelos TypeORM y MySQL exclusivo, migraciones, puerto de autenticación, operaciones de préstamos y arquitectura C4. No requiere que la API esté levantada.

#### Specs de aceptación HTTP y RBAC

Primero confirma que `tic_inventory_test` existe y está migrada. En la terminal del backend:

```powershell
Set-Location backend\NestJs-SupaBase
$env:DB_NAME = 'tic_inventory_test'
npm run migration:run
npm run start:dev
```

Deja esa terminal abierta. En otra terminal, desde la raíz `ATAM`:

```powershell
Set-Location evaluation
.\.venv\Scripts\python.exe run_specs.py --suite api --confirm-test-db tic_inventory_test
```

El escenario comprueba login y rutas protegidas, registro de usuario aunque el cliente solicite rol admin, validaciones/duplicados y ausencia de fuga de hashes; también verifica permisos RBAC, privacidad de solicitudes, estados pendiente/aprobado/rechazado/devuelto, impacto del stock, falta de stock y cambios de rol con JWT anterior. La confirmación explícita evita ejecutar esta suite por accidente sin seleccionar la base de pruebas.

Para ejecutar ambas suites juntas:

```powershell
.\.venv\Scripts\python.exe run_specs.py --suite all --confirm-test-db tic_inventory_test
```

Cada ejecución imprime los casos y el veredicto; genera `reports\specs\spec_results.json`, `spec_results.csv`, `spec_results.png` y `spec_report.html`. Un error de conexión, autenticación, limpieza o aserción aparece como fallo y devuelve código distinto de cero.

#### Build y comprobación de tipos (Node/TypeScript)

Son verificaciones complementarias; no son specs Python:

```powershell
# Backend
Set-Location ..\backend\NestJs-SupaBase
npx tsc --noEmit -p tsconfig.json
npm run build

# Frontend
Set-Location ..\..\frontend
npm run build
```

#### ATAM Performance — 100 registros concurrentes

Usa una base separada `tic_inventory_perf`; cada registro crea una cuenta de prueba. En una terminal:

```powershell
Set-Location backend\NestJs-SupaBase
$env:DB_NAME = 'tic_inventory_perf'
npm run migration:run
npm run start:dev
```

En otra terminal, desde `ATAM\evaluation`:

```powershell
Set-Location evaluation
.\.venv\Scripts\python.exe atam_performance_test.py --scenario auth-register --base-url http://localhost:3000 --requests 100 --concurrency 100 --threshold-ms 500
```

El script imprime resumen y percentiles; guarda `reports\atam\raw_results.csv`, `summary.json`, `atam_auth_register_latency.png` y `atam_auth_register_report.html`. La gráfica muestra cada petición sobre el eje X, latencia en ms sobre el eje Y y una línea horizontal del umbral. El proceso termina con `0` únicamente si todas las peticiones tuvieron éxito y quedaron bajo 500 ms; si no, reporta el incumplimiento y termina con código `1`.

#### Deuda técnica, diagrama C4 y riesgos

Desde `ATAM\evaluation`:

```powershell
.\.venv\Scripts\python.exe metrics\debt_scanner.py --format text
.\.venv\Scripts\python.exe metrics\debt_scanner.py --format json --output reports\debt.json
.\.venv\Scripts\python.exe generate_c4.py
.\.venv\Scripts\python.exe generate_risk_register.py --format md
.\.venv\Scripts\python.exe generate_risk_register.py --format html
.\.venv\Scripts\python.exe generate_risk_register.py --format json
```

El scanner informa complejidad heurística y archivos extensos; produce `reports\debt\debt_findings.png` y `reports\debt\debt_report.html`, además de JSON si se solicita. Los resultados del riesgo se exportan como Markdown, HTML o JSON. El C4 produce `reports\architecture-c4.html`, con contexto C1 y contenedores C2. Mermaid se carga desde CDN, por lo que su render visual requiere conexión a Internet al abrir el HTML.

## Migraciones y despliegue

TypeORM mantiene `synchronize=false`; el esquema se crea y actualiza mediante migraciones versionadas. Ejecuta `npm run migration:run` después de crear la base MySQL y antes de iniciar la API. La migración inicial puede preparar una base vacía y las siguientes aplican los cambios incrementales. Usa respaldos antes de migrar bases con información.

Para producción:

- `NODE_ENV=production`, `JWT_SECRET` privado de 32+ caracteres, DB externa y `synchronize=false`.
- Aplicar migraciones revisadas antes de desplegar.
- Configurar CORS con los dominios permitidos, TLS/reverse proxy, credenciales reales y logging sin secretos.
- Las entidades TypeORM son los modelos MVC de persistencia y solo soportan MySQL/MariaDB.

## Documentación de arquitectura

- [Plan de implementación y criterios de aceptación](../docs/PLAN_IMPLEMENTACION_AUTH_RBAC.md)
- [Plan de evaluación Python, specs y ATAM](../docs/PLAN_EVALUACION_PYTHON_ATAM.md)
- [Documento C4 y decisiones actuales](../docs/architecture-document.md)
- [Árbol de utilidad ATAM](../docs/utility-tree.md)
- [Diagrama C4 generado en HTML](../evaluation/reports/architecture-c4.html)

