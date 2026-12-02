# TODO — RAM Argentina

## 1. Modelo de datos y persistencia
- [x] Tablas `stores`, `ram_offers`, `price_history`, `fx_rates`, `sales_estimates` en Drizzle/MySQL, migración aplicada.
- [x] Dataset determinista calibrado con anclas reales de diciembre 2026 (DDR5 16 GB mediana ARS 646.102; DDR4 8 GB ARS 106.837–160.050; oficial 1.640 / blue 1.670 / tarjeta 2.132).
- [x] Seed idempotente: 14 tiendas (12 locales + Amazon/Newegg), 84 ofertas, 2.016 puntos de serie 2024-01→2026-12, FX y 432 filas de ventas estimadas.
- [x] Router tRPC `market` con summary, offers (filtros), history, international, sales y methodology; fallback si la DB está vacía.

## 2. Dashboard de inicio
- [x] KPIs: precio mediano por GB, índice base 2024=100 (ARS y USD), unidades/ticket estimado, brecha vs. Amazon, con fecha de corte.
- [x] Gráfico de índice de precios, precio por GB por capacidad/tipo, ranking real por tienda y participación estimada.
- [x] Ticker superior con dólar oficial/blue/tarjeta/MEP, estado del dataset, aviso de crisis DRAM y hallazgos.

## 3. Comparador de tiendas
- [x] Filtros por DDR4/DDR5, capacidad, marca, tienda y orden (precio, ARS/GB, USD/GB, stock), búsqueda y estado vacío.
- [x] Tabla con producto, tienda, spec, precio ARS, ARS/GB, USD/GB, stock, calidad del dato y enlace externo.
- [x] Mejor oferta por capacidad destacada y distribución de precios del conjunto filtrado.

## 4. Series históricas
- [x] Gráfico 2024–2026 por tienda y familia con selector de rango, moneda ARS/USD y hasta 7 tiendas.
- [x] Comparación DDR4 vs DDR5, variación nominal/USD, pico, correlación con el dólar y tabla mensual.
- [x] Advertencia visible de serie modelada/calibrada.

## 5. Comparación internacional e importación
- [x] Comparación Argentina vs Amazon/Newegg en USD/GB y brecha porcentual por familia.
- [x] Calculadora con tipo de cambio (oficial, tarjeta, MEP, blue), arancel, IVA, envío, gestión y franquicia USD 400; veredicto.
- [x] Supuestos y fuentes internacionales documentados.

## 6. Insights, metodología y calidad
- [x] Hallazgos, estacionalidad (Hot Sale, CyberMonday), demanda por capacidad, share y ticket promedio.
- [x] Metodología: fuentes con enlaces, definiciones, etiquetas de calidad, limitaciones y comandos de actualización.
- [x] Fecha de corte, disclaimer y guía para conectar datos en vivo.

## 7. Experiencia y entrega
- [x] Diseño "Terminal Criolla" responsive, riel numerado, tema oscuro/claro y estados de carga.
- [x] `manus-routes.json`, `app.config.ts` con logo, preview funcionando en puerto 3000.
- [x] Diagnósticos TypeScript limpios y build correcto.
- [x] Checkpoint en `origin/main` y verificación final de entrega.
