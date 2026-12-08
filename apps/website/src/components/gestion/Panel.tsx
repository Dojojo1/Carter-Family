import type { ReactNode } from 'react';

/** Écran centré (connexion, changement de mot de passe). */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-noir px-5 text-ivoire">
      <div className="w-full max-w-sm">
        <p className="eyebrow mb-3 text-or">Carter Family — Gestion</p>
        <h1 className="mb-8 font-display text-4xl">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-ivoire/10 bg-anthracite/40 p-5 md:p-7">
      <h2 className="mb-5 text-xs uppercase tracking-[0.25em] text-ivoire/55">{title}</h2>
      {children}
    </section>
  );
}
