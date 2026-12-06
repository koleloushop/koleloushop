'use client';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="screen-center">
      <div className="col" style={{ alignItems: 'center', maxWidth: 420 }}>
        <h1 style={{ fontSize: '1.6rem' }}>Oups…</h1>
        <p className="muted">{error.message?.includes('Backend') ? 'Le service est momentanément indisponible. · The service is temporarily unavailable.' : 'Une erreur est survenue. · Something went wrong.'}</p>
        <button className="btn btn-lg" onClick={reset}>↻</button>
      </div>
    </div>
  );
}
