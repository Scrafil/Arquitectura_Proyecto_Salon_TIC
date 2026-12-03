"""
Convierte el contenido de docs/presentacion_proyecto.html a un archivo PPTX
editable y presentable. Genera 10 diapositivas con el mismo contenido del HTML.
"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.util import Cm
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
import copy

# Colores institucionales (basados en el HTML)
PRIMARY = RGBColor(0x1F, 0x3A, 0x5F)      # #1f3a5f
PRIMARY_DARK = RGBColor(0x16, 0x29, 0x43) # #162943
ACCENT = RGBColor(0x2E, 0x86, 0xC1)       # #2e86c1
ACCENT_LIGHT = RGBColor(0xAE, 0xD6, 0xF1) # #aed6f1
BG = RGBColor(0xF4, 0xF6, 0xF8)           # #f4f6f8
SURFACE = RGBColor(0xFF, 0xFF, 0xFF)      # #ffffff
TEXT = RGBColor(0x2C, 0x3E, 0x50)         # #2c3e50
TEXT_MUTED = RGBColor(0x7F, 0x8C, 0x8D)   # #7f8c8d
SUCCESS = RGBColor(0x27, 0xAE, 0x60)      # #27ae60
WARNING = RGBColor(0xF3, 0x9C, 0x12)      # #f39c12
DANGER = RGBColor(0xC0, 0x39, 0x2B)       # #c0392b

prs = Presentation()
prs.slide_width = Inches(13.333)  # 16:9
prs.slide_height = Inches(7.5)

BLANK = prs.slide_layouts[6]

def add_rect(slide, x, y, w, h, fill_color, line_color=None):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, x, y, w, h)
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill_color
    if line_color:
        shape.line.color.rgb = line_color
    else:
        shape.line.fill.background()
    shape.shadow.inherit = False
    return shape

def add_text(slide, x, y, w, h, text, size=14, bold=False, color=TEXT, align=PP_ALIGN.LEFT, font='Segoe UI'):
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    lines = text.split('\n') if isinstance(text, str) else text
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        run = p.add_run()
        run.text = line
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
        run.font.name = font
    return box

def add_title_bar(slide, title, slide_num, total, uni=True):
    # Barra superior
    add_rect(slide, 0, 0, prs.slide_width, Inches(1.1), PRIMARY)
    add_rect(slide, 0, Inches(1.1), prs.slide_width, Inches(0.08), ACCENT)
    
    # Título
    add_text(slide, Inches(0.5), Inches(0.15), Inches(9), Inches(0.8), title, size=28, bold=True, color=SURFACE, align=PP_ALIGN.LEFT)
    
    # Badge universidad
    if uni:
        badge = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(10.5), Inches(0.25), Inches(2.4), Inches(0.5))
        badge.fill.solid()
        badge.fill.fore_color.rgb = PRIMARY
        badge.line.fill.background()
        badge.shadow.inherit = False
        tf = badge.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        run = p.add_run()
        run.text = "UNIVERSIDAD DE PUTUMAYO"
        run.font.size = Pt(11)
        run.font.bold = True
        run.font.color.rgb = SURFACE
    
    # Número de diapositiva
    add_text(slide, Inches(11.5), Inches(6.9), Inches(1.5), Inches(0.4), f"{slide_num} / {total}", size=10, color=TEXT_MUTED, align=PP_ALIGN.RIGHT)

def add_footer(slide, text_left, text_right):
    add_rect(slide, 0, Inches(7.0), prs.slide_width, Inches(0.5), SURFACE)
    # línea superior
    add_rect(slide, 0, Inches(7.0), prs.slide_width, Inches(0.02), RGBColor(0xD5, 0xDB, 0xDB))
    add_text(slide, Inches(0.5), Inches(7.05), Inches(6), Inches(0.4), text_left, size=9, color=TEXT_MUTED)
    add_text(slide, Inches(7), Inches(7.05), Inches(6), Inches(0.4), text_right, size=9, color=TEXT_MUTED, align=PP_ALIGN.RIGHT)

def add_card(slide, x, y, w, h, title, value, desc, accent_color=ACCENT):
    # Fondo tarjeta
    add_rect(slide, x, y, w, h, SURFACE)
    # Borde superior de color
    add_rect(slide, x, y, w, Inches(0.08), accent_color)
    # Título
    add_text(slide, x + Inches(0.15), y + Inches(0.15), w - Inches(0.3), Inches(0.3), title, size=11, bold=True, color=TEXT_MUTED)
    # Valor
    add_text(slide, x + Inches(0.15), y + Inches(0.45), w - Inches(0.3), Inches(0.7), value, size=20, bold=True, color=PRIMARY)
    # Descripción
    add_text(slide, x + Inches(0.15), y + h - Inches(0.75), w - Inches(0.3), Inches(0.6), desc, size=10, color=TEXT_MUTED)

def add_table(slide, x, y, w, h, headers, rows, col_widths=None, header_size=11, body_size=10):
    rows_count = len(rows) + 1
    cols_count = len(headers)
    shape = slide.shapes.add_table(rows_count, cols_count, x, y, w, h)
    table = shape.table
    
    # Anchos de columna (w ya está en EMUs)
    if col_widths:
        total = sum(col_widths)
        for i, wd in enumerate(col_widths):
            table.columns[i].width = int(w * wd / total)
    
    # Encabezado
    for i, htext in enumerate(headers):
        cell = table.cell(0, i)
        cell.fill.solid()
        cell.fill.fore_color.rgb = RGBColor(0xEC, 0xF0, 0xF1)
        cell.margin_top = Inches(0.05)
        cell.margin_bottom = Inches(0.05)
        cell.margin_left = Inches(0.08)
        cell.margin_right = Inches(0.08)
        tf = cell.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        run = p.add_run()
        run.text = htext
        run.font.size = Pt(header_size)
        run.font.bold = True
        run.font.color.rgb = PRIMARY_DARK
        run.font.name = 'Segoe UI'
    
    # Filas
    for r, row in enumerate(rows):
        for c, val in enumerate(row):
            cell = table.cell(r + 1, c)
            cell.fill.solid()
            cell.fill.fore_color.rgb = SURFACE if r % 2 == 0 else RGBColor(0xFA, 0xFB, 0xFC)
            cell.margin_top = Inches(0.05)
            cell.margin_bottom = Inches(0.05)
            cell.margin_left = Inches(0.08)
            cell.margin_right = Inches(0.08)
            tf = cell.text_frame
            tf.word_wrap = True
            p = tf.paragraphs[0]
            run = p.add_run()
            run.text = str(val)
            run.font.size = Pt(body_size)
            run.font.color.rgb = TEXT
            run.font.name = 'Segoe UI'

# ============================================================
# DIAPOSITIVA 1: PORTADA
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_rect(slide, 0, 0, prs.slide_width, prs.slide_height, BG)
# Caja central
add_rect(slide, Inches(3.5), Inches(1.5), Inches(6.3), Inches(4.5), SURFACE)
add_rect(slide, Inches(3.5), Inches(1.5), Inches(6.3), Inches(0.1), ACCENT)
add_text(slide, Inches(3.65), Inches(1.9), Inches(6), Inches(0.5), "SALÓN TIC", size=24, bold=True, color=PRIMARY, align=PP_ALIGN.CENTER)
add_text(slide, Inches(3.65), Inches(2.4), Inches(6), Inches(1.2), "Gestor de Inventario y Préstamos", size=34, bold=True, color=TEXT, align=PP_ALIGN.CENTER)
add_text(slide, Inches(3.65), Inches(3.3), Inches(6), Inches(0.8), "Sistema de control de stock tecnológico, solicitudes de préstamo y administración de usuarios con roles y permisos.", size=14, color=TEXT_MUTED, align=PP_ALIGN.CENTER)
add_text(slide, Inches(3.65), Inches(4.3), Inches(6), Inches(1), "Backend: NestJS + TypeScript\nFrontend: React + Vite\nBD: MySQL / MariaDB", size=13, color=ACCENT, align=PP_ALIGN.CENTER)
add_text(slide, Inches(3.65), Inches(5.6), Inches(6), Inches(0.4), "Proyecto de Arquitectura de Software — Clase 05-11-2026", size=11, color=TEXT_MUTED, align=PP_ALIGN.CENTER)
add_text(slide, Inches(3.65), Inches(6.0), Inches(6), Inches(0.3), "Joan Salas — Universidad de Putumayo", size=11, color=TEXT_MUTED, align=PP_ALIGN.CENTER)

# ============================================================
# DIAPOSITIVA 2: OBJETIVO Y ALCANCE
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Objetivo y Alcance", 2, 10)
add_footer(slide, "Salón TIC — Inventario y Préstamos", "02 / 10 — Objetivo y alcance")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.6), "¿Qué resuelve este sistema?", size=22, bold=True, color=PRIMARY)
add_text(slide, Inches(0.5), Inches(2.0), Inches(12.3), Inches(0.8), "El Salón TIC necesita controlar el stock tecnológico (laptops, proyectores, micrófonos, cables, routers, etc.), registrar quién se lleva qué ítem, cuándo lo devuelve y quién lo autoriza.", size=13, color=TEXT_MUTED)

cards = [
    ("Inventario", "CRUD completo", "Ítems, categorías, stock disponible y estado.", ACCENT),
    ("Préstamos", "Solicitud → Aprobación → Devolución", "Flujo con estados pendiente, activo, devuelto y rechazado.", SUCCESS),
    ("Seguridad", "JWT + RBAC", "Admin gestiona todo; usuario común solo solicita y ve lo suyo.", WARNING),
]
cx = Inches(0.5)
for title, value, desc, color in cards:
    add_card(slide, cx, Inches(2.9), Inches(3.9), Inches(2.2), title, value, desc, color)
    cx += Inches(4.1)

add_text(slide, Inches(0.5), Inches(5.4), Inches(12.3), Inches(0.4), "Entidades principales", size=16, bold=True, color=PRIMARY)
add_table(slide, Inches(0.5), Inches(5.9), Inches(12.3), Inches(1.4),
    ["Entidad", "Campos clave"],
    [
        ["Usuario", "id, nombre, correo, documento (tipo + número), contraseña (hash), rol"],
        ["Persona (prestatario)", "nombre completo, tipo/número documento, teléfono, correo"],
        ["Categoría", "nombre, descripción"],
        ["Inventario (Ítem)", "nombre, código interno, categoría, cantidad total, disponible, fecha registro, estado"],
        ["Préstamo", "persona, ítem, salida, devolución prevista/real, estado"],
    ],
    col_widths=[3, 9.3])

# ============================================================
# DIAPOSITIVA 3: ARQUITECTURA C4
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Modelo C4 — Contexto y Contenedores", 3, 10)
add_footer(slide, "Salón TIC — Arquitectura C4", "03 / 10 — Modelo C4")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.5), "C1 — Contexto del sistema", size=16, bold=True, color=PRIMARY)
# Diagrama C1 simplificado con formas
nodes_c1 = [
    ("Usuario / Administrador", Inches(0.7), ACCENT),
    ("Frontend SPA (React + Vite)", Inches(3.4), ACCENT_LIGHT),
    ("Backend API (NestJS)", Inches(6.1), PRIMARY),
    ("MySQL / MariaDB", Inches(8.8), SUCCESS),
    ("RabbitMQ (opcional)", Inches(11.5), TEXT_MUTED),
]
for i, (label, x, color) in enumerate(nodes_c1):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.0), Inches(2.5), Inches(0.7))
    box.fill.solid()
    box.fill.fore_color.rgb = color
    box.line.fill.background()
    box.shadow.inherit = False
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.size = Pt(11)
    run.font.bold = True
    run.font.color.rgb = SURFACE
    if i < len(nodes_c1) - 1:
        ar = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, x + Inches(2.5), Inches(2.2), Inches(0.4), Inches(0.3))
        ar.fill.solid()
        ar.fill.fore_color.rgb = TEXT_MUTED
        ar.line.fill.background()
        ar.shadow.inherit = False

add_text(slide, Inches(0.5), Inches(2.9), Inches(12.3), Inches(0.6), "C2 — Contenedores (Capas del backend)", size=16, bold=True, color=PRIMARY)
nodes_c2 = [
    ("React SPA", ACCENT),
    ("Controllers NestJS", ACCENT_LIGHT),
    ("Services (negocio)", ACCENT_LIGHT),
    ("Repositories (TypeORM)", SUCCESS),
    ("MySQL", PRIMARY),
]
for i, (label, color) in enumerate(nodes_c2):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.7 + i * 2.55), Inches(3.6), Inches(2.3), Inches(0.7))
    box.fill.solid()
    box.fill.fore_color.rgb = color
    box.line.fill.background()
    box.shadow.inherit = False
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.size = Pt(10)
    run.font.bold = True
    run.font.color.rgb = SURFACE
    if i < len(nodes_c2) - 1:
        ar = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, Inches(3.0 + i * 2.55), Inches(3.8), Inches(0.4), Inches(0.3))
        ar.fill.solid()
        ar.fill.fore_color.rgb = TEXT_MUTED
        ar.line.fill.background()
        ar.shadow.inherit = False

add_text(slide, Inches(0.5), Inches(4.6), Inches(12.3), Inches(2.2), "Arquitectura MVC en el borde HTTP + puertos/hexagonal incremental en autenticación. Persistencia exclusivamente MySQL/MariaDB mediante TypeORM. RabbitMQ es opcional y no bloqueante.", size=12, color=TEXT_MUTED)

# ============================================================
# DIAPOSITIVA 4: PILA TECNOLÓGICA
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Pila Tecnológica", 4, 10)
add_footer(slide, "Salón TIC — Pila tecnológica", "04 / 10 — Stack")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.5), "Tecnologías utilizadas", size=20, bold=True, color=PRIMARY)

cards = [
    ("Backend", "NestJS", "TypeScript, TypeORM, JWT, Passport, bcrypt"),
    ("Frontend", "React + Vite", "React Router, Axios, Tailwind CSS, Radix UI"),
    ("Base de datos", "MySQL / MariaDB", "Único motor de persistencia, synchronize: false, migraciones"),
    ("Mensajería", "RabbitMQ", "Opcional, eventos de préstamo/stock, degrade con gracia"),
    ("Pruebas", "Python", "Specs, ATAM, C4, deuda técnica, riesgos"),
    ("Documentación", "HTML / Markdown", "Diagramas Mermaid, reportes, portal de presentación"),
]
positions = [(0.5, 2.1), (4.9, 2.1), (9.3, 2.1), (0.5, 4.5), (4.9, 4.5), (9.3, 4.5)]
for (cx, cy), (title, value, desc) in zip(positions, cards):
    add_card(slide, Inches(cx), Inches(cy), Inches(4.2), Inches(2.0), title, value, desc)

# ============================================================
# DIAPOSITIVA 5: RBAC Y PERMISOS
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "RBAC y Permisos", 5, 10)
add_footer(slide, "Salón TIC — RBAC y préstamos", "05 / 10 — Seguridad y flujo")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.8), "Control de acceso basado en roles. Dos roles definidos en el servidor. El registro público siempre crea rol user; solo el administrador puede asignar otros roles.", size=12, color=TEXT_MUTED)

add_table(slide, Inches(0.5), Inches(2.3), Inches(12.3), Inches(3.2),
    ["Acción", "Usuario (user)", "Administrador (admin)"],
    [
        ["Registrarse / iniciar sesión", "✓", "✓"],
        ["Ver inventario y disponibilidad", "✓", "✓"],
        ["Crear / editar / eliminar ítems y categorías", "✗", "✓"],
        ["Solicitar préstamo (queda pendiente)", "✓", "✓"],
        ["Ver préstamos propios", "✓", "✓"],
        ["Ver todos los préstamos del sistema", "✗", "✓"],
        ["Aprobar / rechazar solicitudes", "✗", "✓"],
        ["Registrar devolución", "✗", "✓"],
        ["Gestionar usuarios y roles", "✗", "✓"],
    ],
    col_widths=[5, 3, 3])

add_text(slide, Inches(0.5), Inches(5.8), Inches(12.3), Inches(0.5), "Flujo de préstamo", size=16, bold=True, color=PRIMARY)
flujos = [
    ("Usuario solicita", ACCENT),
    ("Estado: pending\nSin consumir stock", ACCENT_LIGHT),
    ("Admin aprueba", PRIMARY),
    ("Estado: active\nStock -1 (atómico)", SUCCESS),
    ("Admin devuelve", DANGER),
    ("Estado: returned\nStock +1", TEXT_MUTED),
]
fx = Inches(0.7)
for i, (label, color) in enumerate(flujos):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, fx, Inches(6.3), Inches(2.0), Inches(0.6))
    box.fill.solid()
    box.fill.fore_color.rgb = color
    box.line.fill.background()
    box.shadow.inherit = False
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.size = Pt(9)
    run.font.bold = True
    run.font.color.rgb = SURFACE
    if i < len(flujos) - 1:
        ar = slide.shapes.add_shape(MSO_SHAPE.RIGHT_ARROW, fx + Inches(2.0), Inches(6.5), Inches(0.3), Inches(0.2))
        ar.fill.solid()
        ar.fill.fore_color.rgb = TEXT_MUTED
        ar.line.fill.background()
        ar.shadow.inherit = False
    fx += Inches(2.35)

# ============================================================
# DIAPOSITIVA 6: ENDPOINTS API
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Endpoints API", 6, 10)
add_footer(slide, "Salón TIC — Endpoints API", "06 / 10 — Contratos HTTP")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.4), "Contratos HTTP principales", size=16, bold=True, color=PRIMARY)
add_table(slide, Inches(0.5), Inches(1.9), Inches(12.3), Inches(4.6),
    ["Método", "Ruta", "Acceso", "Descripción"],
    [
        ["POST", "/auth/login", "Público", "Autenticar y devolver JWT"],
        ["POST", "/auth/register", "Público", "Registrar usuario (email, documento, contraseña)"],
        ["GET", "/auth/me", "Autenticado", "Perfil del usuario logueado"],
        ["GET", "/inventory", "Autenticado", "Listar ítems (admin ve todos; user ve disponibles)"],
        ["POST", "/inventory", "Admin", "Crear ítem de stock"],
        ["PATCH", "/inventory/:id", "Admin", "Editar ítem (cantidad, categoría, estado)"],
        ["DELETE", "/inventory/:id", "Admin", "Eliminar ítem"],
        ["GET", "/categories", "Autenticado", "Listar categorías"],
        ["POST", "/categories", "Admin", "Crear categoría"],
        ["PATCH/DELETE", "/categories/:id", "Admin", "Editar / eliminar categoría"],
        ["POST", "/loans", "Autenticado", "Usuario solicita (pending); admin crea activo"],
        ["GET", "/loans/me", "Autenticado", "Ver préstamos propios"],
        ["PATCH", "/loans/:id/approve", "Admin", "Aprobar solicitud y reservar stock"],
        ["PATCH", "/loans/:id/return", "Admin", "Registrar devolución y restaurar stock"],
        ["GET/PATCH/DELETE", "/users/:id", "Admin", "Gestionar usuarios y asignar roles"],
    ],
    col_widths=[1.2, 2.5, 1.8, 6.8],
    header_size=10, body_size=9)

# ============================================================
# DIAPOSITIVA 7: PRUEBAS Y EVALUACIÓN
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Pruebas y Evaluación", 7, 10)
add_footer(slide, "Salón TIC — Pruebas y evaluación", "07 / 10 — Testing")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.8), "Suite de pruebas ejecutables (Python). Todos los scripts imprimen resultado en consola y generan artefactos (CSV, JSON, PNG, HTML) en evaluation/reports/. Cada ejecución sobrescribe los archivos anteriores.", size=11, color=TEXT_MUTED)

add_table(slide, Inches(0.5), Inches(2.3), Inches(12.3), Inches(2.8),
    ["Script", "Propósito", "Salida principal"],
    [
        ["run_specs.py --suite architecture", "Valida estructura MVC, puertos, MySQL exclusivo", "spec_results.json / .csv / .png / .html"],
        ["atam_performance_test.py", "100 registros concurrentes, umbral 500 ms", "raw_results.csv, summary.json, latencia.png, informe.html"],
        ["generate_c4.py", "Diagrama C1 y C2 en HTML (Mermaid)", "architecture-c4.html"],
        ["debt_scanner.py", "Escaneo de deuda técnica TS/Python", "debt.json, debt_findings.png, debt_report.html"],
        ["generate_risk_register.py", "Registro de riesgos arquitectónicos", "risk-register.html / .md / .json"],
    ],
    col_widths=[4.5, 4.5, 3.3],
    header_size=10, body_size=9)

add_rect(slide, Inches(0.5), Inches(5.4), Inches(6), Inches(1.4), RGBColor(0xEC, 0xF0, 0xF1))
add_rect(slide, Inches(0.5), Inches(5.4), Inches(0.08), Inches(1.4), SUCCESS)
add_text(slide, Inches(0.75), Inches(5.55), Inches(5.5), Inches(0.3), "Estado de las specs", size=13, bold=True, color=PRIMARY)
add_text(slide, Inches(0.75), Inches(5.9), Inches(5.5), Inches(0.6), "5 / 5 PASS", size=24, bold=True, color=SUCCESS)
add_text(slide, Inches(0.75), Inches(6.4), Inches(5.5), Inches(0.3), "Todas las verificaciones estructurales pasaron.", size=10, color=TEXT_MUTED)

add_text(slide, Inches(7.2), Inches(5.4), Inches(5.6), Inches(0.4), "Ejemplo de comando", size=13, bold=True, color=PRIMARY)
add_text(slide, Inches(7.2), Inches(5.8), Inches(5.6), Inches(1.0), "cd evaluation\n.\\venv\\Scripts\\python.exe atam_performance_test.py --scenario auth-register --requests 100 --concurrency 100 --threshold-ms 500", size=10, color=TEXT_MUTED)

# ============================================================
# DIAPOSITIVA 8: PUESTA EN MARCHA
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Puesta en Marcha", 8, 10)
add_footer(slide, "Salón TIC — Puesta en marcha", "08 / 10 — Instalación")
add_text(slide, Inches(0.5), Inches(1.4), Inches(6), Inches(0.4), "1. Base de datos (una sola)", size=16, bold=True, color=PRIMARY)
add_text(slide, Inches(0.5), Inches(1.85), Inches(6), Inches(0.8), "CREATE DATABASE tic_inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;", size=10, color=TEXT_MUTED)
add_text(slide, Inches(0.5), Inches(2.65), Inches(6), Inches(0.4), "2. Backend (puerto 3000)", size=16, bold=True, color=PRIMARY)
add_text(slide, Inches(0.5), Inches(3.1), Inches(6), Inches(1.2), "cd backend\\NestJs-SupaBase\nnpm install\nnpm run build\nnpm run start:dev", size=10, color=TEXT_MUTED)

add_text(slide, Inches(7.0), Inches(1.4), Inches(5.8), Inches(0.4), "3. Frontend (puerto 5173)", size=16, bold=True, color=PRIMARY)
add_text(slide, Inches(7.0), Inches(1.85), Inches(5.8), Inches(0.8), "cd frontend\nnpm install\nnpm run dev", size=10, color=TEXT_MUTED)
add_text(slide, Inches(7.0), Inches(2.7), Inches(5.8), Inches(0.4), "4. Pruebas Python", size=16, bold=True, color=PRIMARY)
add_text(slide, Inches(7.0), Inches(3.15), Inches(5.8), Inches(1.5), "cd evaluation\npython -m venv .venv\n.\\venv\\Scripts\\Activate.ps1\npip install -r requirements.txt\npython run_specs.py --suite architecture", size=10, color=TEXT_MUTED)

add_rect(slide, Inches(0.5), Inches(4.6), Inches(12.3), Inches(1.0), RGBColor(0xEC, 0xF0, 0xF1))
add_rect(slide, Inches(0.5), Inches(4.6), Inches(0.08), Inches(1.0), ACCENT)
add_text(slide, Inches(0.75), Inches(4.75), Inches(6), Inches(0.3), "Credenciales de prueba", size=13, bold=True, color=PRIMARY)
add_text(slide, Inches(0.75), Inches(5.1), Inches(11.5), Inches(0.5), "admin@tic.edu / admin123   |   Usuario común: usuario@tic.edu / usuario123", size=12, color=TEXT)

# ============================================================
# DIAPOSITIVA 9: MODELO DE DATOS
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_title_bar(slide, "Modelo de Datos", 9, 10)
add_footer(slide, "Salón TIC — Modelo de datos", "09 / 10 — Esquema SQL")
add_text(slide, Inches(0.5), Inches(1.4), Inches(12.3), Inches(0.5), "Esquema relacional (MySQL)", size=20, bold=True, color=PRIMARY)
# Diagrama simplificado de entidades
entities = [
    ("users", PRIMARY, "id, email, password_hash, role, documento"),
    ("loans", ACCENT, "person_id, inventory_id, user_id, status"),
    ("inventory", ACCENT_LIGHT, "category_id, total_quantity, available_quantity"),
    ("categories", SUCCESS, "name, description"),
    ("persons", TEXT_MUTED, "full_name, documento, teléfono, correo"),
]
pos = [(0.7, 2.1), (4.6, 2.1), (8.5, 2.1), (2.6, 3.3), (6.5, 3.3)]
for (label, color, desc), (cx, cy) in zip(entities, pos):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(cx), Inches(cy), Inches(3.4), Inches(1.1))
    box.fill.solid()
    box.fill.fore_color.rgb = color
    box.line.fill.background()
    box.shadow.inherit = False
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    run = p.add_run()
    run.text = label
    run.font.size = Pt(13)
    run.font.bold = True
    run.font.color.rgb = SURFACE
    p2 = tf.add_paragraph()
    p2.alignment = PP_ALIGN.CENTER
    run2 = p2.add_run()
    run2.text = desc
    run2.font.size = Pt(8.5)
    run2.font.color.rgb = SURFACE

add_table(slide, Inches(0.5), Inches(4.9), Inches(12.3), Inches(1.9),
    ["Restricción", "Valor", "Descripción"],
    [
        ["synchronize", "false", "Migraciones explícitas, sin sincronización automática del esquema"],
        ["Stock atómico", "available_quantity > 0", "Reserva condicional que evita sobreventa en aprobaciones concurrentes"],
        ["Documentos Colombia", "CC, TI, RC, CE, PA, PPT", "Catálogo válido de tipos de documento en backend y frontend"],
    ],
    col_widths=[2, 3, 7.3],
    header_size=10, body_size=9)

# ============================================================
# DIAPOSITIVA 10: CONCLUSIONES
# ============================================================
slide = prs.slides.add_slide(BLANK)
add_rect(slide, 0, 0, prs.slide_width, prs.slide_height, BG)
add_rect(slide, Inches(1), Inches(0.5), Inches(11.33), Inches(6.3), SURFACE)
add_rect(slide, Inches(1), Inches(0.5), Inches(11.33), Inches(0.1), PRIMARY)
add_text(slide, Inches(1.3), Inches(0.8), Inches(10.7), Inches(0.6), "Conclusiones", size=28, bold=True, color=PRIMARY)

conclusiones = [
    "Backend NestJS con autenticación JWT, RBAC (admin/user) y CRUD completo.",
    "Frontend React con login, registro, dashboard y botones de navegación 'volver'.",
    "Flujo de préstamos con estados pendiente/activo/devuelto y stock atómico.",
    "Una sola base de datos MySQL y suite de pruebas Python ejecutable.",
    "Documentación C4, deuda técnica, riesgos y este portal de presentación.",
]
cy = Inches(1.6)
for c in conclusiones:
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.3), cy, Inches(10.7), Inches(0.62))
    box.fill.solid()
    box.fill.fore_color.rgb = SURFACE
    box.line.color.rgb = PRIMARY
    box.shadow.inherit = False
    tf = box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.LEFT
    run = p.add_run()
    run.text = "✓  " + c
    run.font.size = Pt(14)
    run.font.color.rgb = TEXT
    run.font.name = 'Segoe UI'
    cy += Inches(0.78)

add_rect(slide, Inches(1.3), Inches(5.6), Inches(10.7), Inches(1.3), RGBColor(0xEC, 0xF0, 0xF1))
add_rect(slide, Inches(1.3), Inches(5.6), Inches(0.08), Inches(1.3), PRIMARY)
add_text(slide, Inches(1.55), Inches(5.7), Inches(10.2), Inches(0.3), "UNIVERSIDAD DE PUTUMAYO", size=10, bold=True, color=TEXT_MUTED)
add_text(slide, Inches(1.55), Inches(6.0), Inches(10.2), Inches(0.5), "Salón TIC — Sistema de Inventario y Préstamos", size=18, bold=True, color=PRIMARY)
add_text(slide, Inches(1.55), Inches(6.5), Inches(10.2), Inches(0.3), "Proyecto de Arquitectura de Software · Clase 05-11-2026", size=11, color=TEXT_MUTED)

# Guardar
import os
output = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "presentacion_proyecto.pptx")
prs.save(output)
print(f"PPTX generado: {output}")
print(f"Diapositivas: {len(prs.slides.__iter__.__self__._sldIdLst)}")
