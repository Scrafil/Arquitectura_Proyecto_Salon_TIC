# Plan de evaluación ejecutable en Python

## Propósito

Consolidar las verificaciones de arquitectura, comportamiento y rendimiento en una experiencia ejecutable desde Python. Cada ejecución debe imprimir el resultado en consola y producir artefactos reproducibles y legibles: JSON/CSV para datos, PNG para métricas y HTML para el informe navegable y los diagramas C4.

La API NestJS y el frontend React siguen siendo el sistema evaluado. Python será el lenguaje de los runners y specs; las specs de comportamiento usarán HTTP contra la API real, no simulaciones estáticas que solo buscan texto en los fuentes.

## Alcance funcional de las specs

1. **Arquitectura y persistencia:** estructura MVC, separación del puerto de autenticación, configuración MySQL exclusiva, migraciones y ausencia de sincronización automática del esquema.
2. **Autenticación y RBAC:** salud pública, rutas protegidas, login/registro, rol `user` asignado por servidor, validación de contraseña, duplicados, ausencia de hashes en respuestas y privilegios administrativos.
3. **Préstamos:** una solicitud de usuario inicia `pending`, no consume stock, solo el administrador puede aprobar/rechazar, la aprobación reserva stock, el rechazo no lo altera, el agotamiento devuelve conflicto, la devolución restaura disponibilidad y cada usuario solo consulta sus solicitudes.
4. **Rendimiento ATAM:** carga concurrente configurable contra `POST /auth/register`, latencia por solicitud y comparación explícita con el umbral de 500 ms. Un resultado que exceda el umbral se informa como incumplimiento y devuelve un código de salida distinto de cero.
5. **Deuda y arquitectura visual:** reporte de deuda técnica, diagramas C4 de contexto/contenedores y registro de riesgos actualizados.

## Diseño de ejecución

- `evaluation/run_specs.py` será el punto de entrada Python para las specs estructurales y de API. Usará `unittest` de la biblioteca estándar y presentará cada escenario en consola.
- Las specs de API serán pruebas de caja negra contra una API ya iniciada. Solo se permitirán contra `tic_inventory_test`, requerirán confirmación explícita de ese nombre y usarán credenciales locales de bootstrap sin imprimirlas. Los datos que creen llevarán identificadores únicos y se limpiarán al finalizar.
- `evaluation/atam_performance_test.py` seguirá siendo el ejecutable de carga. Guardará CSV/JSON y una gráfica de latencia X/Y con línea del umbral; el incumplimiento del umbral será visible, no convertido en éxito.
- `evaluation/generate_c4.py` producirá un HTML autónomo en cuanto a contenido del proyecto, con diagramas Mermaid de contexto y contenedores. El render Mermaid podrá requerir internet si el navegador no tiene Mermaid en caché.
- `evaluation/metrics/debt_scanner.py` continuará como herramienta Python independiente y generará distribución PNG más detalle HTML/JSON; `generate_risk_register.py` exportará su catálogo a Markdown/HTML/JSON.
- El runner de specs generará en `evaluation/reports/specs/` resultados JSON, CSV, una gráfica PNG de PASS/FAIL y un informe HTML con tabla de escenarios, fecha, duración y artefactos.

## Plan de implementación

1. Crear las specs Python estructurales y de aceptación HTTP, con precondiciones explícitas y limpieza de datos.
2. Crear el runner unificado, salidas de consola y reportes HTML/PNG/CSV/JSON.
3. Asegurar que el benchmark ATAM produzca también una gráfica X/Y desde su propio comando.
4. Actualizar el generador C4 para representar la tecnología y persistencia realmente desplegadas.
5. Actualizar README con instalación del entorno virtual, comandos por suite, prerequisitos, ubicación de artefactos y criterios de aceptación.
6. Ejecutar validaciones en el entorno disponible. **Completado:** la cobertura de aceptación Python se verificó contra la API/MySQL aislados; después se retiraron las specs TypeScript/Vitest, sus scripts/dependencias y las simulaciones Python anteriores.

## Comandos objetivo (PowerShell)

Desde `ATAM\evaluation`:

```powershell
# Specs estructurales (no requiere la API ejecutándose)
.\.venv\Scripts\python.exe run_specs.py --suite architecture

# Specs HTTP; iniciar antes la API contra la base aislada tic_inventory_test
.\.venv\Scripts\python.exe run_specs.py --suite api --confirm-test-db tic_inventory_test

# Specs estructurales + API
.\.venv\Scripts\python.exe run_specs.py --suite all --confirm-test-db tic_inventory_test

# Carga: iniciar la API en otra terminal, conectada exclusivamente a tic_inventory_perf
.\.venv\Scripts\python.exe atam_performance_test.py --scenario auth-register --base-url http://localhost:3000 --requests 100 --concurrency 100 --threshold-ms 500

# C4, deuda y riesgos
.\.venv\Scripts\python.exe generate_c4.py
.\.venv\Scripts\python.exe metrics\debt_scanner.py --format json --output reports\debt.json
.\.venv\Scripts\python.exe generate_risk_register.py --format html
```

La suite HTTP no debe conectarse a una base de producción ni a una base con datos valiosos. La prueba ATAM crea una cuenta por petición y debe dirigirse a una base de rendimiento aislada.

## Criterios de aceptación

- Cada suite informa el número de casos ejecutados, PASS, FAIL, errores y duración.
- Fallos de precondición (API no disponible, base no confirmada o credenciales bootstrap ausentes) se reportan claramente; no se convierten en aprobaciones ni skips silenciosos.
- Las salidas de las specs y ATAM incluyen PNG y HTML además de resultados de máquina CSV/JSON.
- El umbral de 500 ms se evalúa sobre las solicitudes exitosas y cada respuesta individual; se reportan p50/p95/p99/máximo.
- Los informes describen exactamente si cada criterio pasó o falló; no declaran aprobado un escenario que incumpla su umbral.
- Los archivos de pruebas antiguos solo se eliminan después de validar la cobertura equivalente y actualizar los comandos documentados.

## Estado de entrega y validación

- Implementados `evaluation/specs/` y `evaluation/run_specs.py`; la ejecución `--suite all` comprobó **6/6 PASS** contra `tic_inventory_test` y generó los cuatro artefactos de reporte.
- El benchmark ATAM ahora genera gráfica X/Y e informe HTML automáticamente. La medición real guardada continúa en **100/100 éxitos, 0/100 bajo 500 ms**; el rendimiento funciona, pero el umbral sigue incumplido.
- El escáner de deuda genera resumen JSON, PNG y HTML; C4 se genera como HTML C1/C2.
- Backend y frontend superaron sus builds y el backend pasó el type-check después de retirar Vitest.
- Los scripts antiguos `evaluation/python_simulations/` y las specs TypeScript/Vitest se retiraron. Las verificaciones actuales y los comandos están descritos en el README del frontend.

## Limitaciones conocidas

- La comprobación de modificabilidad combina inspección estructural con el diseño actual; no puede probar por sí sola una migración real a otro proveedor.
- La validación RabbitMQ sin broker solo prueba la configuración y el comportamiento degradado documentado, no disponibilidad real del broker.
- Los tiempos ATAM dependen de CPU, pool de bcrypt, MySQL, carga de la máquina y red; conservar siempre la medición cruda junto con la gráfica.
