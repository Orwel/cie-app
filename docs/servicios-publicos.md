# Servicios públicos: captura mensual y cobro

## Quién usa qué

| Ruta | Quién | Qué hace |
| --- | --- | --- |
| `/servicios` sin PIN | Cualquiera (arrendataria: luz del local; propietario: agua) | Foto y lectura de un contador. No muestra valores en pesos. |
| `/servicios` con PIN | Álvaro (celular, PIN de captura) | Por cada cuenta: foto y datos de la factura, foto y lectura de cada submedidor. |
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

## Cobro mensual automático

```
día ~17  Enel lee su medidor (ciclo 15)  →  la arrendataria sube la foto del submedidor 23016595
         y el propietario la del contador AWA en cielocanto.com/servicios (sin PIN)
días después  Enel / Acueducto mandan la factura virtual al Hotmail del propietario
         →  regla de Outlook la reenvía a la dirección de Postmark Inbound
         →  Postmark hace POST a /api/servicios/correo?clave=…  →  la app lee el PDF y registra la factura
admin    /admin/servicios muestra el mes calculado; /admin/servicios/cobro arma la cuenta y el WhatsApp
```

- **Lector de facturas** (`src/lib/servicios/lector-factura.ts`, sin IA): reconoce Enel 0521937-7,
  Acueducto 11527301 y Vanti 64211690 por el texto del PDF y saca número, periodo, consumo,
  valor del periodo, total a pagar, saldo anterior, acueducto, alcantarillado, intereses de mora y
  financiación. Probado con los PDF reales de 2026. En Enel el valor del mes es
  total a pagar − saldo anterior (así cuadran los meses con saldo a favor o reliquidación).
- **Entrada de facturas, pieza aparte**: `lector-factura.ts` (texto → datos) e `ingesta.ts` (PDF → factura registrada) no dependen de cómo llega el PDF. Hoy: subir el PDF a mano. El correo queda listo pero apagado mientras no exista `SERVICIOS_CLAVE_CORREO` (responde 401). Otra fuente (portal, correo) solo tiene que llamar a `ingerirPdf`.
- **Correo** (`/api/servicios/correo`): acepta el JSON de Postmark Inbound (adjuntos PDF o ZIP de
  factura electrónica) o un enlace directo al PDF en un dominio de la empresa. Nunca entra con
  usuario y contraseña a los portales. Cada correo queda en la auditoría (acción RECIBIR).
  Si una factura ya está (mismo número) no hace nada; si en el mes hay una digitada a mano sin
  número, la reemplaza con una corrección.
- **Subir PDF** (`/admin/servicios`, botón «Subir PDF de factura»): el mismo lector, por si un correo no llega.
- **Lecturas con fecha**: cada lectura guarda el día de la foto. Si la factura trae periodo, el consumo
  del submedidor es la lectura al cierre del periodo menos la del día anterior a su inicio,
  interpolando por días entre fotos separadas máximo 40 días (luz, foto mensual hacia el 17) o 70 días (agua, foto bimestral hacia el 10). Si no hay fotos cerca, el mes queda
  pendiente en vez de cobrar un número estimado.
- **Reglas** (cláusula novena, migración 004): luz → el local paga su submedidor al precio
  factura ÷ kWh, aseo 50/50; agua → el propietario paga sus m³ (AWA), el local el resto, acueducto por
  m³ al precio de la factura, alcantarillado 50/50; gas → 100 % del local, sin la financiación.
  Intereses de mora: a cargo de quien pagó tarde la factura anterior (pago «Pagó la factura completa»
  con fecha posterior al pago oportuno); si no hay registro, del propietario. Se puede fijar a mano.

### Puesta en marcha del correo (una sola vez)

1. Correr `supabase/migrations/004_servicios_facturas_automaticas.sql`.
2. Inscribir las cuentas en factura virtual: Enel (enel.com.co → Factura Virtual) y Acueducto
   (Oficina Virtual) con el correo del propietario.
3. Crear un servidor en Postmark (plan gratuito) y en *Inbound* poner como webhook
   `https://cielocanto.com/api/servicios/correo?clave=<SERVICIOS_CLAVE_CORREO>`.
4. Variable en Vercel: `SERVICIOS_CLAVE_CORREO` (larga y aleatoria). Opcional:
   `SERVICIOS_HOSTS_FACTURA` (dominios extra de donde se permite descargar el PDF por enlace).
5. En Outlook (Hotmail): regla «de Enel o del Acueducto → reenviar a» la dirección inbound de Postmark.

Por qué no un robot que descargue el recibo: la «Factura exprés» de Enel tiene reCAPTCHA y no trae el
detalle, y el Acueducto solo da la factura con inicio de sesión. El correo es la vía estable.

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
