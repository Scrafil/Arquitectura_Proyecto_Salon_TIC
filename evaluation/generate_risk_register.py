"""Genera el informe del registro de riesgos desde evaluation/data/risk_register.json."""

import argparse
import html
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DEFAULT_SOURCE = ROOT / "data" / "risk_register.json"
DEFAULT_OUTPUT = ROOT / "reports" / "risk-register"


def render_markdown(risks: list[dict]) -> str:
    lines = [
        "# Registro de riesgos arquitectónicos",
        "",
        "| ID | Riesgo | Probabilidad | Impacto | Mitigación | Responsable | Estado |",
        "|---|---|---|---|---|---|---|",
    ]
    for risk in risks:
        values = [
            risk[key].replace("|", "\\|").replace("\n", " ")
            for key in ("id", "title", "probability", "impact", "mitigation", "owner", "status")
        ]
        lines.append("| " + " | ".join(values) + " |")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--format", choices=["md", "html", "json"], default="md")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    try:
        risks = json.loads(args.source.read_text(encoding="utf-8"))
        if not isinstance(risks, list) or not all(
            isinstance(risk, dict)
            and all(key in risk for key in ("id", "title", "description", "probability", "impact", "mitigation", "owner", "status"))
            for risk in risks
        ):
            raise ValueError("El catálogo no contiene los campos requeridos.")
    except (OSError, json.JSONDecodeError, ValueError) as error:
        parser.error(f"No se pudo leer el registro: {error}")

    extension = {"md": ".md", "html": ".html", "json": ".json"}[args.format]
    output = args.output or DEFAULT_OUTPUT.with_suffix(extension)
    output.parent.mkdir(parents=True, exist_ok=True)

    if args.format == "md":
        content = render_markdown(risks)
    elif args.format == "json":
        content = json.dumps(risks, indent=2, ensure_ascii=False)
    else:
        rows = "".join(
            "<tr>" + "".join(
                f"<td>{html.escape(str(risk[key]))}</td>"
                for key in ("id", "title", "description", "probability", "impact", "mitigation", "owner", "status")
            ) + "</tr>"
            for risk in risks
        )
        content = (
            "<!doctype html><html lang=\"es\"><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
            "<title>Registro de riesgos</title><style>"
            "body{font:15px system-ui;margin:2rem;color:#172033}table{border-collapse:collapse;width:100%}"
            "td,th{border:1px solid #ccd;padding:.6rem;text-align:left;vertical-align:top}"
            "</style><h1>Registro de riesgos arquitectónicos</h1><table><thead><tr>"
            "<th>ID</th><th>Riesgo</th><th>Descripción</th><th>Probabilidad</th><th>Impacto</th>"
            "<th>Mitigación</th><th>Responsable</th><th>Estado</th></tr></thead>"
            f"<tbody>{rows}</tbody></table></html>"
        )
    output.write_text(content, encoding="utf-8")
    print(f"Registro generado: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
