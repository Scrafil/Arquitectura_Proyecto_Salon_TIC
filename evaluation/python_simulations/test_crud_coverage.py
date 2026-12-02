"""
Simulación de arquitectura: Cobertura CRUD

Verifica que cada entidad de negocio tenga sus operaciones CRUD implementadas
en los controladores y servicios correspondientes.
"""

from pathlib import Path

BACKEND_PATH = Path(__file__).resolve().parents[2] / "backend" / "NestJs-SupaBase" / "src"

# Entidades y sus operaciones CRUD esperadas
# Operaciones: CREATE (POST), READ_ALL (GET), READ_ONE (GET :id), UPDATE (PATCH :id), DELETE (DELETE :id)
CRUD_EXPECTED = {
    "users": {
        "controller": "controllers/user.controller.ts",
        "service": "services/user.service.ts",
        "operations": {
            "read_all": "@Get()\n",
            "read_one": "@Get(':id')",
            "update_role": "@Patch(':id')",
            "delete": "@Delete(':id')",
        },
    },
    "persons": {
        "controller": "controllers/person.controller.ts",
        "service": "services/person.service.ts",
        "operations": {
            "create": "@Post()",
            "read_all": "@Get()\n",
            "read_one": "@Get(':id')",
            "update": "@Patch(':id')",
            "delete": "@Delete(':id')",
        },
    },
    "inventory": {
        "controller": "controllers/inventory.controller.ts",
        "service": "services/inventory.service.ts",
        "operations": {
            "create": "@Post()",
            "read_all": "@Get()\n",
            "read_one": "@Get(':id')",
            "update": "@Patch(':id')",
            "delete": "@Delete(':id')",
        },
    },
    "categories": {
        "controller": "controllers/category.controller.ts",
        "service": "services/category.service.ts",
        "operations": {
            "create": "@Post()",
            "read_all": "@Get()\n",
            "read_one": "@Get(':id')",
            "update": "@Patch(':id')",
            "delete": "@Delete(':id')",
        },
    },
    "loans": {
        "controller": "controllers/loan.controller.ts",
        "service": "services/loan.service.ts",
        "operations": {
            "create": "@Post()",
            "read_all": "@Get()\n",
            "read_one": "@Get(':id')",
            "update": "@Patch(':id')",
            "delete": "@Delete(':id')",
            "return": "@Patch(':id/return')",
            "approve": "@Patch(':id/approve')",
            "reject": "@Patch(':id/reject')",
        },
    },
}


def read_file(relative_path):
    full_path = BACKEND_PATH / relative_path
    if not full_path.exists():
        return None
    return full_path.read_text(encoding="utf-8")


def run_crud_validation():
    print("=" * 70)
    print("SIMULACIÓN DE ARQUITECTURA: COBERTURA CRUD")
    print("=" * 70)
    print(f"Ruta del backend: {BACKEND_PATH}\n")

    all_passed = True

    auth_controller = read_file("auth/auth.controller.ts")
    auth_has_registration = bool(auth_controller and "@Post('register')" in auth_controller)
    print("--- Alta de cuenta ---")
    print(f"  [{'OK' if auth_has_registration else 'FALTA'}] Registro público POST /auth/register")
    all_passed = all_passed and auth_has_registration
    print()

    for entity, info in CRUD_EXPECTED.items():
        print(f"--- Entidad: {entity.upper()} ---")
        controller_content = read_file(info["controller"])
        service_content = read_file(info["service"])

        if not controller_content:
            print(f"  [FALTA] Controlador: {info['controller']}")
            all_passed = False
            continue

        if not service_content:
            print(f"  [FALTA] Servicio: {info['service']}")
            all_passed = False
            continue

        entity_ok = True
        for op, pattern in info["operations"].items():
            found = pattern in controller_content
            status = "OK" if found else "FALTA"
            if not found:
                entity_ok = False
                all_passed = False
            print(f"  [{status}] {op.upper():8} -> {pattern.strip()}")

        if entity_ok:
            print(f"  => {entity.upper()}: CRUD COMPLETO")
        else:
            print(f"  => {entity.upper()}: CRUD INCOMPLETO")
        print()

    # Veredicto
    print("=" * 70)
    if all_passed:
        print("[+] VEREDICTO: Cobertura CRUD completa en todas las entidades.")
    else:
        print("[!] VEREDICTO: Falta cobertura CRUD en algunas entidades.")
    print("=" * 70)

    return all_passed


if __name__ == "__main__":
    success = run_crud_validation()
    exit(0 if success else 1)
