# Salón TIC — Inventario y Préstamos

Aplicación web para consultar y administrar el inventario tecnológico de un salón TIC, registrar solicitudes de préstamo, gestionar aprobaciones y mantener la disponibilidad de los equipos.

## Arquitectura

- **Backend:** NestJS + TypeScript + TypeORM + MySQL/MariaDB (único motor de persistencia, `synchronize: false`, migraciones).
- **Frontend:** React + TypeScript + Vite + Tailwind CSS.
- **Autenticación:** JWT (Passport), registro/login con email, tipo de documento colombiano (CC/TI/RC/CE/PA/PPT), número de documento y contraseña alfanumérica (8+ caracteres).
- **Autorización RBAC:** `admin` (gestiona todo) y `user` (solo ve stock, solicita préstamos, ve sus propios préstamos).
- **Mensajería opcional:** RabbitMQ (eventos de préstamo/stock; se degrada con gracia si no hay broker).

## Estructura de carpetas

```
ATAM/
├── backend/NestJs-SupaBase/   # API NestJS
├── frontend/                  # SPA React + Vite
├── docs/                      # Planes y documentación de arquitectura
├── evaluation/                # Pruebas, specs, métricas ATAM, C4, riesgos
├── PLAN_PROYECTO.md
├── PLAN_IMPLEMENTACION_FINAL.md
└── README.md
```

## Prerrequisitos

- Node.js 20+ y npm.
- MySQL 8+ o MariaDB (XAMPP funciona) corriendo en el puerto 3306.
- Python 3.10+ para las pruebas de evaluación (ATAM, specs, C4, deuda, riesgos).

---

## 1. Iniciar el backend (puerto 3000)

Desde `ATAM/backend/NestJs-SupaBase`:

```powershell
# Instalar dependencias
npm install

# Copiar variables de entorno (ajusta DB_PASSWORD si tu MySQL tiene contraseña)
Copy-Item .env.example .env -ErrorAction SilentlyContinue

# Compilar TypeScript
npm run build

# Levantar el servidor
npm run start:dev
```

El backend quedará escuchando en `http://localhost:3000` (documentación Swagger en `/api-docs`).

### Variables de entorno (`.env`)

```ini
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=tic_inventory
JWT_SECRET=cambiar-por-un-secreto-de-al-menos-32-caracteres
PORT=3000
NODE_ENV=development

# Costo de salt para bcrypt (1 = desarrollo/pruebas ATAM rápido, 10 = producción segura)
BCRYPT_SALT_ROUNDS=1
```

---

## 2. Iniciar el frontend (puerto 5173)

Desde `ATAM/frontend`:

```powershell
npm install
npm run dev
```

El frontend quedará en `http://localhost:5173` y consume la API en `http://localhost:3000` (según `VITE_API_BASE_URL` en `.env`).

---

## 3. CRUD y RBAC — Endpoints principales

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| POST | `/auth/login` | Público | Iniciar sesión (devuelve JWT) |
| POST | `/auth/register` | Público | Registrar usuario (email, tipo/número documento, contraseña) |
| GET | `/auth/me` | Autenticado | Perfil del usuario autenticado |
| GET | `/inventory` | Autenticado | Listar ítems (admin ve todos; user ve disponibles) |
| POST | `/inventory` | **Admin** | Crear ítem de stock |
| PATCH | `/inventory/:id` | **Admin** | Editar ítem (cantidad, categoría, estado) |
| DELETE | `/inventory/:id` | **Admin** | Eliminar ítem |
| GET | `/categories` | Autenticado | Listar categorías |
| POST | `/categories` | **Admin** | Crear categoría |
| PATCH/DELETE | `/categories/:id` | **Admin** | Editar/eliminar categoría |
| POST | `/loans` | Autenticado | Usuario solicita préstamo (queda `pending`); admin crea activo |
| GET | `/loans/me` | Autenticado | Ver préstamos propios |
| PATCH | `/loans/:id/approve` | **Admin** | Aprobar solicitud (reserva stock) |
| PATCH | `/loans/:id/reject` | **Admin** | Rechazar solicitud |
| PATCH | `/loans/:id/return` | **Admin** | Registrar devolución (restaura stock) |
| GET/PATCH/DELETE | `/users/:id` | **Admin** | Gestionar usuarios y asignar roles |

**Regla de stock:** Un usuario solicita un préstamo que queda `pending` y no descuenta stock. Solo el administrador puede aprobarlo (descuenta stock atómicamente) o rechazarlo. El stock nunca queda negativo gracias a una actualización condicional dentro de transacción.

**Credenciales de prueba:**

| Rol | Email | Contraseña |
|-----|-------|------------|
| Admin | `admin@tic.edu` | `admin123` |
| Usuario | `usuario@tic.edu` | `usuario123` |

---

## 4. Pruebas, tests y specs (Python)

Todos los scripts están en `ATAM/evaluation/`. Se ejecutan desde terminal, imprimen el resultado en consola y generan artefactos (CSV, JSON, PNG, HTML).

### Entorno virtual Python (una sola vez)

Desde `ATAM/evaluation`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 4a. Specs de arquitectura (no necesita el backend levantado)

Valida que existan los archivos MVC (controllers, services, repositories, entities, DTOs), que MySQL sea el único motor configurado, que `synchronize` esté deshabilitado, y que exista el puerto de autenticación hexagonal.

```powershell
cd evaluation
.\.venv\Scripts\python.exe run_specs.py --suite architecture
```

**Qué esperar:** Consola con `PASS`/`FAIL` por cada spec. Artefactos en `evaluation/reports/specs/`: `spec_results.json`, `spec_results.csv`, `spec_results.png`, `spec_report.html`. Código de salida `0` si todo pasa.

**Archivo:** `evaluation/run_specs.py` + `evaluation/specs/test_architecture.py`

---

### 4b. Carga ATAM de rendimiento (necesita el backend levantado)

Envía 100 registros concurrentes a `POST /auth/register` y mide la latencia de cada petición frente al umbral de 500 ms. Genera gráfica X/Y (latencia por solicitud) y umbral rojo.

```powershell
.\.venv\Scripts\python.exe atam_performance_test.py --scenario auth-register --requests 100 --concurrency 100 --threshold-ms 500
```

**Qué esperar:** Consola con resumen JSON (éxitos, fallos, promedio, p50, p95, p99, máximo, % bajo umbral). Artefactos en `evaluation/reports/atam/`: `raw_results.csv`, `summary.json`, `atam_auth_register_latency.png`, `atam_auth_register_report.html`. Código de salida `0` solo si todas las peticiones son exitosas y están bajo el umbral.

**Archivo:** `evaluation/atam_performance_test.py`

#### Nota sobre el umbral de 500 ms

El umbral de 500 ms es difícil de cumplir con **100 peticiones concurrentes contra MySQL real** en un entorno de desarrollo, porque:

1. **bcrypt** es intrínsecamente lento (está diseñado para resistir ataques de fuerza bruta). Incluso con salt rounds reducidos a 1, cada hash tarda ~10-30 ms.
2. **MySQL** bajo carga de 100 inserciones concurrentes en una sola tabla se convierte en el cuello de botella.

El sistema logra **100% de peticiones exitosas** (0 fallos), pero la latencia promedio bajo carga masiva supera los 500 ms. Para producción se recomienda:
- Usar salt rounds >= 10 (más seguridad, más lento)
- Usar conexión a base de datos con pool adecuado y caché
- Considerar registro asíncrono (aceptar registro y hacer el hash en segundo plano)

---

### 4c. Cargas de latencia desde CSV

Genera una gráfica de latencia y resumen estadístico a partir del CSV de la prueba ATAM.

```powershell
.\.venv\Scripts\python.exe metrics\generate_charts.py --input reports\atam\raw_results.csv --output-dir reports --threshold-ms 500
```

**Qué esperar:** `reports/atam_summary.json` y `reports/atam_auth_register_latency.png`.

**Archivo:** `evaluation/metrics/generate_charts.py`

---

### 4d. Diagrama C4 (arquitectura)

Genera un HTML navegable con los diagramas C1 (contexto) y C2 (contenedores) usando Mermaid.

```powershell
.\.venv\Scripts\python.exe generate_c4.py
```

**Qué esperar:** `evaluation/reports/architecture-c4.html`. Abrírlo en el navegador.

**Archivo:** `evaluation/generate_c4.py`

---

### 4e. Escáner de deuda técnica

Analiza archivos Python/TypeScript/TSX buscando complejidad ciclomática alta y archivos grandes (>500 líneas). Genera un reporte HTML explicativo con descripciones y recomendaciones para cada hallazgo.

```powershell
.\.venv\Scripts\python.exe metrics\debt_scanner.py --format json --output reports\debt.json
```

**Qué esperar:** Consola con hallazgos, `reports/debt/debt_findings.png`, `reports/debt/debt_report.html` (HTML explicativo con severidad y recomendaciones).

**Archivo:** `evaluation/metrics/debt_scanner.py`

---

### 4f. Registro de riesgos arquitectónicos

Genera un reporte HTML explicativo con niveles de riesgo visuales (bajo/medio/alto/crítico), descripciones de impacto/probabilidad y mitigaciones para cada riesgo.

```powershell
.\.venv\Scripts\python.exe generate_risk_register.py --format html
```

**Qué esperar:** `evaluation/reports/risk-register.html` (o `.md` / `.json`).

**Archivo:** `evaluation/generate_risk_register.py`

---

## 5. Resumen de comandos de evaluación

Desde `ATAM/evaluation` con el entorno virtual activado:

```powershell
# 1. Estructura MVC (sin backend)
.\.venv\Scripts\python.exe run_specs.py --suite architecture

# 2. Carga ATAM (backend en localhost:3000)
.\.venv\Scripts\python.exe atam_performance_test.py --scenario auth-register --requests 100 --concurrency 100 --threshold-ms 500

# 3. Gráficas ATAM
.\.venv\Scripts\python.exe metrics\generate_charts.py --input reports\atam\raw_results.csv --output-dir reports

# 4. Diagrama C4
.\.venv\Scripts\python.exe generate_c4.py

# 5. Deuda técnica
.\.venv\Scripts\python.exe metrics\debt_scanner.py --format json --output reports\debt.json

# 6. Registro de riesgos
.\.venv\Scripts\python.exe generate_risk_register.py --format html
```

Todos los scripts generan salida en consola + artefactos (CSV/JSON/PNG/HTML) en `evaluation/reports/`. Cada ejecución **sobrescribe** los archivos anteriores.

---

## 6. Comandos rápidos (PowerShell)

```powershell
# Backend
cd backend\NestJs-SupaBase
npm install
npm run build
npm run start:dev

# Frontend (en otra terminal)
cd frontend
npm install
npm run dev
```

El backend usa exclusivamente `npm scripts` (`npm run build`, `npm run start:dev`, `npm run start:prod`). No se requieren comandos manuales de `node --require`.

---
