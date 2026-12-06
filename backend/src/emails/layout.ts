export const escapeHtml = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const fill = (text: string, vars: Record<string, unknown>, html = false) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (html ? escapeHtml(vars[k] ?? '') : String(vars[k] ?? '')));

export interface Brand {
  name: string;
  logoUrl: string;
  postalAddress: string;
  primary: string;
  tint: string;
}

const FOOTER: Record<string, { why: string; unsubscribe: string }> = {
  en: { why: 'You received this e-mail from', unsubscribe: 'Unsubscribe' },
  es: { why: 'Ha recibido este correo de', unsubscribe: 'Darse de baja' },
  fr: { why: 'Vous recevez cet e-mail de', unsubscribe: 'Se desabonner' },
};

/** Gabarit commun, lisible sur telephone et compatible avec les messageries (tableaux + styles en ligne). */
export function layout(o: {
  brand: Brand; locale: string; subject: string; body: string; vars: Record<string, unknown>;
  button?: string; url?: string; unsubscribeUrl?: string;
}) {
  const f = FOOTER[o.locale] ?? FOOTER.en;
  const paragraphs = fill(o.body, o.vars, true)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#282C34">${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
  const button = o.button && o.url
    ? `<p style="margin:22px 0 6px;text-align:center"><a href="${escapeHtml(o.url)}" style="display:inline-block;background:${o.brand.primary};color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 28px;border-radius:999px">${escapeHtml(fill(o.button, o.vars))}</a></p>`
    : '';
  const logo = o.brand.logoUrl
    ? `<img src="${escapeHtml(o.brand.logoUrl)}" alt="${escapeHtml(o.brand.name)}" height="56" style="height:56px;border:0">`
    : `<span style="font-size:22px;font-weight:800;color:${o.brand.primary}">${escapeHtml(o.brand.name)}</span>`;
  const unsub = o.unsubscribeUrl ? `<br><a href="${escapeHtml(o.unsubscribeUrl)}" style="color:#5A6270">${f.unsubscribe}</a>` : '';
  const html = `<!doctype html><html lang="${o.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(o.subject)}</title></head>
<body style="margin:0;padding:0;background:#F7F7F9;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F7F9"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #E8E9ED;border-radius:16px;overflow:hidden">
<tr><td align="center" style="padding:24px;border-bottom:4px solid ${o.brand.primary}">${logo}</td></tr>
<tr><td style="padding:28px 28px 24px">${paragraphs}${button}</td></tr>
<tr><td style="padding:18px 28px;background:${o.brand.tint};font-size:12px;line-height:1.6;color:#5A6270;text-align:center">${f.why} ${escapeHtml(o.brand.name)}.<br>${escapeHtml(o.brand.postalAddress)}${unsub}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [fill(o.body, o.vars), o.button && o.url ? `${fill(o.button, o.vars)} : ${o.url}` : '', o.unsubscribeUrl ? `${f.unsubscribe} : ${o.unsubscribeUrl}` : '']
    .filter(Boolean).join('\n\n');
  return { html, text };
}
