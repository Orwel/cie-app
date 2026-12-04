'use client';

import { Lock } from 'lucide-react';
import { useState } from 'react';

export default function PinGate({
  titulo,
  pedirNombre,
  nombreInicial,
  error,
  cargando,
  onEntrar,
}: {
  titulo: string;
  pedirNombre?: boolean;
  nombreInicial?: string;
  error?: string;
  cargando?: boolean;
  onEntrar: (pin: string, nombre: string) => void;
}) {
  const [pin, setPin] = useState('');
  const [nombre, setNombre] = useState(nombreInicial ?? '');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onEntrar(pin, nombre.trim());
      }}
      className="mx-auto flex max-w-sm flex-col gap-4 px-5 py-16"
    >
      <Lock className="text-ambar" size={32} aria-hidden />
      <h1 className="font-display text-3xl font-semibold">{titulo}</h1>
      {pedirNombre && (
        <label className="flex flex-col gap-1.5">
          <span className="label">Tu nombre</span>
          <input className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" required />
        </label>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="label">PIN</span>
        <input
          className="input text-center text-2xl tracking-[0.4em]"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          autoFocus={!pedirNombre}
        />
      </label>
      {error && (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
      <button className="btn-ambar" disabled={!pin || (pedirNombre && !nombre.trim()) || cargando}>
        {cargando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
