---
name: Guías de Remisión Electrónicas
description: Emisión de guías de remisión SUNAT para el personal de planta y oficina, en celular, tablet y escritorio.
colors:
  harbor-ink: "#0f2f52"
  harbor-blue: "#134f8e"
  harbor-blue-deep: "#123f70"
  signal-blue: "#2675c4"
  harbor-tint: "#eef5fc"
  ground: "#eef2f7"
  surface: "#ffffff"
  ink: "#0f172a"
  body: "#1e293b"
  muted: "#475569"
  placeholder: "#62748e"
  hairline: "#e2e8f0"
  control-line: "#cbd5e1"
  ok: "#047857"
  pending: "#d97706"
  fault: "#e11d48"
typography:
  page-title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "-0.015em"
  section-title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  body-touch:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-pointer:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  badge:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
    fontFeature: "tnum"
rounded:
  control: "6px"
  popover: "8px"
  card: "12px"
  sheet: "16px"
  pill: "9999px"
spacing:
  card-pad-touch: "16px"
  card-pad-pointer: "20px"
  field-gap: "16px"
  section-gap: "20px"
components:
  button-primary:
    backgroundColor: "{colors.harbor-blue}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "{colors.harbor-blue-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-touch}"
    rounded: "{rounded.control}"
    height: "46px"
    padding: "10px 12px"
  section-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad-touch}"
  app-header:
    backgroundColor: "{colors.harbor-ink}"
    textColor: "{colors.surface}"
    height: "64px"
  badge-pending:
    backgroundColor: "#fffbeb"
    textColor: "#92400e"
    typography: "{typography.badge}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
---

# Design System: Guías de Remisión Electrónicas

## Overview
**Creative North Star: "La ventanilla rápida"**

Una ventanilla bien atendida no hace esperar: dice qué falta, en qué orden, y despacha. La app es la categoría estándar ejecutada con precisión de Stripe Dashboard: superficies blancas sobre un suelo frío, un solo azul del grupo para actuar y enfocar, y estados que siempre llevan texto. La ambición vive en la claridad, no en el adorno: el formulario se llena con el camión esperando, a pleno sol, en un Android modesto.

Las secciones solo se marcan cuando tienen errores; el estado de cada una vive en el resumen lateral, que junto con la barra inferior nombra el siguiente dato pendiente con un toque para ir a él. Nada decorativo compite con eso: sin degradados, sin vidrio, sin etiquetas pequeñas sobre los títulos.

**Key Characteristics:**
- Una sola elevación por superficie: borde fino en tarjetas, sombra solo en capas flotantes.
- Tamaños táctiles por defecto (16 px, 44 px); compactos solo con mouse.
- Estado siempre en texto más color, nunca color solo.
- Fuente del sistema: cero descarga, legible en cualquier equipo.

## Colors
Neutros fríos y un azul de puerto del grupo; el color de estado aparece solo donde significa algo.

### Primary
- **Harbor Ink** (#0f2f52): cabecera de la app.
- **Harbor Blue** (#134f8e): botón primario, enlaces de acción, pestaña activa del tipo de guía.
- **Harbor Blue Deep** (#123f70): hover del primario.
- **Signal Blue** (#2675c4): anillo de foco y selección.
- **Harbor Tint** (#eef5fc): fondo de insignias azules y opción activa en listas.

### Neutral
- **Ground** (#eef2f7): suelo de página, frío y casi blanco.
- **Surface** (#ffffff): tarjetas, inputs, paneles.
- **Ink** (#0f172a): títulos y valores. **Body** (#1e293b): texto general. **Muted** (#475569): descripciones y pistas. **Placeholder** (#62748e): textos guía, 4.7:1 sobre blanco.
- **Hairline** (#e2e8f0): bordes de tarjeta y divisores. **Control Line** (#cbd5e1): bordes de inputs y botones secundarios.

### State
- **Ok** (#047857), **Pending** (#d97706), **Fault** (#e11d48): aceptada/completa, pendiente/ticket, error.

### Named Rules
**The Earned Color Rule.** Verde, ámbar y rojo solo aparecen cuando comunican estado de la guía o de un campo; nunca como acento decorativo.
**The Sunlight Rule.** Ningún texto que el usuario necesite leer baja de 4.5:1; los textos guía usan Placeholder (#62748e), no grises más claros.

## Typography
**Body Font:** pila del sistema (system-ui, Segoe UI, Roboto…). Neutral, rápida y familiar para usuarios poco digitales.

### Hierarchy
- **Page title** (600, 24 px, tracking -0.015em): título de la página con su insignia de estado.
- **Section title** (600, 16 px): encabezado de cada sección del formulario.
- **Label** (500, 14 px táctil / 13 px con mouse): etiqueta de campo, en caja normal.
- **Body** (400, 16 px táctil / 14 px con mouse): inputs y texto.
- **Badge** (500, 12 px, cifras tabulares): estados y conteos.

### Named Rules
**The Sixteen Rule.** En pantallas táctiles todo input mide al menos 16 px de letra; el tamaño compacto existe solo bajo la variante `desk` (puntero fino y ≥640 px).

## Layout
Contenedor de 80rem centrado con 16 px de margen (24 px desde 640 px). Desde 1024 px el formulario usa dos columnas: secciones a la izquierda y resumen fijo de 18rem a la derecha (pegado a 80 px del borde superior). Por debajo, una sola columna con barra inferior fija. Grillas de campos de 1 → 2 → 4 columnas con 16 px de separación; secciones separadas 16 px (20 px desde 640 px). Los hijos de toda grilla pueden encogerse (min-width 0). En pantallas de poca altura (≤30rem) la cabecera deja de ser fija.

## Elevation & Depth
Plano con bordes. Las tarjetas y paneles usan solo borde Hairline; las capas flotantes (desplegables, menú de usuario, avisos) usan solo sombra; los modales, sombra amplia sobre un velo oscuro al 50 %.

**Shadow Vocabulary**
- `0 10px 30px -6px rgba(15,23,42,.22)`: desplegables, menú de usuario y avisos.
- Modales: sombra amplia (Tailwind `shadow-2xl`) sobre `rgba(15,23,42,.5)`.

**The One Elevation Rule.** Una superficie declara borde o sombra, nunca ambos.

## Shapes
Controles con esquinas suaves (6 px), capas flotantes 8 px, tarjetas 12 px, hojas y modales 16 px (en celular, la hoja inferior solo redondea arriba). Insignias en píldora.

## Components
**Botones.** Claros y sin adorno. Primario Harbor Blue con texto blanco, 44 px de alto táctil (40 px con mouse); secundario blanco con borde Control Line que se oscurece en hover; fantasma sin fondo; contorno (borde azul, texto azul) y suave (fondo azul claro) para acciones de cabecera como Nueva guía e Historial. Un solo primario por pantalla: Guardar, o Enviar a SUNAT (verde) cuando la guía está guardada y sin enviar. Deshabilitado al 50 % de opacidad. Foco: anillo Signal Blue al 30 %.

**Inputs.** Fondo blanco, borde Control Line (hover un tono más oscuro), 46 px de alto táctil y 38 px con mouse. Error: borde rosa y mensaje debajo, asociado con `aria-describedby`. Los buscadores (combobox) abren una capa flotante con búsqueda y opciones de 48 px táctiles.

**Insignias.** Píldora con punto de color y texto: gris (Nueva), azul (Guardada · no enviada), ámbar (Ticket pendiente, Cambios sin guardar), verde (Aceptada), rojo (Rechazada, n errores). El estado SUNAT de la guía se muestra junto al título de la página.

**Sección.** Tarjeta blanca con cabecera sin fondo, separada por un borde inferior gris; título en tinta oscura. Lleva título, descripción opcional e insignia de estado a la derecha; borde rosa cuando la API devuelve errores en ella.

**Campos obligatorios.** Se marcan solo con asterisco rojo; no se escribe "Opcional".

**Resumen (componente firma).** Panel fijo con el conteo de pendientes, la lista de secciones (ícono de estado, nombre y pendientes; "Completa" u "Opcional" solo para lectores de pantalla), el siguiente dato que falta como enlace y el botón Guardar a todo el ancho. En celular se reduce a la barra inferior: "Falta: …", "y n más · Toque para ir" y Guardar. Ir a una sección enfoca el campo que falta.

**Título de página.** "Guía Remitente/Transportista" en 24-30 px, peso 700, con el tipo en Harbor Blue y un recuadro con el ícono del tipo de guía (decisión del cliente para que el tipo se distinga de un vistazo).

**Borrador.** El formulario se guarda en el navegador por empresa y tipo mientras tiene cambios; al volver se avisa "Recuperamos el borrador" con opción de descartarlo.

**Cabecera.** Banda Harbor Ink de 64 px con logo de la empresa, pestañas segmentadas Remitente/Transportista y menú de usuario.

## Do's and Don'ts
### Do:
- **Do** mostrar el avance por sección solo en el resumen; en la sección, solo la insignia "n errores".
- **Do** mantener 16 px y 44 px en táctil; usar `desk:` solo para compactar con mouse.
- **Do** usar Placeholder (#62748e) o más oscuro para cualquier texto que deba leerse.
- **Do** separar bienes y bloques internos con un divisor Hairline, no con tarjetas anidadas.

### Don't:
- **Don't** poner etiquetas pequeñas en mayúsculas sobre los títulos.
- **Don't** usar degradados, vidrio ni desenfoque.
- **Don't** combinar borde y sombra en la misma superficie.
- **Don't** usar color sin texto para comunicar estado.
