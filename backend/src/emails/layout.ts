export const escapeHtml = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const fill = (text: string, vars: Record<string, unknown>, html = false) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => (html ? escapeHtml(vars[k] ?? '') : String(vars[k] ?? '')));

export interface Brand {
  name: string;
  /** logo affiché sur le bandeau couleur (version claire, PNG joignable publiquement) */
  logoUrl: string;
  postalAddress: string;
  primary: string;
  tint: string;
  /** or du logo (filets, puces) */
  gold?: string;
  /** liens du pied de page (boutique, compte, aide) */
  links?: { shop: string; account: string; help: string };
}

const T: Record<string, { why: string; unsubscribe: string; shop: string; account: string; help: string; fallback: string; signoff: string; team: string; trust: [string, string, string] }> = {
  en: {
    why: 'You received this e-mail from', unsubscribe: 'Unsubscribe', shop: 'Shop', account: 'My account', help: 'Help',
    fallback: 'Button not working? Copy this link into your browser:', signoff: 'See you soon,', team: 'The {{store}} team',
    trust: ['Shipped from the USA', 'Secure payment', 'Easy returns'],
  },
  es: {
    why: 'Ha recibido este correo de', unsubscribe: 'Darse de baja', shop: 'Tienda', account: 'Mi cuenta', help: 'Ayuda',
    fallback: '¿El botón no funciona? Copie este enlace en su navegador:', signoff: 'Hasta pronto,', team: 'El equipo de {{store}}',
    trust: ['Enviado desde EE. UU.', 'Pago seguro', 'Devoluciones fáciles'],
  },
  fr: {
    why: 'Vous recevez cet e-mail de', unsubscribe: 'Se désabonner', shop: 'Boutique', account: 'Mon compte', help: 'Aide',
    fallback: 'Le bouton ne fonctionne pas ? Copiez ce lien dans votre navigateur :', signoff: 'À très vite,', team: 'L’équipe {{store}}',
    trust: ['Expédié depuis les USA', 'Paiement sécurisé', 'Retours faciles'],
  },
};

const FONT = "'Plus Jakarta Sans',Inter,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const TEXT = '#282C34';
const MUTED = '#5A6270';
const inline = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '<strong style="color:' + TEXT + '">$1</strong>');
const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1');

/**
 * Mise en forme simple des modèles (modifiables par l'admin, sans HTML) :
 *   # Titre                → grand titre
 *   **gras**               → gras
 *   - élément              → liste à puces dorées (toutes les lignes du bloc)
 *   > texte                → encadré coloré (info importante)
 *   [[{{code}}]]           → code mis en avant (vérification, carte cadeau)
 *   Libellé :: {{valeur}}  → tableau récapitulatif (une ligne par info, ignorée si la valeur est vide)
 *   ---                    → séparateur
 * Les blocs sont séparés par une ligne vide ; un bloc devenu vide (variable absente) disparaît.
 */
function blocks(body: string, vars: Record<string, unknown>, b: Brand) {
  const gold = b.gold || '#C9A45C';
  return fill(body, vars, true).split(/\n{2,}/).map((raw) => {
    const block = raw.trim();
    if (!block) return '';
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (block === '---') return `<div style="height:1px;background:#ECE6E8;margin:22px 0"></div>`;
    if (block.startsWith('# ')) return `<h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;font-weight:800;color:${b.primary};letter-spacing:-.01em">${inline(block.slice(2))}</h1>`;
    const code = block.match(/^\[\[(.*)\]\]$/s);
    if (code) {
      if (!code[1].trim()) return '';
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td align="center" style="background:${b.tint};border:2px dashed ${gold};border-radius:14px;padding:16px 10px;font-family:'SF Mono',Menlo,Consolas,monospace;font-size:30px;font-weight:800;letter-spacing:8px;color:${b.primary}">${code[1].trim()}</td></tr></table>`;
    }
    if (lines.every((l) => l.startsWith('- '))) {
      const items = lines.map((l) => `<tr><td width="22" valign="top" style="padding:3px 0;color:${gold};font-size:18px;line-height:1.4">&#9679;</td><td style="padding:3px 0;font-size:15px;line-height:1.55;color:${TEXT}">${inline(l.slice(2))}</td></tr>`).join('');
      return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${items}</table>`;
    }
    if (lines.every((l) => l.includes('::'))) {
      const rows = lines.map((l) => l.split('::').map((x) => x.trim())).filter(([, v]) => v);
      if (!rows.length) return '';
      const trs = rows.map(([k, v], i) => `<tr><td style="padding:10px 14px;font-size:14px;color:${MUTED};${i ? 'border-top:1px solid #EFE7E9;' : ''}">${inline(k)}</td><td align="right" style="padding:10px 14px;font-size:14px;font-weight:700;color:${TEXT};${i ? 'border-top:1px solid #EFE7E9;' : ''}">${inline(v)}</td></tr>`).join('');
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;border:1px solid #EFE7E9;border-radius:12px;border-collapse:separate">${trs}</table>`;
    }
    if (block.startsWith('> ')) {
      const text = lines.map((l) => l.replace(/^>\s?/, '')).join('<br>');
      return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px"><tr><td style="background:${b.tint};border-left:4px solid ${gold};border-radius:10px;padding:14px 16px;font-size:14px;line-height:1.6;color:${TEXT}">${inline(text)}</td></tr></table>`;
    }
    return `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:${TEXT}">${inline(lines.join('<br>'))}</p>`;
  }).join('');
}

/** Version texte (messageries sans HTML) : même contenu, sans la mise en forme. */
function textVersion(body: string, vars: Record<string, unknown>) {
  return fill(body, vars).split(/\n{2,}/).map((raw) => {
    const block = raw.trim();
    if (block === '---') return '— — —';
    const code = block.match(/^\[\[(.*)\]\]$/s);
    if (code) return code[1].trim();
    return block.split('\n').map((l) => {
      const line = l.trim().replace(/^# /, '').replace(/^> ?/, '');
      if (line.includes('::')) { const [k, v] = line.split('::').map((x) => x.trim()); return v ? `${k} : ${v}` : ''; }
      return plain(line);
    }).filter(Boolean).join('\n');
  }).filter(Boolean).join('\n\n');
}

/** Gabarit commun : bandeau couleur avec logo, contenu riche, signature, réassurance et pied de page. Tableaux + styles en ligne (Gmail, Outlook, Apple Mail). */
export function layout(o: {
  brand: Brand; locale: string; subject: string; body: string; vars: Record<string, unknown>;
  button?: string; url?: string; unsubscribeUrl?: string; audience?: string;
}) {
  const f = T[o.locale] ?? T.en;
  const b = o.brand;
  const gold = b.gold || '#C9A45C';
  const customer = o.audience !== 'staff';
  const content = blocks(o.body, o.vars, b);
  const preheader = escapeHtml(textVersion(o.body, o.vars).replace(/\s+/g, ' ').slice(0, 140));
  const btn = o.button ? fill(o.button, o.vars) : '';
  const button = btn && o.url
    ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:26px auto 8px"><tr><td align="center" bgcolor="${b.primary}" style="border-radius:999px;background:${b.primary};box-shadow:0 6px 16px -6px ${b.primary}">
<a href="${escapeHtml(o.url)}" style="display:inline-block;padding:15px 34px;font-family:${FONT};font-size:16px;font-weight:800;color:#ffffff;text-decoration:none;border-radius:999px">${escapeHtml(btn)} &rarr;</a></td></tr></table>
<p style="margin:10px 0 0;font-size:12px;line-height:1.5;color:#8A909C;text-align:center">${f.fallback}<br><a href="${escapeHtml(o.url)}" style="color:${b.primary};word-break:break-all">${escapeHtml(o.url.length > 90 ? `${o.url.slice(0, 87)}…` : o.url)}</a></p>`
    : '';
  const signoff = customer
    ? `<p style="margin:26px 0 0;font-size:15px;line-height:1.6;color:${TEXT}">${f.signoff}<br><strong style="color:${b.primary}">${escapeHtml(fill(f.team, { store: b.name }))}</strong></p>`
    : '';
  const logo = b.logoUrl
    ? `<img src="${escapeHtml(b.logoUrl)}" alt="${escapeHtml(b.name)}" width="210" style="display:block;width:210px;max-width:70%;height:auto;border:0;outline:none;text-decoration:none;margin:0 auto">`
    : `<span style="font-size:26px;font-weight:800;color:#ffffff;letter-spacing:-.01em">${escapeHtml(b.name)}</span>`;
  const trust = customer
    ? `<tr><td style="padding:0 20px 4px;background:#ffffff"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #F0EAEC"><tr>${f.trust.map((t, i) => `<td align="center" width="33%" style="padding:14px 4px;font-size:11px;line-height:1.4;font-weight:700;color:${MUTED}"><span style="color:${gold};font-size:14px">${['&#9992;', '&#128274;', '&#8634;'][i]}</span><br>${t}</td>`).join('')}</tr></table></td></tr>`
    : '';
  const links = b.links && customer
    ? `<p style="margin:0 0 10px"><a href="${escapeHtml(b.links.shop)}" style="color:${b.primary};font-weight:700;text-decoration:none">${f.shop}</a> &nbsp;·&nbsp; <a href="${escapeHtml(b.links.account)}" style="color:${b.primary};font-weight:700;text-decoration:none">${f.account}</a> &nbsp;·&nbsp; <a href="${escapeHtml(b.links.help)}" style="color:${b.primary};font-weight:700;text-decoration:none">${f.help}</a></p>`
    : '';
  const unsub = o.unsubscribeUrl ? `<br><a href="${escapeHtml(o.unsubscribeUrl)}" style="color:${MUTED};text-decoration:underline">${f.unsubscribe}</a>` : '';

  const html = `<!doctype html><html lang="${o.locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${escapeHtml(o.subject)}</title></head>
<body style="margin:0;padding:0;background:#F4EFF0;font-family:${FONT};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${preheader}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4EFF0"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px -18px rgba(83,27,36,.45)">
<tr><td align="center" bgcolor="${b.primary}" style="background:${b.primary};padding:26px 24px 24px">${logo}</td></tr>
<tr><td style="height:4px;line-height:4px;font-size:0;background:${gold}">&nbsp;</td></tr>
<tr><td style="padding:32px 28px 26px;font-family:${FONT}">${content}${button}${signoff}</td></tr>
${trust}
<tr><td style="padding:18px 24px 22px;background:${b.tint};font-size:12px;line-height:1.7;color:${MUTED};text-align:center;font-family:${FONT}">${links}${f.why} ${escapeHtml(b.name)}.<br>${escapeHtml(b.postalAddress)}${unsub}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    textVersion(o.body, o.vars),
    btn && o.url ? `${btn} : ${o.url}` : '',
    customer ? `${f.signoff}\n${fill(f.team, { store: b.name })}` : '',
    o.unsubscribeUrl ? `${f.unsubscribe} : ${o.unsubscribeUrl}` : '',
  ].filter(Boolean).join('\n\n');
  return { html, text };
}
