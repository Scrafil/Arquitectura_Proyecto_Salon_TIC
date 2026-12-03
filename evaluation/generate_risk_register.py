"""Genera el informe del registro de riesgos desde evaluation/data/risk_register.json.

Produce reportes en Markdown, JSON y HTML. El HTML es explicativo, con niveles de
riesgo visuales, descripciones claras de impacto/probabilidad y recomendaciones
prácticas para cada riesgo.
"""

import argparse
import html
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DEFAULT_SOURCE = ROOT / "data" / "risk_register.json"
DEFAULT_OUTPUT = ROOT / "reports" / "risk-register"


PROBABILITY_ORDER = {"Baja": 1, "Media": 2, "Alta": 3, "Muy Alta": 4}
IMPACT_ORDER = {"Bajo": 1, "Medio": 2, "Alto": 3, "Crítico": 4}

SEVERITY_COLORS = {
    ("Baja", "Bajo"): ("#10b981", "Bajo"),      # verde
    ("Media", "Bajo"): ("#10b981", "Bajo"),
    ("Baja", "Medio"): ("#10b981", "Bajo"),
    ("Media", "Medio"): ("#f59e0b", "Medio"),   # ámbar
    ("Baja", "Alto"): ("#f59e0b", "Medio"),
    ("Alta", "Bajo"): ("#f59e0b", "Medio"),
    ("Media", "Alto"): ("#f59e0b", "Medio"),
    ("Alta", "Medio"): ("#f59e0b", "Medio"),
    ("Baja", "Crítico"): ("#f59e0b", "Medio"),
    ("Alta", "Alto"): ("#ef4444", "Alto"),      # rojo
    ("Media", "Crítico"): ("#ef4444", "Alto"),
    ("Alta", "Crítico"): ("#ef4444", "Alto"),
    ("Muy Alta", "Alto"): ("#ef4444", "Alto"),
    ("Muy Alta", "Medio"): ("#ef4444", "Alto"),
    ("Muy Alta", "Crítico"): ("#7f1d1d", "Crítico"),  # rojo oscuro
}

STATUS_COLORS = {
    "Abierto": "#ef4444",
    "En seguimiento": "#f59e0b",
    "Mitigación implementada; validar en CI": "#3b82f6",
    "Pendiente de medición MySQL": "#f59e0b",
    "Mitigado": "#10b981",
}


def _severity(probability: str, impact: str) -> tuple[str, str]:
    """Devuelve (color, nivel) basado en probabilidad e impacto."""
    return SEVERITY_COLORS.get((probability, impact), ("#94a3b8", "Indeterminado"))


def _status_color(status: str) -> str:
    return STATUS_COLORS.get(status, "#94a3b8")


def render_markdown(risks: list[dict]) -> str:
    lines = [
        "# Registro de riesgos arquitectónicos — Salón TIC",
        "",
        "| ID | Riesgo | Probabilidad | Impacto | Nivel | Mitigación | Responsable | Estado |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for risk in risks:
        prob = risk.get("probability", "—")
        imp = risk.get("impact", "—")
        color, level = _severity(prob, imp)
        values = [
            risk.get("id", "—"),
            risk.get("title", "—"),
            prob,
            imp,
            f"{level}",
            risk.get("mitigation", "—").replace("|", "\\|").replace("\n", " "),
            risk.get("owner", "—"),
            risk.get("status", "—"),
        ]
        lines.append("| " + " | ".join(values) + " |")
    lines.append("")
    return "\n".join(lines)


def _build_html_report(risks: list[dict]) -> str:
    """Construye el HTML explicativo del registro de riesgos."""
    # Ordenar por severidad (probabilidad e impacto)
    sorted_risks = sorted(
        risks,
        key=lambda r: (
            PROBABILITY_ORDER.get(r.get("probability", "Baja"), 1),
            IMPACT_ORDER.get(r.get("impact", "Bajo"), 1),
        ),
        reverse=True,
    )

    rows = ""
    for risk in sorted_risks:
        prob = risk.get("probability", "—")
        imp = risk.get("impact", "—")
        color, level = _severity(prob, imp)
        status_color = _status_color(risk.get("status", "—"))
        rel_desc = risk.get("description", "—")
        mitigation = risk.get("mitigation", "—")
        owner = risk.get("owner", "—")
        status = risk.get("status", "—")

        rows += f"""
        <tr>
            <td style="font-weight:bold;color:#1e293b">{html.escape(risk.get('id', '—'))}</td>
            <td>{html.escape(risk.get('title', '—'))}</td>
            <td>{html.escape(rel_desc)}</td>
            <td><span style="color:{_status_color(prob)};font-weight:bold">{html.escape(prob)}</span></td>
            <td><span style="color:{_status_color(imp)};font-weight:bold">{html.escape(imp)}</span></td>
            <td><span style="color:{color};font-weight:bold">{level}</span></td>
            <td>{html.escape(mitigation)}</td>
            <td>{html.escape(owner)}</td>
            <td><span style="background:{status_color}20;color:{status_color};padding:2px 6px;border-radius:4px;font-size:0.85rem">{html.escape(status)}</span></td>
        </tr>
        """

    html_content = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Registro de Riesgos Arquitectónicos — Salón TIC</title>
  <style>
    body {{
      font: 15px system-ui, -apple-system, sans-serif;
      background: #f8fafc;
      color: #1e293b;
      margin: 0;
      padding: 0;
    }}
    .container {{
      max-width: 1400px;
      margin: 0 auto;
      padding: 2rem;
    }}
    header {{
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      color: #fff;
      padding: 2rem;
      border-radius: 12px 12px 0 0;
      margin-bottom: 2rem;
    }}
    header h1 {{
      margin: 0;
      font-size: 1.75rem;
      font-weight: 700;
    }}
    header p {{
      margin: 0.5rem 0 0;
      color: #cbd5e1;
      font-size: 1rem;
    }}
    .stats {{
      display: flex;
      gap: 1rem;
      margin-bottom: 2rem;
    }}
    .stat-card {{
      flex: 1;
      background: #fff;
      padding: 1.5rem;
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
      border-left: 4px solid #3b82f6;
    }}
    .stat-card h3 {{
      margin: 0 0 0.5rem;
      font-size: 0.875rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
    }}
    .stat-card p {{
      margin: 0;
      font-size: 2rem;
      font-weight: 800;
      color: #1e293b;
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      background: #fff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
    }}
    th, td {{
      padding: 1rem;
      text-align: left;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }}
    th {{
      background: #f1f5f9;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      font-size: 0.75rem;
      letter-spacing: 0.05em;
    }}
    tr:last-child td {{ border-bottom: none; }}
    tr:hover {{ background: #f8fafc; }}
    .legend {{
      display: flex;
      gap: 1rem;
      margin-bottom: 1.5rem;
      flex-wrap: wrap;
    }}
    .legend-item {{
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }}
    .legend-dot {{
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }}
    .guide {{
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 2rem;
    }}
    .guide h3 {{
      margin: 0 0 0.5rem;
      font-size: 1rem;
      color: #1e40af;
    }}
    .guide p {{
      margin: 0;
      font-size: 0.95rem;
      color: #1e293b;
      line-height: 1.5;
    }}
    .footer {{
      margin-top: 3rem;
      padding-top: 1rem;
      border-top: 1px solid #e2e8f0;
      color: #64748b;
      font-size: 0.875rem;
    }}
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>⚠️ Registro de Riesgos Arquitectónicos</h1>
      <p>Análisis de riesgos del sistema Salón TIC — niveles, mitigación y responsables</p>
    </header>

    <div class="stats">
      <div class="stat-card">
        <h3>Riesgos Totales</h3>
        <p>{len(risks)}</p>
      </div>
      <div class="stat-card">
        <h3>Nivel Alto / Crítico</h3>
        <p>{sum(1 for r in risks if _severity(r.get('probability','Baja'), r.get('impact','Bajo'))[1] in ('Alto', 'Crítico'))}</p>
      </div>
      <div class="stat-card">
        <h3>Abiertos</h3>
        <p>{sum(1 for r in risks if 'Abierto' in r.get('status', ''))}</p>
      </div>
    </div>

    <div class="legend">
      <div class="legend-item"><div class="legend-dot" style="background:#7f1d1d"></div> <span>Crítico</span></div>
      <div class="legend-item"><div class="legend-dot" style="background:#ef4444"></div> <span>Alto</span></div>
      <div class="legend-item"><div class="legend-dot" style="background:#f59e0b"></div> <span>Medio</span></div>
      <div class="legend-item"><div class="legend-dot" style="background:#10b981"></div> <span>Bajo</span></div>
    </div>

    <div class="guide">
      <h3>📖 Cómo leer este reporte</h3>
      <p>
        Cada fila representa un riesgo identificado en la arquitectura. La columna
        <strong>Nivel</strong> combina <strong>Probabilidad</strong> y <strong>Impacto</strong>.
        Los estados indican si el riesgo está siendo monitoreado, ya tiene mitigación
        implementada o requiere medición adicional.
      </p>
    </div>

    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Riesgo</th>
          <th>Descripción</th>
          <th>Probabilidad</th>
          <th>Impacto</th>
          <th>Nivel</th>
          <th>Mitigación</th>
          <th>Responsable</th>
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>

    <footer class="footer">
      <p>Generado por el registro de riesgos — Salón TIC</p>
    </footer>
  </div>
</body>
</html>"""

    return html_content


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
        content = _build_html_report(risks)
    output.write_text(content, encoding="utf-8")
    print(f"Registro generado: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
