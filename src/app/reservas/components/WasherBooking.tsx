'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { addDays, format, isSameDay, startOfDay } from 'date-fns';
import { enUS, es } from 'date-fns/locale';
import { CheckCircle2, ChevronDown, Loader2 } from 'lucide-react';
import { supabase, type Reserva } from '@/lib/supabase';
import { LAVADORA_MIN_HORAS, LAVADORA_PASOS, LAVADORA_PASOS_EN, LAVADORA_PRECIO } from '@/data/lavadora';
import { useLang } from '@/components/i18n/LangProvider';
import type { Lang } from '@/lib/i18n';

const HORAS = Array.from({ length: 18 }, (_, i) => i + 6); // 6:00 a 23:00
const DIAS = 14;

const horaNum = (h: string) => parseInt(h.slice(0, 2), 10);
const etiquetaHora = (h: number, lang: Lang = 'es') => {
  const am = h < 12 || h === 24;
  const sufijo = lang === 'en' ? (am ? 'AM' : 'PM') : am ? 'a. m.' : 'p. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${sufijo}`;
};
const precio = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(
  LAVADORA_PRECIO
);

/** Video de cómo usar la torre: en inglés cuando exista, si no, el de español. */
const VIDEO_LAVADORA = {
  es: { src: '/videos/como-usar-lavadora-secadora.mp4', poster: '/videos/como-usar-lavadora-secadora.jpg' },
  en: { src: '/videos/como-usar-lavadora-secadora.mp4', poster: '/videos/como-usar-lavadora-secadora.jpg' },
};

export default function WasherBooking() {
  const { lang, t } = useLang();
  const loc = lang === 'en' ? enUS : es;
  const hora = (h: number) => etiquetaHora(h, lang);
  const pasos = lang === 'en' ? LAVADORA_PASOS_EN : LAVADORA_PASOS;
  const hoy = useMemo(() => startOfDay(new Date()), []);
  const dias = useMemo(() => Array.from({ length: DIAS }, (_, i) => addDays(hoy, i)), [hoy]);
  const [dia, setDia] = useState(hoy);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [cargando, setCargando] = useState(true);
  const [inicio, setInicio] = useState<number | null>(null);
  const [fin, setFin] = useState<number | null>(null); // hora exclusiva
  const [aviso, setAviso] = useState('');
  const [ok, setOk] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('reservas')
      .select('*')
      .gte('fecha', format(hoy, 'yyyy-MM-dd'))
      .lte('fecha', format(addDays(hoy, DIAS), 'yyyy-MM-dd'))
      .eq('lavadora', 'blanca')
      .in('estado', ['pendiente', 'confirmada']);
    if (!error && data) setReservas(data as Reserva[]);
    setCargando(false);
  }, [hoy]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const delDia = useMemo(
    () => reservas.filter((r) => r.fecha === format(dia, 'yyyy-MM-dd')),
    [reservas, dia]
  );

  const ocupadaPor = (h: number) => delDia.find((r) => horaNum(r.hora_inicio) <= h && h < horaNum(r.hora_fin));
  const pasada = (h: number) => isSameDay(dia, new Date()) && h <= new Date().getHours();
  const ocupacionDia = (d: Date) => {
    const f = format(d, 'yyyy-MM-dd');
    const horas = reservas
      .filter((r) => r.fecha === f)
      .reduce((acc, r) => acc + (horaNum(r.hora_fin) - horaNum(r.hora_inicio)), 0);
    return Math.min(1, horas / HORAS.length);
  };

  const cambiarDia = (d: Date) => {
    setDia(d);
    setInicio(null);
    setFin(null);
    setAviso('');
  };

  const tocarHora = (h: number) => {
    setAviso('');
    if (ocupadaPor(h) || pasada(h)) return;
    if (inicio === null || fin !== null || h < inicio) {
      setInicio(h);
      setFin(null);
      return;
    }
    const nuevoFin = h + 1;
    if (nuevoFin - inicio < LAVADORA_MIN_HORAS) {
      setAviso(
        t(
          `El mínimo es ${LAVADORA_MIN_HORAS} horas. Elige una hora final más tarde.`,
          `The minimum is ${LAVADORA_MIN_HORAS} hours. Pick a later end time.`
        )
      );
      return;
    }
    for (let x = inicio; x < nuevoFin; x++) {
      if (ocupadaPor(x)) {
        setAviso(t('Hay otra reserva en medio. Elige un rango libre.', 'Another booking is in the way. Pick a free range.'));
        return;
      }
    }
    setFin(nuevoFin);
  };

  const enRango = (h: number) => inicio !== null && (fin === null ? h === inicio : h >= inicio && h < fin);

  if (ok) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-6 py-20 text-center">
        <CheckCircle2 size={64} className="text-verde" aria-hidden />
        <h1 className="font-display text-3xl font-semibold">{t('¡Reserva enviada!', 'Booking sent!')}</h1>
        <p className="text-gris">
          {lang === 'en'
            ? `${format(dia, 'EEEE, MMMM d', { locale: enUS })}, from ${hora(inicio!)} to ${hora(fin!)}.`
            : `${format(dia, "EEEE d 'de' MMMM", { locale: es })}, de ${hora(inicio!)} a ${hora(fin!)}.`}
        </p>
        <button
          type="button"
          className="btn-ambar w-full"
          onClick={() => {
            setOk(false);
            setInicio(null);
            setFin(null);
            cargar();
          }}
        >
          {t('Hacer otra reserva', 'Make another booking')}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-10">
      <section className="flex min-w-0 flex-col gap-4">
        <div>
          <p className="label">{t('TORRE LAVADORA + SECADORA BLANCA', 'WHITE WASHER + DRYER TOWER')}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {t('Reserva tu turno', 'Book your slot')}
          </h1>
          <p className="mt-2 text-sm text-gris">
            {lang === 'en'
              ? `Tap the start time and then the end time. Minimum ${LAVADORA_MIN_HORAS} hours · ${precio} per use. The grey washer is out of service.`
              : `Toca la hora de inicio y luego la hora final. Mínimo ${LAVADORA_MIN_HORAS} horas · ${precio} por uso. La lavadora gris está fuera de servicio.`}
          </p>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label={t('Días', 'Days')}>
          {dias.map((d) => {
            const activo = isSameDay(d, dia);
            const ocup = ocupacionDia(d);
            return (
              <button
                key={d.toISOString()}
                type="button"
                role="tab"
                aria-selected={activo}
                onClick={() => cambiarDia(d)}
                className={`flex min-w-[60px] flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 ${
                  activo ? 'border-ambar bg-ambar text-[#1a1206]' : 'border-white/[0.08] text-crema hover:bg-white/5'
                }`}
              >
                <span className={`text-[11px] ${activo ? '' : 'text-gris'}`}>
                  {isSameDay(d, hoy) ? t('hoy', 'today') : format(d, 'EEE', { locale: loc })}
                </span>
                <span className="font-display text-lg font-semibold">{format(d, 'd')}</span>
                <span className={`h-1 w-8 overflow-hidden rounded-full ${activo ? 'bg-black/20' : 'bg-white/10'}`}>
                  <span
                    className={`block h-1 ${activo ? 'bg-[#1a1206]' : 'bg-gris'}`}
                    style={{ width: `${ocup * 100}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5" aria-busy={cargando}>
          {HORAS.map((h) => {
            const r = ocupadaPor(h);
            const sel = enRango(h);
            const off = pasada(h);
            return (
              <div key={h} className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3">
                <span className="text-xs text-gris">{hora(h)}</span>
                <button
                  type="button"
                  onClick={() => tocarHora(h)}
                  disabled={!!r || off}
                  className={`flex min-h-[44px] items-center rounded-xl px-4 text-left text-sm transition ${
                    sel
                      ? 'bg-ambar/20 text-ambar-claro shadow-[inset_3px_0_0_#f2a541]'
                      : r
                        ? 'bg-white/[0.07] text-[#cfcac2]'
                        : off
                          ? 'text-gris/40'
                          : 'border border-dashed border-white/[0.14] text-gris hover:border-ambar/60 hover:text-crema'
                  }`}
                >
                  {sel
                    ? h === inicio
                      ? t('Tu reserva · inicio', 'Your booking · start')
                      : t('Tu reserva', 'Your booking')
                    : r
                      ? t('Ocupado', 'Taken')
                      : off
                        ? t('Ya pasó', 'Past')
                        : t('Libre', 'Free')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <Formulario
          dia={dia}
          inicio={inicio}
          fin={fin}
          aviso={aviso}
          onOk={() => setOk(true)}
        />
        <details className="glass p-4">
          <summary className="flex cursor-pointer items-center justify-between font-display font-semibold">
            {t('Cómo usar la lavadora-secadora', 'How to use the washer-dryer')} <ChevronDown size={18} aria-hidden />
          </summary>
          <video
            className="mt-3 w-full rounded-2xl border border-white/10"
            key={lang}
            src={VIDEO_LAVADORA[lang].src}
            poster={VIDEO_LAVADORA[lang].poster}
            controls
            playsInline
            preload="none"
            aria-label={t('Video: cómo usar la lavadora-secadora paso a paso', 'Video: how to use the washer-dryer step by step')}
          />
          <p className="label mt-4">{t('LAVADO · ABAJO', 'WASH · BOTTOM')}</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[#cfcac2]">
            {pasos.lavado.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <p className="label mt-4">{t('SECADO · ARRIBA', 'DRY · TOP')}</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[#cfcac2]">
            {pasos.secado.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </details>
      </aside>
    </div>
  );
}

function Formulario({
  dia,
  inicio,
  fin,
  aviso,
  onOk,
}: {
  dia: Date;
  inicio: number | null;
  fin: number | null;
  aviso: string;
  onOk: () => void;
}) {
  const { lang, t } = useLang();
  const hora = (h: number) => etiquetaHora(h, lang);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [pago, setPago] = useState<'efectivo' | 'nequi' | ''>('');
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const listo = inicio !== null && fin !== null;
  const puede = listo && nombre.trim() && telefono.trim() && pago && acepto && !enviando;

  const enviar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!puede || inicio === null || fin === null) return;
    setEnviando(true);
    setError('');
    const { error: err } = await supabase.from('reservas').insert({
      fecha: format(dia, 'yyyy-MM-dd'),
      hora_inicio: `${String(inicio).padStart(2, '0')}:00`,
      hora_fin: `${String(fin).padStart(2, '0')}:00`,
      lavadora: 'blanca',
      nombre_huésped: nombre.trim(),
      telefono: telefono.trim(),
      metodo_pago: pago,
      estado: 'pendiente',
      pago_realizado: false,
    });
    setEnviando(false);
    if (err) setError(err.message);
    else onOk();
  };

  return (
    <form id="reserva" onSubmit={enviar} className="glass flex flex-col gap-4 bg-noche-2 p-5">
      <p className="label">{t('TU RESERVA', 'YOUR BOOKING')}</p>
      <p className="-mt-2 font-display text-2xl font-semibold leading-tight">
        {listo
          ? lang === 'en'
            ? `${format(dia, 'EEE, MMM d', { locale: enUS })} · ${hora(inicio!)} to ${hora(fin!)}`
            : `${format(dia, 'EEE d MMM', { locale: es })} · ${hora(inicio!)} a ${hora(fin!)}`
          : inicio !== null
            ? t(`Desde ${hora(inicio)}… elige la hora final`, `From ${hora(inicio)}… pick the end time`)
            : t('Elige un horario', 'Pick a time')}
      </p>
      {aviso && (
        <p className="text-sm text-ambar-claro" role="alert">
          {aviso}
        </p>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="label">{t('Nombre', 'Name')}</span>
        <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="label">{t('Teléfono', 'Phone')}</span>
        <input
          className="input"
          type="tel"
          value={telefono}
          onChange={(e) => setTelefono(e.target.value)}
          autoComplete="tel"
          placeholder="300 123 4567"
        />
      </label>
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="label mb-1.5">{t('Método de pago', 'Payment method')}</legend>
        {(
          [
            ['efectivo', t('Efectivo', 'Cash'), ''],
            ['nequi', 'Nequi', '311 346 3082'],
          ] as const
        ).map(([v, t, sub]) => (
          <label
            key={v}
            className={`flex cursor-pointer flex-col rounded-xl border p-3 text-sm ${
              pago === v ? 'border-ambar bg-ambar/10' : 'border-white/[0.12]'
            }`}
          >
            <input type="radio" name="pago" className="sr-only" checked={pago === v} onChange={() => setPago(v)} />
            <strong>{t}</strong>
            {sub && <span className="text-xs text-gris">{sub}</span>}
          </label>
        ))}
      </fieldset>
      <div className="glass flex items-center justify-between px-4 py-3">
        <span>{t('Costo por uso', 'Cost per use')}</span>
        <strong className="font-display text-xl text-ambar">{precio}</strong>
      </div>
      <label className="flex items-start gap-2 text-xs leading-relaxed text-gris">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-[#f2a541]"
          checked={acepto}
          onChange={(e) => setAcepto(e.target.checked)}
        />
        {t(
          'Acepto: el pago no incluye detergente, debo recoger mi ropa a tiempo y soy responsable del uso adecuado de la máquina.',
          'I agree: the fee does not include detergent, I must pick up my clothes on time and I am responsible for using the machine properly.'
        )}
      </label>
      {error && (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-ambar" disabled={!puede}>
        {enviando ? <Loader2 className="animate-spin" size={18} aria-hidden /> : null}
        {t('Confirmar reserva', 'Confirm booking')}
      </button>
    </form>
  );
}
