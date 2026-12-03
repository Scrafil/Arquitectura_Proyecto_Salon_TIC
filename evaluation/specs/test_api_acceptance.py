import json
import os
import urllib.error
import urllib.request
import unittest
import uuid
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "backend" / "NestJs-SupaBase"


def local_environment():
    values = {}
    env_file = BACKEND / ".env"
    if env_file.is_file():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            key, value = stripped.split("=", 1)
            values[key.strip()] = value.strip().strip("\"'")
    values.update(os.environ)
    return values


def request_json(base_url, method, path, payload=None, token=None):
    headers = {"Accept": "application/json"}
    body = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(payload).encode("utf-8")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    request = urllib.request.Request(
        f"{base_url.rstrip('/')}{path}",
        data=body,
        headers=headers,
        method=method,
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            response_body = response.read()
            status = response.status
    except urllib.error.HTTPError as error:
        response_body = error.read()
        status = error.code
    except urllib.error.URLError as error:
        raise RuntimeError(f"No se pudo conectar con la API: {error.reason}") from error

    if not response_body:
        return status, None
    try:
        return status, json.loads(response_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return status, response_body.decode("utf-8", errors="replace")


class ApiAcceptanceSpecs(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if os.environ.get("ATAM_TEST_DB_CONFIRMED") != "tic_inventory_test":
            raise RuntimeError(
                "Confirma la base aislada con --confirm-test-db tic_inventory_test"
            )
        environment = local_environment()
        cls.base_url = os.environ.get(
            "ATAM_API_BASE_URL", "http://127.0.0.1:3000"
        )
        email = environment.get("BOOTSTRAP_ADMIN_EMAIL", "").strip()
        password = environment.get("BOOTSTRAP_ADMIN_PASSWORD", "")
        if not email or not password:
            raise RuntimeError(
                "Configura BOOTSTRAP_ADMIN_EMAIL y BOOTSTRAP_ADMIN_PASSWORD "
                "para la instancia de pruebas en el .env local"
            )

        status, response = request_json(
            cls.base_url,
            "POST",
            "/auth/login",
            {"email": email, "password": password},
        )
        if status != 200 or not isinstance(response, dict):
            raise RuntimeError(
                f"No se pudo autenticar el admin de pruebas (HTTP {status})"
            )
        cls.admin_token = response.get("access_token")
        if not cls.admin_token or response.get("user", {}).get("role") != "admin":
            raise RuntimeError("La cuenta de bootstrap no tiene rol admin")

    def call(self, method, path, payload=None, token=None):
        return request_json(
            self.base_url, method, path, payload=payload, token=token
        )

    def test_auth_rbac_and_loan_lifecycle(self):
        suffix = uuid.uuid4().hex[:12]
        email_a = f"py-spec-a-{suffix}@example.test"
        email_b = f"py-spec-b-{suffix}@example.test"
        document_a = str(10_000_000 + int(suffix[:8], 16) % 89_999_999)
        document_b = str(10_000_000 + (int(suffix[4:], 16) % 89_999_999))
        category_ids = []
        inventory_id = None
        user_ids = []
        loan_ids = []
        person_ids = []

        def verify(status, expected, label):
            self.assertEqual(status, expected, f"{label}; recibido HTTP {status}")

        def cleanup():
            cleanup_errors = []
            for loan_id in loan_ids:
                try:
                    status, loan = self.call(
                        "GET", f"/loans/{loan_id}", token=self.admin_token
                    )
                    if status == 200 and isinstance(loan, dict):
                        if loan.get("status") == "pending":
                            status, _ = self.call(
                                "PATCH",
                                f"/loans/{loan_id}/reject",
                                {},
                                token=self.admin_token,
                            )
                        elif loan.get("status") == "active":
                            status, _ = self.call(
                                "PATCH",
                                f"/loans/{loan_id}/return",
                                {},
                                token=self.admin_token,
                            )
                    if status not in (200, 404):
                        cleanup_errors.append(
                            f"resolve loan {loan_id}: HTTP {status}"
                        )
                    status, _ = self.call(
                        "DELETE", f"/loans/{loan_id}", token=self.admin_token
                    )
                    if status not in (200, 404):
                        cleanup_errors.append(f"loan {loan_id}: HTTP {status}")
                except RuntimeError as error:
                    cleanup_errors.append(str(error))
            for document in (document_a, document_b):
                try:
                    status, person = self.call(
                        "GET",
                        f"/persons/document/{document}",
                        token=self.admin_token,
                    )
                    if status == 200 and isinstance(person, dict) and person.get("id"):
                        person_ids.append(person["id"])
                    elif status != 404:
                        cleanup_errors.append(
                            f"lookup person {document}: HTTP {status}"
                        )
                except RuntimeError as error:
                    cleanup_errors.append(str(error))
            for person_id in set(person_ids):
                try:
                    status, _ = self.call(
                        "DELETE", f"/persons/{person_id}", token=self.admin_token
                    )
                    if status not in (200, 404):
                        cleanup_errors.append(f"person {person_id}: HTTP {status}")
                except RuntimeError as error:
                    cleanup_errors.append(str(error))
            if inventory_id:
                try:
                    status, _ = self.call(
                        "DELETE", f"/inventory/{inventory_id}", token=self.admin_token
                    )
                    if status not in (200, 404):
                        cleanup_errors.append(f"inventory {inventory_id}: HTTP {status}")
                except RuntimeError as error:
                    cleanup_errors.append(str(error))
            for created_category_id in set(category_ids):
                try:
                    status, _ = self.call(
                        "DELETE",
                        f"/categories/{created_category_id}",
                        token=self.admin_token,
                    )
                    if status not in (200, 404):
                        cleanup_errors.append(
                            f"category {created_category_id}: HTTP {status}"
                        )
                except RuntimeError as error:
                    cleanup_errors.append(str(error))
            for user_id in user_ids:
                try:
                    status, _ = self.call(
                        "DELETE", f"/users/{user_id}", token=self.admin_token
                    )
                    if status not in (200, 404):
                        cleanup_errors.append(f"user {user_id}: HTTP {status}")
                except RuntimeError as error:
                    cleanup_errors.append(str(error))
            if cleanup_errors:
                self.fail("No se pudieron limpiar datos de prueba: " + "; ".join(cleanup_errors))

        try:
            status, health = self.call("GET", "/health")
            verify(status, 200, "Health")
            self.assertEqual(health.get("status"), "ok")

            status, _ = self.call("GET", "/inventory")
            verify(status, 401, "Inventario requiere autenticación")

            status, registration_a = self.call(
                "POST",
                "/auth/register",
                {
                    "email": email_a,
                    "document_type": "CC",
                    "document_number": document_a,
                    "password": "PythonSpec123",
                    "role": "admin",
                },
            )
            verify(status, 201, "Registro usuario A")
            user_a = registration_a["user"]
            token_a = registration_a["access_token"]
            user_ids.append(user_a["id"])
            self.assertEqual(user_a["role"], "user")
            self.assertNotIn("password_hash", registration_a)
            self.assertNotIn("password_hash", user_a)

            status, _ = self.call(
                "POST",
                "/auth/register",
                {
                    "email": email_a,
                    "document_type": "CC",
                    "document_number": document_a,
                    "password": "PythonSpec123",
                },
            )
            verify(status, 409, "Registro duplicado")

            status, _ = self.call(
                "POST",
                "/auth/register",
                {
                    "email": f"invalid-{suffix}@example.test",
                    "document_type": "CC",
                    "document_number": document_a + "1",
                    "password": "short",
                },
            )
            verify(status, 400, "Contraseña inválida")

            status, registration_b = self.call(
                "POST",
                "/auth/register",
                {
                    "email": email_b,
                    "document_type": "CC",
                    "document_number": document_b,
                    "password": "PythonSpec456",
                },
            )
            verify(status, 201, "Registro usuario B")
            user_b = registration_b["user"]
            token_b = registration_b["access_token"]
            user_ids.append(user_b["id"])

            status, _ = self.call(
                "POST",
                "/categories",
                {"name": f"Forbidden-{suffix}"},
                token=token_a,
            )
            verify(status, 403, "Usuario no administra categorías")

            status, category = self.call(
                "POST",
                "/categories",
                {"name": f"PySpec-{suffix}"},
                token=self.admin_token,
            )
            verify(status, 201, "Crear categoría admin")
            category_id = category["id"]
            category_ids.append(category_id)

            status, inventory = self.call(
                "POST",
                "/inventory",
                {
                    "name": f"Python test item {suffix}",
                    "internal_code": f"PY-{suffix}",
                    "category_id": category_id,
                    "total_quantity": 3,
                },
                token=self.admin_token,
            )
            verify(status, 201, "Crear ítem admin")
            inventory_id = inventory["id"]

            status, oversized_request = self.call(
                "POST",
                "/loans",
                {"inventory_id": inventory_id, "quantity": 4},
                token=token_a,
            )
            verify(status, 409, "No solicitar más unidades que el stock")

            status, request_a = self.call(
                "POST",
                "/loans",
                {
                    "inventory_id": inventory_id,
                    "quantity": 2,
                    "borrower_user_id": 999999,
                },
                token=token_a,
            )
            verify(status, 201, "Usuario solicita préstamo")
            loan_ids.append(request_a["id"])
            self.assertEqual(request_a["status"], "pending")
            self.assertEqual(request_a["quantity"], 2)
            self.assertIsNone(request_a["checkout_at"])

            status, duplicate_request = self.call(
                "POST",
                "/loans",
                {"inventory_id": inventory_id},
                token=token_a,
            )
            verify(status, 409, "No duplicar solicitud pendiente")

            status, request_b = self.call(
                "POST",
                "/loans",
                {"inventory_id": inventory_id, "quantity": 2},
                token=token_b,
            )
            verify(status, 201, "Usuario B solicita préstamo")
            loan_ids.append(request_b["id"])

            status, inventory_state = self.call(
                "GET", f"/inventory/{inventory_id}", token=token_a
            )
            verify(status, 200, "Consultar disponibilidad")
            self.assertEqual(inventory_state["available_quantity"], 3)

            status, own_loans = self.call("GET", "/loans/me", token=token_a)
            verify(status, 200, "Consultar solicitudes propias")
            self.assertEqual([loan["id"] for loan in own_loans], [request_a["id"]])

            status, _ = self.call("GET", "/loans", token=token_a)
            verify(status, 403, "Usuario no consulta préstamos globales")
            status, _ = self.call(
                "GET", f"/loans/{request_b['id']}", token=token_a
            )
            verify(status, 404, "Usuario no ve préstamo ajeno")

            status, rejected = self.call(
                "PATCH",
                f"/loans/{request_b['id']}/reject",
                {},
                token=self.admin_token,
            )
            verify(status, 200, "Administrador rechaza solicitud")
            self.assertEqual(rejected["status"], "rejected")

            status, inventory_state = self.call(
                "GET", f"/inventory/{inventory_id}", token=token_a
            )
            verify(status, 200, "Rechazo no consume stock")
            self.assertEqual(inventory_state["available_quantity"], 3)

            status, request_b_again = self.call(
                "POST",
                "/loans",
                {"inventory_id": inventory_id, "quantity": 2},
                token=token_b,
            )
            verify(status, 201, "Permitir nueva solicitud tras rechazo")
            loan_ids.append(request_b_again["id"])

            status, approved = self.call(
                "PATCH",
                f"/loans/{request_a['id']}/approve",
                {},
                token=self.admin_token,
            )
            verify(status, 200, "Administrador aprueba solicitud")
            self.assertEqual(approved["status"], "active")

            status, inventory_state = self.call(
                "GET", f"/inventory/{inventory_id}", token=token_a
            )
            verify(status, 200, "Aprobación reserva stock")
            self.assertEqual(inventory_state["available_quantity"], 1)

            status, _ = self.call(
                "PATCH",
                f"/loans/{request_b_again['id']}/approve",
                {},
                token=self.admin_token,
            )
            verify(status, 409, "No aprobar sin stock disponible")

            status, demoted_attempt = self.call(
                "POST",
                "/categories",
                {"name": f"Still-user-{suffix}"},
                token=token_a,
            )
            verify(status, 403, "JWT de usuario no obtiene permisos de admin")

            status, _ = self.call(
                "PATCH",
                f"/users/{user_a['id']}",
                {"role": "admin"},
                token=self.admin_token,
            )
            verify(status, 200, "Administrador asigna rol")
            status, promoted = self.call(
                "POST",
                "/categories",
                {"name": f"Promoted-{suffix}"},
                token=token_a,
            )
            verify(status, 201, "Token refleja rol actualizado")
            promoted_category_id = promoted["id"]
            category_ids.append(promoted_category_id)

            status, _ = self.call(
                "PATCH",
                f"/users/{user_a['id']}",
                {"role": "user"},
                token=self.admin_token,
            )
            verify(status, 200, "Administrador revoca rol")
            status, _ = self.call(
                "POST",
                "/categories",
                {"name": f"Demoted-{suffix}"},
                token=token_a,
            )
            verify(status, 403, "Token antiguo no conserva admin")

            status, returned = self.call(
                "PATCH",
                f"/loans/{request_a['id']}/return",
                {},
                token=self.admin_token,
            )
            verify(status, 200, "Administrador registra devolución")
            self.assertEqual(returned["status"], "returned")
            self.assertIsNotNone(returned["returned_at"])

            status, inventory_state = self.call(
                "GET", f"/inventory/{inventory_id}", token=token_a
            )
            verify(status, 200, "Devolución restaura disponibilidad")
            self.assertEqual(inventory_state["available_quantity"], 3)

            status, users = self.call("GET", "/users", token=self.admin_token)
            verify(status, 200, "Admin consulta usuarios sin hashes")
            serialized_users = json.dumps(users)
            self.assertNotIn("password_hash", serialized_users)

        finally:
            cleanup()


if __name__ == "__main__":
    unittest.main(verbosity=2)
