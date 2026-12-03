import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "backend" / "NestJs-SupaBase" / "src"


class ArchitectureSpecs(unittest.TestCase):
    def test_mvc_layers_and_models_exist(self):
        required = [
            "controllers/loan.controller.ts",
            "controllers/inventory.controller.ts",
            "services/loan.service.ts",
            "services/inventory.service.ts",
            "repositories/loan.repository.ts",
            "repositories/inventory.repository.ts",
            "entities/user.entity.ts",
            "entities/inventory.entity.ts",
            "entities/loan.entity.ts",
        ]
        missing = [path for path in required if not (SOURCE / path).is_file()]
        self.assertEqual(missing, [], f"Faltan componentes MVC: {missing}")

    def test_mysql_is_the_only_configured_database_and_schema_sync_is_disabled(self):
        config = (SOURCE / "config" / "database.config.ts").read_text(
            encoding="utf-8"
        )
        database_types = re.findall(r"type:\s*['\"]([^'\"]+)['\"]", config)
        self.assertEqual(database_types, ["mysql"])
        self.assertRegex(config, r"synchronize:\s*false")
        self.assertIn("migrations:", config)

    def test_authentication_service_uses_repository_port(self):
        auth_service = (SOURCE / "auth" / "auth.service.ts").read_text(
            encoding="utf-8"
        )
        port = SOURCE / "domain" / "ports" / "user-repository.port.ts"
        self.assertTrue(port.is_file(), "Falta el puerto UserRepositoryPort")
        self.assertIn("USER_REPOSITORY", auth_service)
        self.assertIn("UserRepositoryPort", auth_service)

    def test_loan_workflow_endpoints_and_atomic_stock_reservation_exist(self):
        controller = (SOURCE / "controllers" / "loan.controller.ts").read_text(
            encoding="utf-8"
        )
        service = (SOURCE / "services" / "loan.service.ts").read_text(
            encoding="utf-8"
        )
        for endpoint in (
            "@Patch(':id/approve')",
            "@Patch(':id/reject')",
            "@Patch(':id/return')",
        ):
            self.assertIn(endpoint, controller)
        self.assertIn("reserveOneUnit", service)
        self.assertIn("status: 'pending'", service)

    def test_c4_generator_describes_project_containers(self):
        generator = (ROOT / "evaluation" / "generate_c4.py").read_text(
            encoding="utf-8"
        )
        for technology in ("React", "NestJS", "MySQL", "RabbitMQ"):
            self.assertIn(technology, generator)


if __name__ == "__main__":
    unittest.main(verbosity=2)
