import { useState } from 'react';
import {
  downloadJsonReport,
  saveReport,
  type ReportPayload,
} from '../api/client';

interface Props {
  payload: ReportPayload;
  filename?: string;
}

export function SaveReportButton({ payload, filename }: Props) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    setStatus('Guardando...');

    const saved = await saveReport(payload);
    if (saved) {
      setStatus(`Guardado en backend (ID ${saved.id})`);
    } else {
      downloadJsonReport(
        filename ?? `informe-${payload.exerciseId}.json`,
        payload,
      );
      setStatus('Backend no disponible: JSON descargado');
    }
    setBusy(false);
  };

  return (
    <div className="save-report-block">
      <button
        type="button"
        className="btn btn--primary"
        onClick={handleClick}
        disabled={busy}
      >
        💾 Guardar informe
      </button>
      {status && <span className="save-report-status">{status}</span>}
    </div>
  );
}
