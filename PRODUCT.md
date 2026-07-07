# PRODUCT.md — BLG Hub

## Register
Product (app UI: turnee, cont, echipe, înscrieri), cu suprafețe publice brand-adiacente (/turnee, /jucatori, homepage). Registrul de bază: product; paginile publice pot împrumuta dramatism de brand.

## Users & Purpose
Gameri din Moldova (16–30), pe telefon în majoritate, seara, în lumina monitorului. Vin să: se înscrie la turnee cu echipa, urmărească meciuri live, își vadă statisticile și clasamentul. Organizatorii (admini BLG) rulează turneele din /admin.

## Brand personality
Arcade, competitiv, viu. „Turneu live", nu „SaaS dashboard". Trei cuvinte: fosfor, adrenalină, comunitate.

## Design direction (confirmată de owner, 2026-07-07)
- CRT/arcade terminal: violet phosphor pe negru, scanlines globale, HUD corners, glow ON.
- Intensitate: MAI dramatic, nu mai curat — glow puternic, animații (hover, count-up, tranziții), momente wow. Datele (elo, scoruri, stări) sunt eroii.
- Fonturi existente: Chakra Petch (display), IBM Plex (body), JetBrains Mono (mono), Silkscreen (accente).

## Anti-references
- SaaS cream/minimal, glassmorphism, gradient text, eyebrow-uri deasupra headingurilor (interzise explicit de owner).
- Text stufos: page-hero sub = 1 linie; densitate nemiloasă pe mobil (390px e viewport-ul de referință).

## Accessibility
- Contrast ≥4.5:1 pe body; glow-ul nu înlocuiește contrastul.
- prefers-reduced-motion: toate animațiile au fallback fără mișcare.
- Focus states vizibile pe fundal negru.
