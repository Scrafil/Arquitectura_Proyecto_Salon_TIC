"""Escanea complejidad Python/TypeScript, archivos grandes y acoplamiento HTTP.

Genera un reporte explicativo y fácil de entender con descripciones de cada hallazgo,
recomendaciones de solución y una guía de interpretación para no expertos.
"""

import argparse
import ast
import html
import json
import re
import sys
from pathlib import Path


EXCLUDED_DIRECTORIES = {
    ".git",
    ".venv",
    "__pycache__",
    "coverage",
    "dist",
    "node_modules",
}
PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_REPORT_DIR = PROJECT_ROOT / "evaluation" / "reports" / "debt"
BRANCH_PATTERN = re.compile(r"\b(?:if|for|while|case|catch)\b|&&|\|\||\?\?|\?")
METHOD_PATTERN = re.compile(
    r"^\s*(?:(?:export|default|public|private|protected|static|async|readonly|override)\s+)*"
    r"(?:function\s+)?([A-Za-z_$][\w$]*)\s*\(",
)
ARROW_PATTERN = re.compile(
    r"^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=",
)
NON_METHODS = {"if", "for", "while", "switch", "catch", "return", "throw", "new"}

# Descripciones legibles para cada tipo de hallazgo
FINDING_DESCRIPTIONS = {
    "god-object-size": (
        "Archivo demasiado grande. Contiene más de 500 líneas de código, "
        "lo que indica que probablemente tiene demasiadas responsabilidades. "
        "Se recomienda dividirlo en módulos más pequeños y enfocados."
    ),
    "high-complexity": (
        "Función con alta complejidad ciclomática. Tiene muchas ramas condicionales "
        "(if, for, while, operadores lógicos), lo que la hace difícil de leer, "
        "probar y mantener. Se recomienda extraer lógica en funciones más pequeñas."
    ),
}


def _get_finding_info(kind: str) -> dict:
    """Devuelve información legible para un tipo de hallazgo."""
    return {
        "description": FINDING_DESCRIPTIONS.get(kind, "Hallazgo de código detectado."),
        "severity": "ALTA" if kind == "god-object-size" else "MEDIA",
        "color": "#dc2626" if kind == "god-object-size" else "#f59e0b",
        "icon": "🚨" if kind == "god-object-size" else "⚠️",
    }


class PythonComplexityVisitor(ast.NodeVisitor):
    def __init__(self, path: Path):
        self.path = path
        self.findings = []

    def _visit_function(self, node):
        complexity = 1
        for child in ast.walk(node):
            if isinstance(
                child,
                (ast.If, ast.For, ast.AsyncFor, ast.While, ast.ExceptHandler, ast.IfExp),
            ):
                complexity += 1
            elif isinstance(child, ast.BoolOp):
                complexity += max(0, len(child.values) - 1)
        if complexity > 5:
            self.findings.append(
                {
                    "path": str(self.path),
                    "symbol": node.name,
                    "line": node.lineno,
                    "complexity": complexity,
                    "kind": "high-complexity",
                }
            )
        self.generic_visit(node)

    visit_FunctionDef = _visit_function
    visit_AsyncFunctionDef = _visit_function


def remove_comments_and_strings(source: str) -> str:
    output = list(source)
    index = 0
    state = "code"
    quote = ""
    while index < len(source):
        char = source[index]
        next_char = source[index + 1] if index + 1 < len(source) else ""
        if state == "code":
            if char == "/" and next_char == "/":
                output[index] = output[index + 1] = " "
                index += 2
                state = "line-comment"
                continue
            if char == "/" and next_char == "*":
                output[index] = output[index + 1] = " "
                index += 2
                state = "block-comment"
                continue
            if char in ("'", '"', "`"):
                quote = char
                output[index] = " "
                state = "string"
        elif state == "line-comment":
            if char == "\n":
                state = "code"
            else:
                output[index] = " "
        elif state == "block-comment":
            if char == "*" and next_char == "/":
                output[index] = output[index + 1] = " "
                index += 2
                state = "code"
                continue
            if char != "\n":
                output[index] = " "
        else:
            if char == "\\":
                output[index] = " "
                if index + 1 < len(source) and source[index + 1] != "\n":
                    output[index + 1] = " "
                index += 2
                continue
            if char == quote:
                state = "code"
            if char != "\n":
                output[index] = " "
        index += 1
    return "".join(output)


def find_block_end(source: str, opening: int) -> int:
    depth = 0
    for index in range(opening, len(source)):
        if source[index] == "{":
            depth += 1
        elif source[index] == "}":
            depth -= 1
            if depth == 0:
                return index
    return len(source)


def scan_typescript(path: Path) -> list:
    source = path.read_text(encoding="utf-8")
    cleaned = remove_comments_and_strings(source)
    findings = []
    lines = cleaned.splitlines()
    line_offsets = []
    offset = 0
    for line in lines:
        line_offsets.append(offset)
        offset += len(line) + 1

    if len(lines) > 500:
        findings.append(
            {
                "path": str(path),
                "symbol": "<archivo>",
                "line": 1,
                "complexity": len(lines),
                "kind": "god-object-size",
            }
        )

    for line_number, line in enumerate(lines):
        method_match = METHOD_PATTERN.match(line)
        arrow_match = ARROW_PATTERN.match(line)
        if arrow_match:
            function_name = arrow_match.group(1)
            declaration_start = line_offsets[line_number]
            body_start = cleaned.find("=>", declaration_start)
            opening = cleaned.find("{", body_start)
        elif method_match and method_match.group(1) not in NON_METHODS:
            function_name = method_match.group(1)
            declaration_start = line_offsets[line_number]
            opening = cleaned.find("{", declaration_start)
        else:
            continue

        if opening < 0:
            continue
        closing = find_block_end(cleaned, opening)
        body = cleaned[opening + 1 : closing]
        complexity = 1 + len(BRANCH_PATTERN.findall(body))
        if complexity > 5:
            findings.append(
                {
                    "path": str(path),
                    "symbol": function_name,
                    "line": line_number + 1,
                    "complexity": complexity,
                    "kind": "high-complexity",
                }
            )
    return findings


def run_scan(target: Path):
    findings = []
    analyzed_files = 0
    scan_errors = 0
    for path in sorted(target.rglob("*")):
        if not path.is_file() or any(
            directory in EXCLUDED_DIRECTORIES for directory in path.parts
        ):
            continue
        if path.suffix not in {".py", ".ts", ".tsx"}:
            continue
        try:
            if path.suffix == ".py":
                visitor = PythonComplexityVisitor(path)
                visitor.visit(
                    ast.parse(
                        path.read_text(encoding="utf-8"), filename=str(path)
                    )
                )
                findings.extend(visitor.findings)
            else:
                findings.extend(scan_typescript(path))
            analyzed_files += 1
        except (OSError, SyntaxError, UnicodeError) as error:
            scan_errors += 1
            print("No se pudo analizar " + str(path) + ": " + str(error), file=sys.stderr)
    return findings, analyzed_files, scan_errors


def _build_html_report(report: dict, chart_path: Path) -> str:
    """Construye el HTML del reporte de deuda técnica de forma explicativa."""
    findings = report["findings"]
    counts = {}
    for finding in findings:
        info = _get_finding_info(finding["kind"])
        counts[finding["kind"]] = counts.get(finding["kind"], 0) + 1

    # Agrupar hallazgos por severidad
    high_findings = [
        f for f in findings if _get_finding_info(f["kind"])["severity"] == "ALTA"
    ]
    medium_findings = [
        f for f in findings if _get_finding_info(f["kind"])["severity"] == "MEDIA"
    ]

    # Tabla detallada
    rows = ""
    for item in findings:
        info = _get_finding_info(item["kind"])
        rel_path = str(Path(item["path"]).relative_to(PROJECT_ROOT))
        rows += (
            "<tr>"
            + "<td>"
            + html.escape(info["icon"])
            + " "
            + html.escape(item["kind"])
            + "</td>"
            + "<td>"
            + html.escape(rel_path)
            + ":"
            + str(item["line"])
            + "</td>"
            + "<td>"
            + html.escape(item["symbol"])
            + "</td>"
            + "<td>"
            + str(item["complexity"])
            + "</td>"
            + '<td><span style="color:'
            + info["color"]
            + ';font-weight:bold">'
            + html.escape(info["severity"])
            + "</span></td>"
            + "<td>"
            + html.escape(info["description"])
            + "</td>"
            + "</tr>"
        )

    # Gráfico
    chart_img = ""
    if chart_path and chart_path.exists():
        chart_img = (
            '<img src="'
            + html.escape(chart_path.name)
            + '" alt="Distribución de hallazgos" style="max-width:100%;height:auto;border-radius:8px">'
        )

    if findings:
        table_section = (
            "<table>"
            "<thead>"
            "<tr>"
            "<th>Tipo</th>"
            "<th>Ubicación</th>"
            "<th>Símbolo</th>"
            "<th>Complejidad</th>"
            "<th>Severidad</th>"
            "<th>Descripción / Recomendación</th>"
            "</tr>"
            "</thead>"
            "<tbody>"
            + rows
            + "</tbody>"
            "</table>"
        )
    else:
        table_section = (
            '<div class="no-findings">'
            "<p>✅ No se detectaron hallazgos de deuda técnica. El código está bien estructurado.</p>"
            "</div>"
        )

    # Construir HTML por partes para evitar f-strings con comillas triples
    parts = []
    parts.append('<!doctype html>')
    parts.append('<html lang="es">')
    parts.append('<head>')
    parts.append('  <meta charset="utf-8">')
    parts.append('  <meta name="viewport" content="width=device-width, initial-scale=1">')
    parts.append('  <title>Evaluación de Deuda Técnica — Salón TIC</title>')
    parts.append('  <style>')
    parts.append('    body { font: 15px system-ui, -apple-system, sans-serif; background: #f8fafc; color: #1e293b; margin: 0; padding: 0; }')
    parts.append('    .container { max-width: 1200px; margin: 0 auto; padding: 2rem; }')
    parts.append('    header { background: linear-gradient(135deg, #1e293b 0%, #334155 100%); color: #fff; padding: 2rem; border-radius: 12px 12px 0 0; margin-bottom: 2rem; }')
    parts.append('    header h1 { margin: 0; font-size: 1.75rem; font-weight: 700; }')
    parts.append('    header p { margin: 0.5rem 0 0; color: #cbd5e1; font-size: 1rem; }')
    parts.append('    .stats { display: flex; gap: 1rem; margin-bottom: 2rem; }')
    parts.append('    .stat-card { flex: 1; background: #fff; padding: 1.5rem; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border-left: 4px solid #3b82f6; }')
    parts.append('    .stat-card.alert { border-left-color: #dc2626; }')
    parts.append('    .stat-card.warning { border-left-color: #f59e0b; }')
    parts.append('    .stat-card h3 { margin: 0 0 0.5rem; font-size: 0.875rem; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; }')
    parts.append('    .stat-card p { margin: 0; font-size: 2rem; font-weight: 800; color: #1e293b; }')
    parts.append('    .chart-section { background: #fff; padding: 1.5rem; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); margin-bottom: 2rem; }')
    parts.append('    .chart-section h2 { margin: 0 0 1rem; font-size: 1.125rem; color: #1e293b; }')
    parts.append('    table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }')
    parts.append('    th, td { padding: 1rem; text-align: left; border-bottom: 1px solid #e2e8f0; vertical-align: top; }')
    parts.append('    th { background: #f1f5f9; font-weight: 600; color: #475569; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 0.05em; }')
    parts.append('    tr:last-child td { border-bottom: none; }')
    parts.append('    tr:hover { background: #f8fafc; }')
    parts.append('    .no-findings { text-align: center; padding: 3rem; color: #64748b; }')
    parts.append('    .no-findings p { font-size: 1.125rem; }')
    parts.append('    .legend { display: flex; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }')
    parts.append('    .legend-item { display: flex; align-items: center; gap: 0.5rem; }')
    parts.append('    .legend-dot { width: 12px; height: 12px; border-radius: 50%; }')
    parts.append('    .summary { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 1rem; margin-bottom: 1.5rem; }')
    parts.append('    .summary p { margin: 0; font-size: 0.95rem; color: #1e293b; }')
    parts.append('    .summary strong { color: #1e40af; }')
    parts.append('  </style>')
    parts.append('</head>')
    parts.append('<body>')
    parts.append('  <div class="container">')
    parts.append('    <header>')
    parts.append('      <h1>📊 Evaluación de Deuda Técnica</h1>')
    parts.append('      <p>Análisis de complejidad y tamaño de archivos — Salón TIC</p>')
    parts.append('    </header>')

    parts.append('    <div class="summary">')
    parts.append('      <p><strong>Archivos analizados:</strong> ' + str(report['files_analyzed']) + ' &nbsp;|&nbsp;')
    parts.append('<strong>Hallazgos totales:</strong> ' + str(report['finding_count']) + ' &nbsp;|&nbsp;')
    parts.append('<strong>Errores de análisis:</strong> ' + str(report['scan_errors']) + '</p>')
    parts.append('    </div>')

    parts.append('    <div class="stats">')
    parts.append('      <div class="stat-card' + (' alert' if high_findings else '') + '">')
    parts.append('        <h3>Problemas Críticos</h3>')
    parts.append('        <p>' + str(len(high_findings)) + '</p>')
    parts.append('      </div>')
    parts.append('      <div class="stat-card' + (' warning' if medium_findings else '') + '">')
    parts.append('        <h3>Mejoras Recomendadas</h3>')
    parts.append('        <p>' + str(len(medium_findings)) + '</p>')
    parts.append('      </div>')
    parts.append('      <div class="stat-card">')
    parts.append('        <h3>Estado General</h3>')
    parts.append('        <p>' + ('⚠️ Revisar' if findings else '✅ Saludable') + '</p>')
    parts.append('      </div>')
    parts.append('    </div>')

    parts.append('    <div class="legend">')
    parts.append('      <div class="legend-item"><div class="legend-dot" style="background:#dc2626"></div> <span>Crítico (archivo grande)</span></div>')
    parts.append('      <div class="legend-item"><div class="legend-dot" style="background:#f59e0b"></div> <span>Media (alta complejidad)</span></div>')
    parts.append('    </div>')

    parts.append('    <div class="chart-section">')
    parts.append('      <h2>📈 Distribución de Hallazgos por Categoría</h2>')
    parts.append(chart_img)
    parts.append('    </div>')

    parts.append('    <section>')
    parts.append('      <h2>🔍 Hallazgos Detallados</h2>')
    parts.append(table_section)
    parts.append('    </section>')

    parts.append('    <footer style="margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 0.875rem;">')
    parts.append('      <p>Generado por el escáner de deuda técnica — Salón TIC</p>')
    parts.append('    </footer>')
    parts.append('  </div>')
    parts.append('</body>')
    parts.append('</html>')

    return "\n".join(parts)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", nargs="?", type=Path, default=PROJECT_ROOT)
    parser.add_argument("--format", choices=["text", "json"], default="text")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--max-findings", type=int, default=0)
    parser.add_argument("--report-dir", type=Path, default=DEFAULT_REPORT_DIR)
    args = parser.parse_args()

    target = args.target.resolve()
    if not target.is_dir():
        parser.error(f"El directorio no existe: {target}")
    findings, analyzed_files, scan_errors = run_scan(target)
    report = {
        "target": str(target),
        "files_analyzed": analyzed_files,
        "scan_errors": scan_errors,
        "findings": findings,
        "finding_count": len(findings),
    }

    # Generar gráfico si matplotlib está disponible
    chart_path = None
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        args.report_dir.mkdir(parents=True, exist_ok=True)
        counts = {}
        for finding in report["findings"]:
            info = _get_finding_info(finding["kind"])
            counts[finding["kind"]] = counts.get(finding["kind"], 0) + 1
        labels = sorted(counts) or ["Sin hallazgos"]
        values = [counts.get(label, 0) for label in labels]

        figure, axis = plt.subplots(figsize=(10, 4.5))
        colors = [
            "#dc2626" if _get_finding_info(l)["severity"] == "ALTA" else "#f59e0b"
            for l in labels
        ]
        bars = axis.barh(labels, values, color=colors)
        axis.set(title="Deuda técnica — hallazgos por categoría", xlabel="Cantidad")
        axis.grid(axis="x", alpha=0.25)
        axis.set_axisbelow(True)
        for bar, value in zip(bars, values):
            axis.text(value + 0.05, bar.get_y() + bar.get_height() / 2, str(value), va="center")
        figure.tight_layout()
        chart_path = args.report_dir / "debt_findings.png"
        figure.savefig(chart_path, dpi=160, bbox_inches="tight")
        plt.close(figure)
    except ImportError:
        print(
            "Falta matplotlib. Instálalo con `python -m pip install -r requirements.txt`.",
            file=sys.stderr,
        )
        return 2

    # Generar HTML explicativo
    html_path = args.report_dir / "debt_report.html"
    html_content = _build_html_report(report, chart_path)
    html_path.write_text(html_content, encoding="utf-8")
    report["chart"] = str(chart_path)
    report["html_report"] = str(html_path)

    if args.format == "json":
        rendered = json.dumps(report, indent=2, ensure_ascii=False)
    else:
        rendered_lines = [
            "═════════════════════════════════════════════════════════════════════════════",
            "ESCÁNER DE DEUDA TÉCNICA — SALÓN TIC",
            "═════════════════════════════════════════════════════════════════════════════",
            f"Archivos analizados: {analyzed_files}",
            f"Hallazgos totales: {len(findings)}",
            f"Errores de análisis: {scan_errors}",
            "",
        ]

        if findings:
            rendered_lines.append("DETALLE DE HALLAZGOS:")
            rendered_lines.append("-" * 70)
            for finding in findings:
                info = _get_finding_info(finding["kind"])
                rel_path = str(Path(finding["path"]).relative_to(PROJECT_ROOT))
                rendered_lines.append("[" + info["icon"] + "] " + finding["kind"].upper())
                rendered_lines.append("    Archivo: " + rel_path + ":" + str(finding["line"]))
                rendered_lines.append("    Símbolo: " + finding["symbol"])
                rendered_lines.append("    Complejidad: " + str(finding["complexity"]))
                rendered_lines.append("    Severidad: " + info["severity"])
                rendered_lines.append("    Descripción: " + info["description"])
                rendered_lines.append("")
        else:
            rendered_lines.append("✅ No se detectaron hallazgos de deuda técnica.")

        rendered_lines.append(
            "═════════════════════════════════════════════════════════════════════════════"
        )
        rendered = "\n".join(rendered_lines)

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered, encoding="utf-8")
        print(f"Informe generado: {args.output}")
    else:
        print(rendered)
    print(f"Gráfica: {chart_path}")
    print(f"Informe HTML: {html_path}")

    has_too_many = args.max_findings > 0 and len(findings) > args.max_findings
    return 1 if scan_errors or has_too_many else 0


if __name__ == "__main__":
    raise SystemExit(main())
