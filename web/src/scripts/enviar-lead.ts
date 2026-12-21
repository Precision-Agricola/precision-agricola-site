// Envío de leads compartido por /biorreactores, /kit-biorreactor y /biofabrica.
// Portado de themes/precision-agricola/partials/site/enviar-lead.htm.
//
// Primero pasa por /api/lead.php, que reenvía al Google Form desde el servidor
// y sí puede leer si Google aceptó la respuesta. Con fetch no-cors directo la
// respuesta es opaca: el navegador mostraba "gracias" aunque Google la
// rechazara (issue #35).
//
// Si el PHP no responde, se envía directo como antes, así que en el peor caso
// el comportamiento es el de siempre. Solo un rechazo explícito de Google (422)
// lanza error para que el formulario lo muestre.
//
//   import { enviarLead, registrarLead } from '../scripts/enviar-lead';
//   await enviarLead(new URLSearchParams({ 'entry.123': 'valor' }));
//   registrarLead('kit');

const tipo = { 'Content-Type': 'application/x-www-form-urlencoded' };

// Campo del Form que ya lleva «¿Qué deseas hacer?» o el resumen del embudo.
// Es de respuesta corta y el Apps Script lo parte por «|».
const CAMPO_RESUMEN = 'entry.1073422398';

// Campaña que guardó Campana.astro al llegar desde un enlace con utm_* o
// con el gclid/fbclid de un anuncio. Vence a los 30 días.
export function campanaGuardada(): string {
  try {
    const guardada = JSON.parse(localStorage.getItem('pa_campana') || 'null');
    if (!guardada || typeof guardada.texto !== 'string') return '';
    if (Date.now() - Number(guardada.t) > 30 * 864e5) return '';
    return guardada.texto;
  } catch {
    return '';
  }
}

export async function enviarLead(params: URLSearchParams): Promise<void> {
  const campana = campanaGuardada();
  const resumen = params.get(CAMPO_RESUMEN);
  if (campana && resumen !== null) params.set(CAMPO_RESUMEN, `${resumen} | CAMPAÑA: ${campana}`);
  const body = params.toString();
  let r: Response | null = null;
  try {
    r = await fetch('/api/lead.php', {
      method: 'POST',
      headers: { Accept: 'application/json', ...tipo },
      body,
    });
  } catch {
    r = null;
  }

  if (r) {
    const datos = await r.json().catch(() => null);
    if (r.ok && datos?.ok) return;
    if (r.status === 422 && datos?.motivo === 'rechazado') throw new Error('rechazado');
  }

  // Respaldo: la URL va ofuscada en base64 a propósito (ver tools/apps-script-leads/RELEVO.md).
  await fetch(atob('aHR0cHM6Ly9kb2NzLmdvb2dsZS5jb20vZm9ybXMvZC9lLzFGQUlwUUxTZHVGVUxzSElVdmhQN1NBdGZPb1Y0MjJWTzVIUTVBNnZnQjVKMXQxV3k1ekZtcWV3L2Zvcm1SZXNwb25zZQ=='), {
    method: 'POST',
    mode: 'no-cors',
    headers: tipo,
    body,
  });
}

// Evento Lead de Meta, una sola vez por visitante (como en /bioreactores).
// pagina va como content_name para separar en Meta los leads de cada página.
// GA4 recibe generate_lead en cada envío: márcalo como evento clave en GA4
// (y, si hay Google Ads, impórtalo como conversión).
export function registrarLead(pagina?: string): void {
  const w = window as typeof window & {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
  };
  try {
    if (typeof w.gtag === 'function') w.gtag('event', 'generate_lead', { pagina: pagina ?? '' });
  } catch {
    // La medición nunca debe romper el envío.
  }
  try {
    if (typeof w.fbq === 'function' && !localStorage.getItem('pa_lead_fired')) {
      if (pagina) w.fbq('track', 'Lead', { content_name: pagina });
      else w.fbq('track', 'Lead');
      localStorage.setItem('pa_lead_fired', '1');
    }
  } catch {
    // localStorage bloqueado: no se registra, el lead ya se envió.
  }
}
