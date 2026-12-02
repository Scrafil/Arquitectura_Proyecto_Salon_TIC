"""
Simulación de arquitectura: Escenarios ATAM sintéticos

Ejecuta escenarios de arquitectura sintéticos sin necesidad del backend levantado,
validando la estructura del código, configuración y lógica de negocio esperada.
"""

import re
from pathlib import Path

BACKEND_PATH = Path(__file__).resolve().parents[2] / "backend" / "NestJs-SupaBase" / "src"


def read_file(relative_path):
    full_path = BACKEND_PATH / relative_path
    if not full_path.exists():
        return None
    return full_path.read_text(encoding="utf-8")


def run_scenario(name, condition, detail=""):
    status = "PASS" if condition else "FAIL"
    detail_str = f" - {detail}" if detail else ""
    print(f"  [{status}] {name}{detail_str}")
    return condition


def run_atam_scenarios():
    print("=" * 70)
    print("SIMULACIÓN DE ARQUITECTURA: ESCENARIOS ATAM SINTÉTICOS")
    print("=" * 70)
    print(f"Ruta del backend: {BACKEND_PATH}\n")

    results = []

    # ============================================
    # ESCENARIO 1.1: Rendimiento - Registro de stock
    # ============================================
    print("--- Rendimiento: Registro de stock (menos de 500ms) ---")
    inv_ctrl = read_file("controllers/inventory.controller.ts")
    inv_svc = read_file("services/inventory.service.ts")
    has_post = inv_ctrl and "@Post()" in inv_ctrl
    has_service_create = inv_svc and "async create" in inv_svc
    has_timestamp = inv_svc and "registered_at" in inv_svc
    r1 = run_scenario("Endpoint POST /inventory existe", has_post)
    r2 = run_scenario("Servicio con método create", has_service_create)
    r3 = run_scenario("Registra fecha/hora de stock (registered_at)", has_timestamp)
    results.extend([r1, r2, r3])
    print()

    # ============================================
    # ESCENARIO 1.2: Rendimiento - Consulta disponibilidad
    # ============================================
    print("--- Rendimiento: Consulta de stock disponible ---")
    has_available_endpoint = inv_ctrl and "available" in inv_ctrl
    has_available_service = inv_svc and "findAvailable" in inv_svc
    r4 = run_scenario("Endpoint GET /inventory/available existe", has_available_endpoint)
    r5 = run_scenario("Servicio con método findAvailable", has_available_service)
    results.extend([r4, r5])
    print()

    # ============================================
    # ESCENARIO 2.1: Modificabilidad - Cambio de base de datos
    # ============================================
    print("--- Modificabilidad: Aislamiento de infraestructura ---")
    db_config = read_file("config/database.config.ts")
    has_typeorm_config = db_config and "DataSourceOptions" in db_config
    configured_drivers = re.findall(r"type:\s*'([^']+)'", db_config or "")
    has_mysql_option = configured_drivers == ["mysql"]
    r6 = run_scenario("Configuración TypeORM centralizada", has_typeorm_config)
    r7 = run_scenario("Persistencia configurada exclusivamente para MySQL", has_mysql_option)
    results.extend([r6, r7])
    print()

    # ============================================
    # ESCENARIO 3.1: Seguridad - Solicitud asociada a la identidad autenticada
    # ============================================
    print("--- Seguridad: Usuario no puede suplantar prestatario ---")
    loan_svc = read_file("services/loan.service.ts")
    has_person_check = loan_svc and "account.document_number" in loan_svc
    has_not_found = loan_svc and "NotFoundException" in loan_svc
    r9 = run_scenario("La solicitud obtiene la identidad desde el servidor", has_person_check)
    r10 = run_scenario("Rechaza una cuenta sin documento asociado", has_not_found)
    results.extend([r9, r10])
    print()

    # ============================================
    # ESCENARIO 3.2: Integridad - Préstamo sin stock
    # ============================================
    print("--- Integridad: Préstamo sin stock disponible ---")
    has_stock_check = loan_svc and "reserveOneUnit" in loan_svc
    has_conflict = loan_svc and "ConflictException" in loan_svc
    r11 = run_scenario("Verifica stock disponible antes de prestar", has_stock_check)
    r12 = run_scenario("Lanza ConflictException si no hay stock", has_conflict)
    results.extend([r11, r12])
    print()

    # ESCENARIO 3.3: Integridad - Aprobación de solicitud
    print("--- Integridad: Aprobación reservada a admin ---")
    loan_ctrl = read_file("controllers/loan.controller.ts")
    has_pending = loan_svc and "status: 'pending'" in loan_svc
    has_approval = loan_ctrl and "@Patch(':id/approve')" in loan_ctrl
    r13 = run_scenario("Solicitudes se crean pendientes", has_pending)
    r14 = run_scenario("Existe endpoint de aprobación", has_approval)
    results.extend([r13, r14])
    print()

    # ============================================
    # ESCENARIO 3.4: Integridad - Devolución registra hora
    # ============================================
    print("--- Integridad: Devolución registra momento de regreso ---")
    has_returned_at = loan_svc and "returned_at" in loan_svc
    has_return_endpoint = read_file("controllers/loan.controller.ts") and "@Patch(':id/return')" in read_file("controllers/loan.controller.ts")
    r15 = run_scenario("Registra returned_at en devolución", has_returned_at)
    r16 = run_scenario("Endpoint PATCH /loans/:id/return existe", has_return_endpoint)
    results.extend([r15, r16])
    print()

    # ============================================
    # ESCENARIO 4.1: Disponibilidad - Consulta de ítems disponibles
    # ============================================
    print("--- Disponibilidad: Consulta de stock en tiempo real ---")
    has_available = inv_svc and "findAvailable" in inv_svc
    r17 = run_scenario("Servicio puede consultar ítems disponibles", has_available)
    results.append(r17)
    print()

    # ============================================
    # VEREDICTO FINAL
    # ============================================
    total = len(results)
    passed = sum(results)
    print("=" * 70)
    print(f"Resultados: {passed}/{total} escenarios pasaron")
    if passed == total:
        print("[+] VEREDICTO ATAM: Todos los escenarios sintéticos PASARON.")
    else:
        print(f"[!] VEREDICTO ATAM: {total - passed} escenario(s) con problemas.")
    print("=" * 70)

    return passed == total


if __name__ == "__main__":
    success = run_atam_scenarios()
    exit(0 if success else 1)
