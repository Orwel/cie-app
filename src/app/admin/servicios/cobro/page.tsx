'use client';

import { Copy, MessageCircle, Printer } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { api, useSesion, type Respuesta } from '@/components/servicios/cliente';
import { fmtFechaHora } from '@/components/servicios/Evidencia';
import PinGate from '@/components/servicios/PinGate';
import { calcularMes, fmtCOP, fmtN, moverPeriodo, nombreMes, saldoArrendatario, vigentes } from '@/lib/servicios/calculo';
import { NOMBRE_SERVICIO } from '@/lib/servicios/tipos';

/** Datos del emisor que no viven en la base: se escriben una vez y quedan en este equipo. */
const CLAVE_EMISOR = 'servicios.emisor';
const EMISOR_VACIO = {
  nombre: 'Juan David ',
  documento: 'C.C. ',
  cuenta: 'Bancolombia, cuenta de ahorros N.º ',
  contacto: '',
};

function Editable({ valor, onChange, className = '' }: { valor: string; onChange: (v: string) => void; className?: string }) {
  return (
    <input
      className={`w-full border-b border-dashed border-black/30 bg-transparent outline-none focus:border-black print:border-0 ${className}`}
      value={valor}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function Cobro() {
  const q = useSearchParams();
  const arrId = q.get('arrendatario') ?? '';
  const periodo = q.get('periodo') ?? '';
  const { pin, setPin, listo } = useSesion();
  const [res, setRes] = useState<Respuesta | null>(null);
  const [error, setError] = useState('');
  const [emisor, setEmisor] = useState(EMISOR_VACIO);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    const g = localStorage.getItem(CLAVE_EMISOR);
    if (g) setEmisor({ ...EMISOR_VACIO, ...JSON.parse(g) });
  }, []);
  const setE = (k: keyof typeof EMISOR_VACIO) => (v: string) => {
    const n = { ...emisor, [k]: v };
    setEmisor(n);
    localStorage.setItem(CLAVE_EMISOR, JSON.stringify(n));
  };

  useEffect(() => {
    if (!listo || !pin) return;
    api<Respuesta>(pin, '', '/api/servicios/datos')
      .then((r) => (r.rol === 'admin' ? setRes(r) : setError('Se necesita el PIN de administración.')))
      .catch((e) => {
        if (e.status === 401) setPin(null);
        setError(e.message);
      });
  }, [listo, pin, setPin]);

  if (!listo) return null;
  if (!pin || !res) {
    return (
      <main className="min-h-[100dvh] bg-noche text-crema">
        <PinGate titulo="Cuenta de cobro" error={error} onEntrar={(p) => setPin(p)} />
      </main>
    );
  }

  const { datos, fotos } = res;
  const arr = datos.arrendatarios.find((a) => a.id === arrId);
  if (!arr || !/^\d{4}-\d{2}-01$/.test(periodo)) return <p className="p-6 text-crema">Arrendatario o mes inválido.</p>;

  const calculos = calcularMes(datos, periodo).filter((c) => c.partes[arr.id]);
  // Solo suman las cuentas completas: lo pendiente se cobra cuando llegue el dato.
  const totalMes = calculos.reduce((s, c) => s + (c.completo ? c.partes[arr.id]?.total ?? 0 : 0), 0);
  const incompleto = calculos.some((c) => !c.completo);
  const previo = saldoArrendatario(datos, arr.id, moverPeriodo(periodo, -1));
  const pagosMes = vigentes(datos.pagos).filter((p) => p.arrendatario_id === arr.id && p.periodo === periodo && p.valor > 0);
  const abonosMes = pagosMes.reduce((s, p) => s + p.valor, 0);
  const totalPagar = previo.saldo + totalMes - abonosMes;
  const EMOJI: Record<string, string> = { ENERGIA: '⚡', AGUA: '💧', GAS: '🔥' };
  const lineasMsg = calculos.map((c) => {
    const p = c.partes[arr.id];
    const nom = `${EMOJI[c.cuenta.servicio]} ${NOMBRE_SERVICIO[c.cuenta.servicio]}`;
    if (!c.completo) return `${nom}: pendiente (falta el recibo o la lectura)`;
    const aseoTxt = Math.round(p.aseo) ? ` + ${c.regla?.aseo?.[arr.id] ?? 0} % del aseo` : '';
    const compTxt = Object.entries(p.componentes)
      .filter(([, v]) => Math.round(v))
      .map(([k, v]) => {
        const r = c.regla?.componentes?.[k];
        const pct = r && typeof r === 'object' ? `${r[arr.id] ?? 0} % del ` : '';
        return ` + ${pct}${k} ${fmtCOP(v)}`;
      })
      .join('');
    const intTxt = p.intereses ? ` + intereses de mora ${fmtCOP(p.intereses)}` : '';
    return `${nom}: ${fmtN(p.consumo, 1)} ${c.cuenta.unidad} × $ ${fmtN(c.precioUnitario!, 2)}${compTxt}${aseoTxt}${intTxt} = ${fmtCOP(p.total)}`;
  });
  const mensaje = [
    `Hola 👋 Les comparto la cuenta de servicios públicos de ${nombreMes(periodo)} del ${arr.local}:`,
    ...lineasMsg,
    previo.saldo > 0 ? `Saldo pendiente anterior: ${fmtCOP(previo.saldo)}` : previo.saldo < 0 ? `Saldo a favor anterior: ${fmtCOP(-previo.saldo)}` : '',
    abonosMes ? `Pagos recibidos este mes: ${fmtCOP(abonosMes)}` : '',
    `*Total a pagar: ${fmtCOP(totalPagar)}*`,
    /\d/.test(emisor.cuenta)
      ? `Pago a ${emisor.cuenta.trim()}, dentro de los 5 días siguientes. Por favor envíen el comprobante.`
      : 'Pago dentro de los 5 días siguientes. Por favor envíen el comprobante.',
    'Adjunto la cuenta de cobro con las fotos de los recibos y los contadores.',
  ]
    .filter(Boolean)
    .join('\n');
  const numero = `${periodo.slice(0, 7).replace('-', '')}-${arr.local.replace(/\D/g, '') || 'X'}`;
  const hoy = new Date().toLocaleDateString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <main className="min-h-[100dvh] bg-neutral-200 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center gap-3 px-4 print:hidden">
        <Link href="/admin/servicios" className="text-sm text-neutral-700 underline">← Volver</Link>
        <span className="flex-1 text-xs text-neutral-600">Los campos subrayados se pueden editar antes de imprimir.</span>
        <button className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white" onClick={() => window.print()}>
          <Printer size={16} /> Imprimir / PDF
        </button>
      </div>

      <section className="mx-auto mb-4 max-w-[210mm] px-4 print:hidden">
        <div className="rounded-2xl bg-[#1f3b2d] p-4 text-[14px] leading-relaxed text-white shadow">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/60">Mensaje para WhatsApp</p>
          <p className="whitespace-pre-line">{mensaje}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#25d366] px-4 py-2 text-sm font-semibold text-black"
            >
              <MessageCircle size={16} /> Abrir en WhatsApp
            </a>
            <button
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold"
              onClick={() => navigator.clipboard.writeText(mensaje).then(() => setCopiado(true))}
            >
              <Copy size={16} /> {copiado ? 'Copiado ✓' : 'Copiar'}
            </button>
          </div>
          <p className="mt-2 text-xs text-white/60">Guarda la cuenta como PDF con «Imprimir / PDF» y adjúntala en el chat: lleva las fotos de recibos y contadores.</p>
        </div>
      </section>

      <article className="mx-auto max-w-[210mm] bg-white p-5 text-[12.5px] sm:p-[14mm] print:p-[14mm] leading-relaxed text-black shadow print:shadow-none">
        <header className="flex items-start justify-between border-b-2 border-black pb-3">
          <div>
            <h1 className="text-xl font-bold uppercase tracking-wide">Cuenta de cobro N.º {numero}</h1>
            <p>Servicios públicos · <span className="capitalize">{nombreMes(periodo)}</span></p>
          </div>
          <p className="text-right">Bogotá, {hoy}</p>
        </header>

        {incompleto && (
          <p className="mt-3 border border-red-600 p-2 font-semibold text-red-700">
            BORRADOR: faltan datos de este mes ({calculos.flatMap((c) => c.faltan).join(', ')}). No enviar.
          </p>
        )}

        <section className="mt-4 grid grid-cols-2 gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase text-neutral-500">Cobra</p>
            <Editable valor={emisor.nombre} onChange={setE('nombre')} className="font-semibold" />
            <Editable valor={emisor.documento} onChange={setE('documento')} />
            <Editable valor={emisor.contacto} onChange={setE('contacto')} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase text-neutral-500">Debe</p>
            <p className="font-semibold">{arr.nombre}</p>
            {arr.nit && <p>NIT {arr.nit}</p>}
            <p>{arr.local}, {arr.inmueble}</p>
            {arr.contrato && <p>{arr.contrato}</p>}
          </div>
        </section>

        <p className="mt-4">
          Por concepto de servicios públicos del {arr.local}, según las lecturas de los submedidores internos tomadas al llegar cada
          factura y el reparto pactado en el contrato:
        </p>

        <div className="-mx-1 overflow-x-auto px-1">
        <table className="mt-3 w-full text-[11px] tabular-nums sm:text-[13px] print:text-[13px] [&_td+td]:pl-2 [&_th+th]:pl-2">
          <thead className="border-b border-black text-left text-[9.5px] uppercase leading-tight text-neutral-600 sm:text-[10.5px]">
            <tr>
              <th className="py-1">Servicio</th>
              <th className="hidden text-right sm:table-cell print:table-cell">Lect. anterior</th>
              <th className="hidden text-right sm:table-cell print:table-cell">Lect. actual</th>
              <th className="text-right">Consumo</th>
              <th className="text-right">Precio</th>
              <th className="text-right">Valor</th>
            </tr>
          </thead>
          {calculos.map((c) => {
            const p = c.partes[arr.id];
            const u = c.cuenta.unidad;
            const l = c.lineas[0];
            const f = c.factura;
            const extra = [
              Math.round(p.aseo) ? `aseo ${fmtCOP(f?.aseo ?? 0)} × ${c.regla?.aseo?.[arr.id] ?? 0}% = ${fmtCOP(p.aseo)}` : '',
              Math.round(p.fijos) ? `cargos fijos ${fmtCOP(p.fijos)}` : '',
              Math.round(p.remanente) ? `ajuste ${fmtCOP(p.remanente)}` : '',
              ...Object.entries(p.componentes)
                .filter(([, v]) => Math.round(v))
                .map(([k, v]) => `${k} ${fmtCOP(c.separados[k] ?? 0)} → ${fmtCOP(v)}`),
              p.intereses ? `intereses de mora ${fmtCOP(p.intereses)} (${c.intereses?.motivo ?? ''})` : '',
            ].filter(Boolean);
            const sinPrecio = [
              ...Object.keys(c.separados),
              ...(c.intereses ? ['intereses'] : []),
            ];
            const fechas = f?.periodo_desde && f?.periodo_hasta ? ` del ${f.periodo_desde} al ${f.periodo_hasta}` : '';
            const explicacion = !f
              ? 'Falta el recibo de este mes.'
              : `Recibo${f.numero_factura ? ` ${f.numero_factura}` : ''}${fechas}: ${fmtCOP(f.valor_total)}, ${fmtN(f.consumo_total)} ${u}. ` +
                (sinPrecio.length ? `Precio por ${u} sin ${sinPrecio.join(' ni ')}: ${fmtCOP(c.base)} ÷ ${fmtN(f.consumo_total)} ${u}. ` : '') +
                (c.regla?.resto === arr.id && c.lineas.length
                  ? `Consumo = ${fmtN(f.consumo_total)} ${u} del recibo − ${fmtN(c.consumoSubmedidores, 1)} ${u} del contador del propietario.${l?.detalle ? ` Contador del propietario: ${l.detalle}.` : ''}`
                  : c.regla?.resto === arr.id
                    ? 'Cuenta del local: todo el consumo.'
                    : `Consumo según el contador ${l?.submedidor.serial ?? 'interno'}${l?.detalle ? `: ${l.detalle}` : ''}.`) +
                (extra.length ? ` Más ${extra.join(', ')}.` : '');
            return (
              <tbody key={c.cuenta.id} className="break-inside-avoid border-b border-black/15 [&_td]:align-top">
                <tr className="[&_td]:pt-1.5 [&_td]:whitespace-nowrap">
                  <td>
                    <b>{NOMBRE_SERVICIO[c.cuenta.servicio]}</b>
                  </td>
                  <td className="hidden text-right sm:table-cell print:table-cell">{l?.anterior != null ? fmtN(l.anterior) : '—'}</td>
                  <td className="hidden text-right sm:table-cell print:table-cell">{l?.actual != null ? fmtN(l.actual) : '—'}</td>
                  <td className="text-right">{c.precioUnitario !== null ? `${fmtN(p.consumo)} ${u}` : '—'}</td>
                  <td className="text-right">{c.precioUnitario !== null ? `$ ${fmtN(c.precioUnitario, 2)}` : '—'}</td>
                  <td className="text-right font-semibold">{c.completo ? fmtCOP(p.total) : 'pendiente'}</td>
                </tr>
                <tr>
                  <td colSpan={6} className="pb-1.5 text-[10px] leading-snug text-neutral-600 sm:text-[10.5px]">
                    {l?.anterior != null && l?.actual != null && (
                      <span className="sm:hidden print:hidden">
                        Contador: {fmtN(l.anterior)} → {fmtN(l.actual)}.{' '}
                      </span>
                    )}
                    {c.cuenta.proveedor} {c.cuenta.numero_cuenta}. {explicacion}
                  </td>
                </tr>
              </tbody>
            );
          })}
        </table>
        </div>
        <p className="mt-1 text-[10.5px] text-neutral-600">
          Lectura anterior y actual del contador interno de cada servicio. El precio por unidad es el de cada recibo.
        </p>

        <section className="mt-5 break-inside-avoid border-t-2 border-black pt-2">
          <table className="w-full tabular-nums">
            <tbody className="[&_td]:py-0.5 [&_td:last-child]:text-right">
              <tr><td>Servicios de <span className="capitalize">{nombreMes(periodo)}</span></td><td>{fmtCOP(totalMes)}</td></tr>
              {previo.saldo !== 0 && <tr><td>{previo.saldo > 0 ? 'Saldo pendiente de meses anteriores' : 'Saldo a favor de meses anteriores'}</td><td>{fmtCOP(previo.saldo)}</td></tr>}
              {pagosMes.map((pg) => (
                <tr key={pg.id}><td>Menos: {pg.tipo === 'PAGO_FACTURA' ? 'factura pagada directo a la empresa' : 'pago recibido'} el {pg.fecha}</td><td>−{fmtCOP(pg.valor)}</td></tr>
              ))}
              <tr className="text-base font-bold"><td>TOTAL A PAGAR</td><td>{fmtCOP(totalPagar)}</td></tr>
            </tbody>
          </table>
        </section>

        <section className="mt-4 break-inside-avoid">
          <p>
            Favor consignar dentro de los cinco (5) días siguientes a la recepción de esta cuenta, a:
          </p>
          <Editable valor={emisor.cuenta} onChange={setE('cuenta')} className="font-semibold" />
          <p className="mt-8">_______________________________</p>
          <p>{emisor.nombre}</p>
        </section>

        <section className="mt-6 break-before-page">
          <h2 className="border-b border-black/40 font-semibold">Anexo: soportes</h2>
          <p className="text-[11px] text-neutral-600">
            Fotos tomadas en el sitio, con la fecha y hora de la toma impresas al pie, y guardadas sin cambios desde entonces. La huella SHA-256 permite verificar que el archivo no cambió.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {calculos.flatMap((c) => {
              const items = [] as { ruta: string; titulo: string; tomada: string | null; sha: string | null }[];
              if (c.factura) items.push({ ruta: c.factura.foto_path, titulo: `Factura ${c.cuenta.proveedor} ${c.cuenta.numero_cuenta}`, tomada: c.factura.foto_tomada_en, sha: c.factura.foto_sha256 });
              c.lineas.forEach((l) => l.lectura && items.push({ ruta: l.lectura.foto_path, titulo: l.submedidor.nombre, tomada: l.lectura.foto_tomada_en, sha: l.lectura.foto_sha256 }));
              return items.map((it) => (
                <figure key={it.ruta} className="break-inside-avoid border border-black/20 p-1.5">
                  {it.ruta.endsWith('.pdf') ? (
                    <p className="p-4 text-center">PDF: {it.ruta}</p>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={fotos[it.ruta]} alt={it.titulo} className="max-h-[90mm] w-full object-contain" />
                  )}
                  <figcaption className="mt-1 text-[10px] leading-tight">
                    <b>{it.titulo}</b> · tomada {fmtFechaHora(it.tomada)}
                    <br />
                    <span className="break-all text-neutral-600">SHA-256 {it.sha ?? '—'}</span>
                  </figcaption>
                </figure>
              ));
            })}
          </div>
        </section>
      </article>
    </main>
  );
}

export default function CobroPage() {
  return (
    <Suspense>
      <Cobro />
    </Suspense>
  );
}
