'use client';

import { Card } from '@/components/ui';

export function PortalLoading() {
  return (
    <div style={{ padding: '24px 0' }} aria-busy="true" aria-live="polite">
      <Card className="panel">
        <div className="muted small">Chargement des données en cours…</div>
      </Card>
    </div>
  );
}

export function PortalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div style={{ padding: '24px 0' }} role="alert">
      <Card className="panel" style={{ borderLeft: '4px solid #DC2626' }}>
        <h2 className="section-title" style={{ color: '#991B1B' }}>
          Erreur de chargement des données
        </h2>
        <p className="muted small" style={{ marginBottom: 14 }}>
          Impossible de récupérer les informations depuis la base de données. Aucune donnée fictive n&apos;a été affichée.
          {error?.digest ? ` (Réf: ${error.digest})` : ''}
        </p>
        <button type="button" className="btn light" onClick={reset}>
          Réessayer
        </button>
      </Card>
    </div>
  );
}
