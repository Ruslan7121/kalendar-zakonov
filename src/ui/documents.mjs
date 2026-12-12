/* 19.11.2026: абзацы «Сути» документа органа: массив или строка с пустой строкой между абзацами */
export const orgSut = (x) =>
  (Array.isArray(x.sut) ? x.sut : typeof x.sut === 'string' ? x.sut.split(/\n\s*\n|\n/) : [])
    .map((q) => String(q).trim())
    .filter(Boolean);
export const orgWho = (x) => (typeof x.who === 'string' ? x.who : Array.isArray(x.who) ? x.who.join('\n') : '').trim();
export const orgDayKey = (d) => (d || '').slice(6, 10) + (d || '').slice(3, 5) + (d || '').slice(0, 2);
export const orgIsDoc = (x) => x.ty !== 'новость' && x.ty !== 'заседание';
export const orgHasTexts = (x) => orgSut(x).length > 0 && !!orgWho(x);
export const orgNoText = (x) => orgIsDoc(x) && !!x.nt && !orgHasTexts(x);

// Правило 15. До этой даты показываются и старые карточки без описания.
export const ORG_HIDE_FROM = '19.11.2026';
export const orgHideFrom = (d) => orgDayKey(d) >= orgDayKey(ORG_HIDE_FROM);
export const orgPub = (x) => !orgIsDoc(x) || orgHasTexts(x) || (!x.nt && !orgHideFrom(x.d));
export const onDocumentMap = (x) => orgIsDoc(x) && orgPub(x);
