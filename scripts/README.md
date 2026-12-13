# Datos de ejemplo

```bash
npm run datos:demo
```

Genera cinco archivos en `public/demo/` con forma de exportaciones de SAP. Son ficticios: ningún cliente, proveedor ni transportista existe. Las semillas son fijas, así que cada ejecución produce exactamente los mismos datos. Pedidos y OCs comparten una; el inventario y la crisis actual tienen la suya, para que ajustar un bloque no altere los demás. Fecha de corte: **11 dic 2026**.

| Archivo | Imita | Filas | Qué contiene |
|---|---|---|---|
| `pedidos_clientes.xlsx` | VA05 | 400 | Pedidos de venta: cliente, producto (diámetro y grado API), toneladas, fechas solicitada, prometida y real, estatus y causa de retraso |
| `ordenes_compra.xlsx` | ME2N | ~200 | OCs de bobina (imputación **E** al pedido de venta que respaldan) y de insumos; fecha pactada contra última recepción |
| `entregas.xlsx` | VL06O | ~380 | Una entrega por pedido embarcado o planificado: transportista y fechas plan/real de embarque y entrega |
| `inventario_sistema.xlsx` | MB52 | ~250 | Stock libre utilización y valor por material y almacén |
| `inventario_fisico.xlsx` | Conteo | ~250 | Cantidad contada por material y almacén |

## Cómo se relacionan

- `Documento ventas` une pedidos con entregas.
- `Pedido de venta` en las OCs de materia prima une la bobina con el pedido que la necesita. Así una OC vencida se convierte en una alerta temprana del pedido.
- `Material` + `Almacén` unen el stock del sistema con el conteo físico.

## Hallazgos sembrados

| Hallazgo | Dónde se ve |
|---|---|
| **Laminados Cerro Prieto** llega a tiempo en ~1 de cada 4 OCs de bobina, ~9 días de retraso promedio; Aceros Planos del Norte, en ~9 de cada 10 | Ranking de proveedores |
| **Agosto**: OTIF cae a ~66 % (resto del año 78–94 %) por falta de bobina de Cerro Prieto | Tendencia mensual de OTIF |
| **Fletes Centauro** cumple el tiempo de tránsito en ~71 % de sus entregas; los demás, 89–98 % | Ranking de transportistas |
| Transportista + materia prima explican ~80 % de los pedidos tarde | Pareto de causas |
| ~17 OCs vencidas al corte, 13 de ellas de bobina para pedidos que aún no se embarcan | Pedidos en riesgo |
| **Crisis actual**: alrededor del corte Cerro Prieto vuelve a fallar; ~6 pedidos prometidos a principios de diciembre siguen sin entregarse | Pedidos en riesgo (retrasados) |
| El **patio exterior (PT02)** concentra las diferencias de inventario grandes | Conciliación por almacén |
| Exportaciones a Sudamérica con retrasos por **documentación** | Pareto y detalle de pedidos |
| Casos de borde: 2 materiales contados que no existen en sistema, 1 material sin conteo | Conciliación |

Las cifras exactas se imprimen al correr el script.

## Estructura

```
scripts/
├── generar-datos-demo.ts   Punto de entrada: columnas de cada archivo y escritura
└── demo/
    ├── catalogos.ts        Clientes, proveedores, transportistas, productos, bobinas, insumos y sus perfiles de desempeño
    ├── generadores.ts      Pedidos y entregas, OCs, inventario sistema vs físico
    ├── aleatorio.ts        Generador con semilla (reproducible)
    ├── fechas.ts           Fechas en UTC, días hábiles
    ├── excel.ts            Escritura .xlsx con formato de fecha de SAP (dd.mm.aaaa)
    └── resumen.ts          Imprime los hallazgos para verificar el generador
```

Los perfiles de desempeño están en `catalogos.ts`, por ejemplo `probabilidadRetraso` de cada proveedor o `probabilidadFalla` de cada transportista. Cambiarlos cambia la historia que cuentan los datos.
