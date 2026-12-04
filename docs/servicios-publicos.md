# Servicios públicos: captura mensual y cobro

## Quién usa qué

| Ruta | Quién | Qué hace |
| --- | --- | --- |
| `/servicios` | Álvaro (celular, PIN de captura) | Por cada cuenta: foto y datos de la factura, foto y lectura de cada submedidor. |
| `/admin/servicios` | Propietario (PIN de administración) | Mes con fotos y cálculo, saldo y pagos, historial y auditoría, reglas de reparto y submedidores. |
| `/admin/servicios/cobro?arrendatario=…&periodo=YYYY-MM-01` | Propietario | Cuenta de cobro imprimible (o PDF) con anexo de fotos. |

## Puesta en marcha

1. Correr `supabase/migrations/003_servicios_captura.sql` en el SQL Editor del proyecto.
   Crea las tablas `sp_*`, el bucket privado `servicios-evidencia`, carga las tres
   cuentas reales del Local 3 y cierra las políticas públicas que dejó la migración 001.
2. Variables de entorno del servidor (Vercel):
   - `SUPABASE_SERVICE_ROLE_KEY` (la misma que usa `/api/limpiezas`)
   - `SERVICIOS_PIN_CAPTURA` (Álvaro) y `SERVICIOS_PIN_ADMIN` (propietario), distintos.
3. Si se conocen, registrar en Configuración el serial y la lectura inicial de cada
   submedidor. Si no, la primera vez Álvaro escribe también la lectura anterior.

Sin `SUPABASE_SERVICE_ROLE_KEY`, en desarrollo (`npm run dev`) el módulo guarda en
`.servicios-local/` (fuera de git), con PIN 1234 (captura) y 0000 (admin), y muestra
un aviso de modo local. En producción sin esa llave responde 503.

## Cálculo (sin IA, `src/lib/servicios/calculo.ts`)

```
base       = total factura − aseo − cargos fijos
precio     = valor unitario impreso en la factura, o base ÷ consumo de la factura
consumo    = lectura actual − lectura anterior            (por submedidor)
valor      = consumo × precio
remanente  = base − Σ valor de los arrendatarios          (áreas comunes y diferencias)
remanente y cargos fijos → regla de la cuenta (propietario, proporcional, iguales o %)
aseo       → % por arrendatario (contrato: 50 %)
```

Cada parte se redondea al peso y el propietario asume el resto: las partes suman
exactamente el total de la factura. La regla es versionada por mes (`sp_reglas`):
cambiarla no altera los meses anteriores.

## Evidencia y correcciones

- Las tablas `sp_*` solo aceptan INSERT; un trigger rechaza UPDATE y DELETE.
- Corregir crea una versión nueva (`reemplaza_id`) con motivo obligatorio; el admin
  ve todas las versiones y `sp_auditoria` guarda antes y después de cada acción.
- Cada foto se reduce a 2200 px, lleva al pie la fecha y hora de la toma y la
  cuenta, y se guarda con su huella SHA-256. Se leen con URLs firmadas de 1 hora.
- Si el arrendatario paga una factura completa directo a la empresa, se registra
  como pago tipo «Pagó la factura completa»: se le abona el total y queda debiendo su parte.
