# Plan — RAM Argentina: Observatorio de precios y ventas

## Objetivo

Sitio analítico (React + Express + tRPC + Drizzle/MySQL) que funciona como observatorio de
memorias RAM en Argentina: dashboard de inicio, comparador de tiendas locales, series
históricas, comparación internacional y metodología transparente. El usuario prioriza
estructura y diseño por sobre datos en vivo: se parte de un dataset realista y documentado,
calibrado con relevamientos reales de diciembre 2026, preparado para conectarse a datos en vivo.

## Enfoque de datos

- **Anclas reales (dic 2026):** mediana DDR5 16 GB en Argentina ARS 646.102 (mín. 344.469,
  máx. 1.930.912; 10 comercios, relevamiento La Pichincha); DDR4 8 GB ARS 106.837–160.050
  (Compra Gamer); G.Skill DDR4 8 GB ARS 109.500 (Venex); Kingston Fury 16 GB DDR5 ARS 706.677;
  dólar oficial 1.640 / blue 1.670 / tarjeta 2.132 / MEP 1.656; PCPartPicker 2×16 GB
  DDR4-3200 USD 292 y DDR5-6000 USD 687 (nov 2026); Amazon/Newegg DDR5 16 GB USD 199–264.
- **Series históricas 2024-01 → 2026-12:** modelo determinista calibrado a las anclas, con
  curva internacional (PCPartPicker), tipo de cambio mensual y factor por tienda. Se rotula
  como *serie modelada/calibrada*, no como precio auditado de cada tienda.
- **Ventas:** unidades y facturación **estimadas** por participación de mercado y
  estacionalidad (Hot Sale, CyberMonday, Navidad). Se muestra siempre como estimación.
- Todo dato lleva su etiqueta de calidad (`real`, `relevado`, `modelado`) y fecha de corte.

## Arquitectura

```
client/src/
  pages/            Dashboard, Comparador, Historico, Internacional, Insights, Metodologia
  components/       layout (Sidebar, Topbar), ui-kit (Panel, Stat, Ticker, Badge), charts/
  hooks/            useMarket (queries tRPC), useCountUp
server/
  market/data.ts    dataset determinista (semilla fija) y generadores
  market/seed.ts    upsert idempotente de tiendas, ofertas, series, FX y ventas
  market/service.ts consultas a DB con fallback al dataset si la DB está vacía
  routers.ts        router `market` (summary, stores, offers, history, international, sales)
drizzle/schema.ts   stores, ramOffers, priceHistory, fxRates, salesEstimates
shared/market.ts    tipos compartidos y constantes (tipos de cambio, fuentes)
```

- La DB persiste snapshots; el frontend nunca depende de un scraping en vivo.
- Todas las consultas tienen fallback al dataset en memoria → la Preview nunca queda vacía.
- `manus-routes.json` y `app.config.ts` (logo) se mantienen antes del checkpoint.

## Diseño — "Terminal Criolla"

- **Movimiento:** terminal de laboratorio de datos, con guiño rioplatense; referencia a
  interfaces de monitoreo (Bloomberg terminal + htop) pasadas por una estética criolla.
- **Principios:** densidad informativa sin ruido; jerarquía por tipografía y hairlines, no por
  sombras; el verde ácido solo marca lo accionable; todo número tiene unidad, fuente y fecha.
- **Color:** fondo carbón #0B0F0C, paneles #10160F con borde #26301F, texto #E8F0E2, mute
  #8A9A82, acento verde ácido #B6F04A, alerta ámbar #F0B84A, rojo #FF6B5A, internacional
  cian #58C8E8. El verde es "señal", nunca decoración masiva.
- **Layout:** riel lateral numerado (01–06), barra de estado superior tipo ticker, grillas de
  paneles con hairlines y etiquetas `// SECCIÓN`, asimetría 8/4 y 7/5 en lugar de cards
  centradas. En mobile el riel se convierte en barra inferior.
- **Elementos firma:** ticker de cotizaciones, esquinas técnicas en paneles, etiquetas de
  calidad de dato (`REAL`, `MODELADO`), numeración de secciones y microcopy de terminal.
- **Interacción:** filtros inmediatos sin modales, hover que revela la fuente del dato,
  selección de series en el gráfico, calculadora de importación reactiva.
- **Animación:** entrada escalonada de paneles (120–400 ms), conteo de KPIs, línea de escaneo
  sutil en el header; nada que retrase la lectura.
- **Tipografía:** JetBrains Mono para todo (cifras tabulares), títulos con tracking ajustado y
  `uppercase` en etiquetas; jerarquía por tamaño/peso, no por familia.
- **Marca:** "RAM.AR / Observatorio de memoria" — rigor técnico, ironía local, transparencia.
  Personalidad: precisa, criolla, escéptica de los datos.
- **Voz:** directa y con guiño: "El precio no miente, el stock sí." / "Mirá el precio por GB,
  no el cartel."
- **Logo:** monograma `R/` en bloque verde ácido con barras de memoria, wordmark `RAM.AR`.
- **Color propia:** verde fósforo #B6F04A sobre carbón.

## Alcance de páginas

1. `/` Dashboard: ticker, 4 KPIs, índice de precios, precio por GB, ranking de tiendas,
   participación estimada, insights y alerta de contexto (crisis DRAM 2026).
2. `/comparador`: filtros DDR/capacidad/marca/tienda/orden, tabla con precio, ARS/GB, USD/GB,
   stock y enlace; mejor oferta destacada; distribución de precios.
3. `/historico`: series 2024–2026 por tienda y familia, rango temporal, DDR4 vs DDR5,
   variación mensual/interanual, correlación con dólar.
4. `/internacional`: Argentina vs Amazon/Newegg/PCPartPicker en USD/GB, brecha %, calculadora
   de importación (tipo de cambio, arancel, IVA, envío) con veredicto.
5. `/insights`: hallazgos, estacionalidad, demanda por capacidad, share y ticket promedio.
6. `/metodologia`: fuentes, definiciones, calidad de dato, limitaciones y fecha de corte.

## Riesgos y mitigación

- Precios reales cambian rápido → fecha de corte visible y etiqueta de calidad.
- Scraping en vivo no disponible → dataset calibrado + estructura lista para ingesta.
- DB no disponible → fallback determinista en el servicio.
