// Запасной путь идеи, когда POST /idea с телефона не доходит (в РФ часто закрыт workers.dev).
// Ссылка t.me/kalendar_zakonov_bot?start=iz<base64url>. Лимит Telegram: 64 символа, только A-Z a-z 0-9 _ -
// Префикс iz. Влезает около 20–22 русских букв. Более длинный текст этим путём не отправить.
const MAX_B64 = 60;

export function packIdeaStart(text) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  const bytes = new TextEncoder().encode(clean);
  if (bytes.length > (MAX_B64 / 4) * 3) return '';
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  const start = 'iz' + b64;
  return /^[\w-]{1,64}$/.test(start) ? start : '';
}

export function unpackIdeaStart(raw) {
  const s = String(raw || '');
  if (!s.startsWith('iz')) return '';
  const body = s.slice(2);
  if (!body || !/^[\w-]+$/.test(body) || body.length > MAX_B64) return '';
  const b64 = body.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  try {
    const bin = atob(pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = new TextDecoder()
      .decode(bytes)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .trim();
    if (!text || text.length > 1000) return '';
    return text;
  } catch {
    return '';
  }
}
