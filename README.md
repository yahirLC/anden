# Andén — torre de control de pedidos

Herramienta interna (ficticia) para operaciones comerciales y logística de una planta de tubería de acero. Lee las exportaciones de SAP en Excel y responde cuatro preguntas:

1. **¿Qué pedidos van a fallar?** Antes de que fallen, con una regla explicable.
2. **¿Cómo vamos contra la meta?** OTIF, % a tiempo, % completo, exactitud de inventario y OCs vencidas, con tendencia mensual.
3. **¿Quién nos está fallando?** Ranking de proveedores y transportistas, y las causas de retraso en un Pareto.
4. **¿El inventario cuadra?** Conciliación físico contra sistema, por almacén y en valor.

Para cada caso redacta el correo de seguimiento al cliente, proveedor o transportista, y cada vista se exporta a Excel tal como está filtrada.

Todo corre en el navegador: los archivos no salen de la computadora del usuario y no hay servidor.

## Cómo correrlo

```bash
npm install
npm run dev          # http://localhost:3000 → "Usar datos de ejemplo"
npm test             # pruebas de indicadores, regla de riesgo, lectura de archivos y correos
npm run datos:demo   # regenera los Excel de ejemplo en public/demo/
npm run build        # sitio estático, listo para Vercel
```

## Archivos que lee

| Archivo | Transacción SAP | Se usa para |
|---|---|---|
| Pedidos de clientes | VA05 | OTIF, semáforo, Pareto, correos al cliente |
| Órdenes de compra | ME2N | OCs vencidas, ranking de proveedores, regla de riesgo |
| Entregas | VL06O | Ranking de transportistas, regla de riesgo |
| Inventario en sistema | MB52 | Conciliación |
| Inventario físico | Conteo | Conciliación |

Acepta `.xlsx`, `.xls` y `.csv`. Valida que estén las columnas obligatorias (reconoce variantes de nombre como `Doc. ventas` o `Documento de ventas`), entiende fechas `dd.mm.aaaa` y números con formato europeo o americano, y quita ceros a la izquierda en folios para poder cruzar archivos. Si falta un archivo, solo se apagan las vistas que lo necesitan.

## Cómo se calcula cada indicador

Las metas y tolerancias viven en un solo archivo: `src/lib/indicadores/metas.ts`.

| Indicador | Cálculo | Meta |
|---|---|---|
| **OTIF** | Pedidos entregados a tiempo **y** completos ÷ pedidos que ya debían entregarse (fecha prometida ≤ corte). Un pedido vencido sin entregar cuenta como incumplido. | 95 % |
| **% a tiempo** | Fecha real de entrega ≤ fecha prometida | 96 % |
| **% completo** | Entregado ≥ 98 % de lo pedido (tolerancia de báscula) | 98 % |
| **Exactitud de inventario** | Materiales cuyo conteo difiere del sistema en 1 % o menos ÷ materiales contados | 98 % |
| **OCs vencidas** | OCs con saldo pendiente cuya fecha pactada ya pasó | 0 |
| **Cumplimiento de proveedor** | OCs cuya última recepción fue en o antes de la fecha pactada. Las abiertas no entran al porcentaje; las vencidas se cuentan aparte. | 90 % |
| **Cumplimiento de transportista** | Entregas cuyo tránsito real no excedió el planeado. Un embarque tardío por planta no se le carga al transportista. | 90 % |

## Regla de riesgo (`src/lib/riesgo/evaluar.ts`)

Cada pedido abierto pasa por siete reglas. Cada regla que aplica suma puntos y deja la evidencia concreta (número de OC, proveedor, fechas, % del transportista), que es lo que se ve al abrir el pedido.

| Regla | Puntos |
|---|---|
| La fecha prometida ya pasó y no se ha entregado | 50 |
| Una OC de bobina ligada al pedido está vencida | 40 |
| El embarque planeado no ha salido | 30 |
| Faltan 5 días o menos y no se ha embarcado | 25 |
| La bobina está con un proveedor que cumple < 90 % | 20 |
| Faltan 10 días o menos y no hay entrega creada | 20 |
| El transportista asignado cumple < 90 % | 15 |

- **Retrasado:** ya pasó la fecha prometida.
- **En riesgo:** 30 puntos o más.
- **En tiempo:** el resto.

El puntaje se topa en 100. La tabla se ordena por semáforo, luego por puntaje y luego por holgura (días a la fecha prometida). Si falta el archivo de OCs o de entregas, las reglas que lo necesitan se omiten y la pantalla lo dice.

## Conciliación y recuento (`src/lib/indicadores/recuento.ts`)

Se pide recontar un material si la diferencia es de **USD 5,000 o más**, de **5 % o más**, o si aparece solo en una de las dos fuentes. Un material sin conteo no se valoriza como faltante: no se sabe cuánto hay.

## Pareto de causas (`src/lib/indicadores/pareto.ts`)

Las causas de los pedidos entregados tarde se ordenan de mayor a menor. Las "vitales" son el grupo mínimo que llega al 80 % acumulado: una causa entra si el acumulado **antes** de ella es menor a 80 %.

## Arquitectura

```
src/
├── app/                  Una ruta por vista (todas estáticas)
├── lib/
│   ├── datos/            Esquemas de columnas, lectura de Excel/CSV, interpretación de fechas y números
│   ├── indicadores/      OTIF, desempeño, inventario, recuento, Pareto, metas
│   ├── riesgo/           Regla de riesgo explicable
│   ├── analisis/         analizar(datos, corte): junta todo en un solo resultado
│   ├── seguimiento/      Borradores de correo
│   ├── exportar/         Exportación a Excel de la vista filtrada
│   └── estado/           Contextos de React: datos cargados y análisis
└── components/           Una carpeta por vista, más comunes/, marco/ y ui/ (shadcn)
```

- **La lógica de negocio no depende de React.** `analizar()` es una función pura: recibe los datos y la fecha de corte y regresa todos los indicadores. Se calcula una sola vez y las vistas solo la leen. Por eso se puede probar con Vitest sin navegador.
- **Fecha de corte explícita.** Con los datos de ejemplo es el 11 dic 2026; con archivos propios es la fecha de hoy. Así los resultados son reproducibles.
- **Datos en el navegador.** Los archivos se leen con SheetJS y se guardan en la sesión del navegador para sobrevivir una recarga.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Tremor · Recharts · Lucide · Motion · SheetJS · Vitest.

## Datos de ejemplo

Son ficticios y reproducibles (semilla fija). Imitan las exportaciones de SAP y traen hallazgos sembrados: un proveedor de bobina que se retrasa seguido, un transportista con peor desempeño, una caída de OTIF en agosto y un patio exterior con diferencias de inventario grandes. Detalle en [`scripts/README.md`](scripts/README.md).

Ningún nombre de cliente, proveedor o transportista corresponde a una empresa real.

---

<sub>Desarrollado con apoyo de Claude (Anthropic) como asistente de programación.</sub>
