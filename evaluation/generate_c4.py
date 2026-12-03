"""Genera una página HTML con los diagramas C4 de contexto y contenedores."""

import argparse
from datetime import datetime, timezone
from html import escape
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DEFAULT_OUTPUT = ROOT / "reports" / "architecture-c4.html"

DIAGRAMS = {
    "context": """flowchart LR
      user[Persona usuaria / Administrador]
      spa[Frontend SPA<br/>React + TypeScript]
      api[Backend API<br/>NestJS + JWT/Passport]
      provider[MySQL<br/>Modelo relacional / entidades TypeORM]
      broker[Mensajería opcional<br/>RabbitMQ]
      user -->|HTTPS| spa
      spa -->|REST JSON + JWT Bearer| api
      api -->|TypeORM| provider
      api -.->|Eventos no críticos| broker""",
    "containers": """flowchart TB
      subgraph client[Cliente]
        browser[React SPA<br/>Login, inventario, solicitudes]
      end
      subgraph server[Servidor de aplicación]
        controllers[Controllers NestJS<br/>Adaptadores HTTP]
        usecases[Servicios<br/>RBAC y reglas de negocio]
        authPort[Puerto de auth<br/>UserRepositoryPort]
        authAdapter[Adaptador de auth<br/>UserRepository TypeORM]
        repositories[Repositorios TypeORM<br/>Préstamos / inventario / categorías]
        controllers --> usecases
        usecases --> authPort
        authPort --> authAdapter
        usecases --> repositories
      end
      db[MySQL<br/>Persistencia principal]
      mq[Adaptador RabbitMQ opcional]
      browser -->|HTTPS / JSON / JWT| controllers
      authAdapter --> db
      repositories --> db
      usecases -.-> mq""",
}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)

    blocks = "\n".join(
        f"<section><h2>{escape(title)}</h2><pre class=\"mermaid\">{escape(source)}</pre></section>"
        for title, source in (
            ("C1 — Contexto del sistema", DIAGRAMS["context"]),
            ("C2 — Contenedores", DIAGRAMS["containers"]),
        )
    )
    html = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Arquitectura C4 — Salón TIC</title>
  <style>
    body {{ margin: 0; padding: 2rem; background: #101827; color: #e5e7eb; font: 16px system-ui, sans-serif; }}
    main {{ max-width: 1100px; margin: auto; }} section {{ margin: 2rem 0; padding: 1.5rem; background: #1f2937; border-radius: 12px; }}
    .mermaid {{ overflow-x: auto; background: #fff; padding: 1rem; border-radius: 8px; color: #111827; }}
    small {{ color: #9ca3af; }}
  </style>
  <script type="module">
    import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
    mermaid.initialize({{ startOnLoad: true, theme: 'default' }});
  </script>
</head>
<body><main>
  <h1>Arquitectura del Gestor de Inventario — Salón TIC</h1>
  <p>La SPA consume únicamente la API NestJS. La persistencia usa MySQL a través de los modelos TypeORM y sus repositorios.</p>
  {blocks}
  <small>Generado: {datetime.now(timezone.utc).isoformat()}. La arquitectura muestra la implementación actual, no una migración hipotética de proveedor.</small>
</main></body></html>"""
    args.output.write_text(html, encoding="utf-8")
    print(f"Diagrama C4 generado: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
