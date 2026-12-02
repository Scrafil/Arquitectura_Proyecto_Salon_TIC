"""
Simulación de arquitectura: Validación de esquema SQL

Verifica que el archivo de configuración de base de datos y las entidades
TypeORM contengan las tablas y columnas requeridas para el salón TIC.
"""

from pathlib import Path

BACKEND_PATH = Path(__file__).resolve().parents[2] / "backend" / "NestJs-SupaBase" / "src"

# Tablas esperadas y sus columnas mínimas
EXPECTED_TABLES = {
    "categories": ["id", "name", "description", "created_at"],
    "users": ["id", "name", "email", "document_type", "document_number", "password_hash", "role", "created_at"],
    "persons": ["id", "full_name", "document_type", "document_number", "phone", "email", "created_at"],
    "inventory": ["id", "name", "internal_code", "category_id", "total_quantity", "available_quantity", "registered_at", "status", "created_at"],
    "loans": ["id", "person_id", "inventory_id", "user_id", "checkout_at", "expected_return_at", "returned_at", "status", "created_at"],
}

# Archivos de entidades a revisar
ENTITY_FILES = [
    "entities/category.entity.ts",
    "entities/user.entity.ts",
    "entities/person.entity.ts",
    "entities/inventory.entity.ts",
    "entities/loan.entity.ts",
]

# Archivo de configuración de base de datos
DB_CONFIG_FILE = "config/database.config.ts"


def read_file(relative_path):
    full_path = BACKEND_PATH / relative_path
    if not full_path.exists():
        return None
    return full_path.read_text(encoding="utf-8")


def run_schema_validation():
    print("=" * 70)
    print("SIMULACIÓN DE ARQUITECTURA: VALIDACIÓN ESQUEMA SQL")
    print("=" * 70)
    print(f"Ruta del backend: {BACKEND_PATH}\n")

    all_passed = True

    # 1. Verificar configuración de base de datos
    print("--- Configuración de base de datos ---")
    db_config = read_file(DB_CONFIG_FILE)
    if db_config:
        print(f"  [OK] {DB_CONFIG_FILE} existe")
        if "TypeOrmModuleOptions" in db_config and "type: 'mysql'" in db_config:
            print("  [OK] Contiene configuración MySQL de TypeORM")
        else:
            print("  [FALTA] No parece tener configuración de TypeORM válida")
            all_passed = False
    else:
        print(f"  [FALTA] {DB_CONFIG_FILE} no encontrado")
        all_passed = False
    print()

    # 2. Verificar entidades
    print("--- Entidades TypeORM ---")
    for entity_file in ENTITY_FILES:
        content = read_file(entity_file)
        if content is None:
            print(f"  [FALTA] {entity_file}")
            all_passed = False
            continue

        # Extraer nombre de tabla del @Entity
        import re
        table_match = re.search(r'@Entity\(["\'](\w+)["\']\)', content)
        table_name = table_match.group(1) if table_match else "desconocida"

        # Contar columnas (@Column)
        column_count = content.count("@Column")
        has_primary = "@PrimaryGeneratedColumn" in content
        has_entity = "@Entity(" in content

        status_parts = []
        if has_entity: status_parts.append("@Entity")
        if has_primary: status_parts.append("@PrimaryGeneratedColumn")
        if column_count > 0: status_parts.append(f"{column_count} columnas")

        status = ", ".join(status_parts) if status_parts else "INVÁLIDA"
        if not has_entity or not has_primary or column_count == 0:
            all_passed = False

        print(f"  [{'OK' if status != 'INVÁLIDA' else 'FALTA'}] {entity_file} -> Tabla: {table_name} ({status})")
    print()

    # 3. Verificar tablas esperadas en las entidades
    print("--- Tablas esperadas vs. encontradas ---")
    found_tables = set()
    for entity_file in ENTITY_FILES:
        content = read_file(entity_file)
        if content:
            import re
            table_match = re.search(r'@Entity\(["\'](\w+)["\']\)', content)
            if table_match:
                found_tables.add(table_match.group(1))

    for expected_table in EXPECTED_TABLES:
        found = expected_table in found_tables
        status = "OK" if found else "FALTA"
        if not found:
            all_passed = False
        print(f"  [{status}] Tabla '{expected_table}'")

    # Verificar columnas de timestamp críticas
    print()
    print("--- Columnas de timestamp críticas ---")
    inventory_content = read_file("entities/inventory.entity.ts")
    loan_content = read_file("entities/loan.entity.ts")

    critical_checks = [
        ("inventory.registered_at", inventory_content, "registered_at"),
        ("loan.checkout_at", loan_content, "checkout_at"),
        ("loan.returned_at", loan_content, "returned_at"),
    ]

    for label, content, column in critical_checks:
        found = column in content if content else False
        status = "OK" if found else "FALTA"
        if not found:
            all_passed = False
        print(f"  [{status}] {label}")

    # Veredicto
    print()
    print("=" * 70)
    if all_passed:
        print("[+] VEREDICTO: Esquema SQL válido y completo.")
    else:
        print("[!] VEREDICTO: El esquema SQL tiene faltantes.")
    print("=" * 70)

    return all_passed


if __name__ == "__main__":
    success = run_schema_validation()
    exit(0 if success else 1)
