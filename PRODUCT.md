# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Web app used mostly on phones and tablets, also on desktop. Not a native app.

## Users

Internal staff of the group's companies (FISHOLG, Transportes OYG, Velez, Dorado, Friofrias). Two groups use it about equally:

- **Field staff** (dispatchers, warehouse staff, supervisors) at the plant, dock or warehouse. They issue the guide while the truck waits to leave.
- **Office staff** (logistics or billing assistants). They issue and review guides from the office, also on a phone or tablet.

Many users have little experience with apps.

## Product Purpose

Issue electronic shipping guides (Guía de Remisión Electrónica, GRE) that comply with SUNAT. There are two types: remitente (09) and transportista (31). The guide is sent through the OSE (Nubefact), and the CDR and QR are returned.

Success means:

- The guide is accepted by SUNAT on the first try.
- The cargo leaves on time.
- Errors are caught in the form before sending, not afterwards as a rejection.

## Positioning

An internal tool made to fit the group's operations. It is not a commercial product.

- It works on each company's Oracle database, using their own masters: suppliers, drivers, series and ubigeos.
- It covers the group's real cases: fishmeal exports with a DAM, private and public transport, and guides the company issues as carrier.

## Operating Context

- **Connectivity:** often poor or intermittent at the plant, port or on the road.
- **Environment:** often outdoors, with glare on the screen.
- **Devices:** low-end Android phones and older tablets are common.
- **Documents involved:** the related invoice or DAM, the driver's license, the vehicle plate and MTC registration, and the departure and arrival ubigeo and address.
- **Print:** an A4 printout or PDF of the guide, with its QR, travels with the cargo.

## Capabilities and Constraints

- **Login:** the user picks a company and signs in with that company's credentials (JWT).
- **Guides:** create, edit and view guides of both types. Each user sees only the guides they registered.
- **SUNAT flow:** generate the XML (Oracle stored procedure), sign, send, then check the ticket. The ticket check returns one of: in process, accepted, rejected, or duplicate.
- **Validation:** SUNAT rules apply on the server. All errors come back at once, each next to its field.
- **Quick registration:** a recipient or supplier can be registered from the form, with a DNI/RUC lookup.
- **Fixed constraints:**
  - The backend is PHP on IIS with Oracle.
  - The frontend is React + Vite + TS + Tailwind.
  - There are a fixed number of companies, and each has its own `.pem` certificate.
- **Terminology:** use SUNAT's terms, such as remitente, destinatario, motivo de traslado, modalidad pública/privada, punto de partida/llegada, DAM, ubigeo, CDR and ticket.
- **Undecided:** offline support or saving drafts when there is no signal.

## Brand Commitments

- Each company's logo appears in the app (`web/public/logos/*.png`).
- The UI is in Spanish (Peru).
- Look: the category standard (a clean web app in the group's blue), chosen by the user over themed directions. Craft bar: Stripe Dashboard.

## Evidence on Hand

- Real guides in each company's Oracle database. For example, guía T 002-00001335 was accepted by SUNAT.
- Company logos are in `web/public/logos/`.
- There are no testimonials or metrics. Do not invent them.

## Product Principles

1. **Right the first time:** catch every SUNAT error before sending, with clear messages next to the field.
2. **Fast on site:** the truck is waiting, so the essential flow takes few steps and leaves nothing to guess.
3. **Works in harsh conditions:** small screens, glare, poor signal and modest devices are the norm, not the exception.
4. **Clear for any user:** guided flows and plain language, with no hidden steps.
5. **The status of each guide is always visible:** not sent, ticket pending, accepted or rejected.

## Accessibility & Inclusion

- High contrast that stays legible outdoors.
- Large touch targets.
- Fields at 16 px or more on mobile, so the screen does not zoom.
- No dependence on hover.
