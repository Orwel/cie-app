'use client';

import { Printer } from 'lucide-react';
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
  const totalMes = calculos.reduce((s, c) => s + (c.partes[arr.id]?.total ?? 0), 0);
  const incompleto = calculos.some((c) => !c.completo);
  const previo = saldoArrendatario(datos, arr.id, moverPeriodo(periodo, -1));
  const pagosMes = vigentes(datos.pagos).filter((p) => p.arrendatario_id === arr.id && p.periodo === periodo && p.valor > 0);
  const abonosMes = pagosMes.reduce((s, p) => s + p.valor, 0);
  const totalPagar = previo.saldo + totalMes - abonosMes;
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

      <article className="mx-auto max-w-[210mm] bg-white p-[14mm] text-[12.5px] leading-relaxed text-black shadow print:shadow-none">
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

        {calculos.map((c) => {
          const p = c.partes[arr.id];
          const u = c.cuenta.unidad;
          return (
            <section key={c.cuenta.id} className="mt-4 break-inside-avoid">
              <h2 className="border-b border-black/40 font-semibold">
                {NOMBRE_SERVICIO[c.cuenta.servicio]} · {c.cuenta.proveedor} · cuenta {c.cuenta.numero_cuenta}
              </h2>
              {c.factura ? (
                <table className="mt-1 w-full tabular-nums">
                  <tbody className="[&_td]:py-0.5 [&_td:last-child]:text-right">
                    <tr><td>Factura: periodo {c.factura.periodo_desde ?? '?'} a {c.factura.periodo_hasta ?? '?'}, total {fmtCOP(c.factura.valor_total)}, consumo {fmtN(c.factura.consumo_total)} {u}</td><td /></tr>
                    {c.lineas.filter((l) => l.submedidor.arrendatario_id === arr.id).map((l) => (
                      <tr key={l.submedidor.id}>
                        <td>{l.submedidor.nombre}: lectura anterior {l.anterior !== null ? fmtN(l.anterior) : '—'}, actual {l.actual !== null ? fmtN(l.actual) : '—'} = {l.consumo !== null ? fmtN(l.consumo) : '—'} {u}</td>
                        <td />
                      </tr>
                    ))}
                    {c.precioUnitario !== null && (
                      <tr>
                        <td>
                          Consumo: {fmtN(p.consumo)} {u} × {fmtCOP(c.precioUnitario)} por {u}
                          {c.precioOrigen === 'CALCULADO' ? ` (${fmtCOP(c.base)} ÷ ${fmtN(c.factura.consumo_total)} ${u})` : ' (precio de la factura)'}
                        </td>
                        <td>{fmtCOP(p.valorConsumo)}</td>
                      </tr>
                    )}
                    {Math.round(p.remanente) !== 0 && <tr><td>Parte del remanente (áreas comunes)</td><td>{fmtCOP(p.remanente)}</td></tr>}
                    {Math.round(p.fijos) !== 0 && <tr><td>Parte de cargos fijos ({fmtCOP(c.factura.cargos_fijos)})</td><td>{fmtCOP(p.fijos)}</td></tr>}
                    {Math.round(p.aseo) !== 0 && <tr><td>Aseo: {fmtCOP(c.factura.aseo)} × {c.regla?.aseo?.[arr.id] ?? 0}%</td><td>{fmtCOP(p.aseo)}</td></tr>}
                    <tr className="border-t border-black/20 font-semibold"><td>Subtotal {c.cuenta.proveedor}</td><td>{c.completo ? fmtCOP(p.total) : 'pendiente'}</td></tr>
                  </tbody>
                </table>
              ) : (
                <p className="text-red-700">Falta la factura de este mes.</p>
              )}
            </section>
          );
        })}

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
