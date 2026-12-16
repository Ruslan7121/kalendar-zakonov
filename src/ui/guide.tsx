// Справка — отдельный экран, страница сайта под ним не листается.
// На главном окне справа «Закрыть». В разделах «Закрыть» нет: справа «Назад» к списку.
// Тексты — docs/GUIDE_TEXTS.md, дословно.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import { BOT_TG, STATS_URL, TG } from './telegram';
import { packIdeaStart } from '../../bot/idea_pack.mjs';
import { CARD_FADE, CARD_UP, RMO, nvMix, playCardOut, useBgLock } from './nv';

const ACCENT = '#0A64D6';

type Step = { title: string; text: string };
type PageId = 'l' | 'i' | 'c' | 'd' | 'about' | 'idea';

const SOURCES: [string, string][] = [
  ['Система обеспечения законодательной деятельности', 'https://sozd.duma.gov.ru'],
  ['Голосования Государственной Думы', 'http://vote.duma.gov.ru'],
  ['Государственная Дума', 'http://duma.gov.ru'],
  ['Совет Федерации', 'http://council.gov.ru'],
  ['Правительство России', 'http://government.ru'],
  ['Президент России', 'http://kremlin.ru'],
  ['Официальное опубликование правовых актов', 'http://publication.pravo.gov.ru'],
  ['Банк России', 'https://www.cbr.ru'],
  ['Минфин России', 'https://minfin.gov.ru'],
  ['Минтруд России', 'https://mintrud.gov.ru'],
  ['Минюст России', 'https://minjust.gov.ru'],
];

const ABOUT_LEAD = '«Календарь законов» — витрина, в которой государственные решения разложены по датам. Здесь:';
const ABOUT_ITEMS = [
  'законы, которые уже действуют и которые начнут действовать позже;',
  'результаты голосований Госдумы по законопроектам;',
  'указы, акты Правительства, приказы министерств и указания Банка России — чтобы сотрудник ведомства видел, какие изменения затрагивают его работу;',
  'официальные новости этих органов.',
];
const ABOUT_AFTER = 'Сведения берутся из открытых официальных источников и носят информационный характер.';

const LAWS: Step[] = [
  {
    title: 'О странице',
    text: 'На этой части витрины каждый закон стоит в тот день, с которого он начинает действовать. У него видны дата и название. Выше отметки «сегодня» стоят законы, срок которых ещё впереди, ниже — законы, которые уже действуют.',
  },
  {
    title: 'Цвета',
    text: 'Срок закона виден по цвету. Здесь:\n- синий — закон вступит в силу позже, рядом виден отсчёт дней;\n- зелёный — закон уже действует.',
  },
  {
    title: 'Карточка',
    text: 'В карточке закон можно прочитать и отметить день, когда он начнёт действовать. Здесь:\n- «Суть» — краткое содержание закона;\n- «Кого коснётся» — кого он затронет;\n- «Официальный текст» — полный документ;\n- «Поделиться» — ссылка на карточку;\n- «Добавить в календарь» — напоминание на день вступления закона в силу.',
  },
  {
    title: 'Фильтры',
    text: 'Ленту можно оставить только с нужными законами. Здесь:\n- «Для кого» — кого закон касается;\n- «Тема» — область: налоги, жильё, здоровье и другие;\n- «Что меняется» — вид перемены: запрет, выплата, новые права и другие.',
  },
];

const PLENARY: Step[] = [
  {
    title: 'О странице',
    text: 'На этой части витрины собраны голосования Госдумы по законопроектам за выбранный период.',
  },
  {
    title: 'Период',
    text: 'Сначала это определенный день: к нему относятся итоги и карточки. Сверху день можно сменить на неделю, месяц или год. Стрелки меняют дату.',
  },
  {
    title: 'Фракции',
    text: 'В таблице видно, сколько вопросов периода поддержала каждая фракция и внефракционные. «10 из 85» — из 85 вопросов поддержано 10.',
  },
  {
    title: 'Итоги',
    text: 'Четыре числа под датой сужают список. Здесь:\n- всего — все вопросы периода;\n- принято — принятые законопроекты;\n- отклонено — отклонённые;\n- не рассм. — пункты повестки, которые не голосовали.',
  },
  {
    title: 'Карточка',
    text: 'У законопроекта своя карточка. На ней чтение и кольцо с числом голосов «за». Зелёное кольцо — законопроект принят, красное — отклонён. Под названием перечислены фракции, которые голосовали «за».',
  },
  {
    title: 'Открытая карточка',
    text: 'В открытой карточке законопроект можно прочитать. Здесь:\n- «Суть» — краткое содержание;\n- «Кого коснётся» — кого он затронет;\n- «Поделиться» — ссылка на карточку.',
  },
  {
    title: 'Фильтры',
    text: 'Список можно оставить только с нужными голосованиями. Здесь:\n- «Для кого» — кого законопроект касается;\n- «Тема» — область: налоги, жильё, здоровье и другие;\n- «Что меняется» — вид перемены: запрет, выплата, новые права и другие.',
  },
];

const ORGANS: Step[] = [
  {
    title: 'О странице',
    text: 'На этой части витрины за определенный период собраны документы органов власти: указы, акты Правительства, приказы министерств и указания Банка России.',
  },
  {
    title: 'Период',
    text: 'Сверху стоят день, неделя, месяц и год. Стрелки меняют дату этого периода, ниже видно, сколько органов и сколько документов в него попало.',
  },
  {
    title: 'Карточка',
    text: 'У каждого органа своя карточка, возле неё — число документов, которые к нему относятся.',
  },
  {
    title: 'Документ',
    text: 'В карточке документ можно прочитать. Здесь:\n- «Суть» — что документ устанавливает;\n- «Кого коснётся» — кого он затронет;\n- «Полное название» — официальное имя документа;\n- «Официальный текст» — полный документ в источнике.',
  },
  {
    title: 'Фильтры',
    text: 'В фильтрах есть отбор по органам. На экране остаются карточки выбранных органов и документы, которые к ним относятся.',
  },
];

const NEWS: Step[] = [
  {
    title: 'О странице',
    text: 'На этой части витрины за выбранный день собраны официальные новости органов: Госдумы, Правительства, Совета Федерации, министерств и Банка России.',
  },
  {
    title: 'День',
    text: 'Стрелки меняют день. Ниже стоят новости этой даты.',
  },
  {
    title: 'Карточка',
    text: 'У новости своя карточка. На ней орган и заголовок, а ссылка ведёт на официальную публикацию.',
  },
  {
    title: 'Фильтры',
    text: 'В фильтрах есть отбор по органам. Если орган выбран, видны его новости за все загруженные дни, по дням. «Показать более ранние дни» подгружает прошлый месяц.',
  },
];

const PAGES: { id: Exclude<PageId, 'about'>; title: string; steps: Step[] }[] = [
  { id: 'l', title: 'Вступают в силу', steps: LAWS },
  { id: 'i', title: 'Пленарные заседания', steps: PLENARY },
  { id: 'c', title: 'Работа госорганов', steps: ORGANS },
  { id: 'd', title: 'Новости', steps: NEWS },
];

function PageIcon({ id }: { id: Exclude<PageId, 'about'> }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: ACCENT,
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (id === 'l')
    return (
      <svg {...common}>
        <path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 006 0zM17 7l-3 7a3 3 0 006 0zM8 21h8" />
      </svg>
    );
  if (id === 'i')
    return (
      <svg {...common}>
        <path d="M5 20V11M12 20V4M19 20v-6" />
      </svg>
    );
  if (id === 'c')
    return (
      <svg {...common}>
        <rect x="4" y="5" width="16" height="15" rx="3" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="4" y="5" width="16" height="14" rx="3" />
      <path d="M8 10h8M8 14h5" />
    </svg>
  );
}

function TextBlock({ text }: { text: string }) {
  const mark = 'Здесь:';
  const i = text.indexOf(mark);
  if (i < 0) return <p style={{ margin: 0 }}>{text}</p>;
  const lead = text.slice(0, i + mark.length).trim();
  const items = text
    .slice(i + mark.length)
    .split('\n')
    .map((s) => s.replace(/^-\s*/, '').trim())
    .filter(Boolean);
  return (
    <>
      <p style={{ margin: 0 }}>{lead}</p>
      <ul data-glist="1" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
    </>
  );
}

function About() {
  return (
    <>
      <p style={{ margin: 0 }}>{ABOUT_LEAD}</p>
      <ul data-glist="1" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
        {ABOUT_ITEMS.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      <p style={{ margin: '10px 0 0' }}>{ABOUT_AFTER}</p>
      <ul data-gsrc="1" style={{ margin: '8px 0 0', paddingLeft: 18 }}>
        {SOURCES.map(([name, href]) => (
          <li key={href}>
            <a href={href}>{name}</a>
          </li>
        ))}
      </ul>
    </>
  );
}

// Сколько ждём ответ POST /idea, прежде чем самим показать ошибку.
// Раньше 2,5 с — ложная «Не отправилось», пока ответ ещё шёл. Потом 20 с через AbortController:
// на iPhone Safari обрыв не отклоняет fetch, если соединение с workers.dev зависло (в РФ так часто),
// промис не завершается, и кнопка навсегда остаётся «Отправка…». Таймер меняет состояние сам, не дожидаясь промиса.
export const IDEA_TIMEOUT_MS = 15000;

// На 127.0.0.1 тест сокращает ожидание через window.__ideaTimeoutMs. На сайте всегда IDEA_TIMEOUT_MS.
function ideaWaitMs(): number {
  try {
    const host = location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      const n = Number((window as any).__ideaTimeoutMs);
      if (n >= 200 && n <= 30000) return n;
    }
  } catch {
    /* оставляем обычный срок */
  }
  return IDEA_TIMEOUT_MS;
}

// Ссылка открывает бота без запроса на workers.dev (в РФ он часто не отвечает).
// Короткая идея — /start, бот сохраняет сам. Длинная — черновик «Идея: …», его бот тоже сохраняет,
// в чате нужно нажать отправку. Обычная ссылка, не window.open: на iPhone окно пустеет.
export function ideaBotHref(text: string): string {
  const clean = String(text || '').trim();
  if (!clean) return BOT_TG;
  const start = packIdeaStart(clean);
  return start ? `${BOT_TG}?start=${start}` : `${BOT_TG}?text=${encodeURIComponent(`Идея: ${clean}`)}`;
}

function releasePageLock() {
  const html = document.documentElement;
  const body = document.body;
  const top = body.style.top || '';
  html.style.overflow = '';
  body.style.position = '';
  body.style.top = '';
  body.style.left = '';
  body.style.right = '';
  body.style.width = '';
  const y = /^-\d+$/.test(top) ? -parseInt(top, 10) : 0;
  if (y) window.scrollTo(0, y);
}

// openTelegramLink при position:fixed вешает WebView Telegram. Сначала снимаем фиксацию.
function openIdeaInBot(text: string): boolean {
  if (!TG || typeof TG.openTelegramLink !== 'function') return false;
  const clean = text.trim();
  if (!clean) return false;
  releasePageLock();
  try {
    TG.openTelegramLink(ideaBotHref(clean));
    return true;
  } catch {
    return false;
  }
}

export function Guide({ t, m, onClose }: { t: any; m?: boolean; tab?: string; onClose: () => void }) {
  const [page, setPage] = useState<PageId | null>(null);
  const [step, setStep] = useState(0);
  const [idea, setIdea] = useState('');
  const [ideaSt, setIdeaSt] = useState<'' | 'send' | 'ok' | 'err' | 'chat'>('');
  const ideaTry = useRef(0);
  const ideaBusy = useRef(false);
  const ideaTimer = useRef<any>(null);
  const ideaAbort = useRef<AbortController | null>(null);
  const ideaAlive = useRef(true);
  const onCloseR = useRef(onClose);
  onCloseR.current = onClose;
  const pageR = useRef(page);
  pageR.current = page;
  const chosen = PAGES.find((p) => p.id === page);
  const steps = chosen?.steps || [];
  const cur = steps[Math.min(step, Math.max(0, steps.length - 1))];
  const toMenu = () => {
    setPage(null);
    setStep(0);
  };

  useEffect(() => {
    ideaAlive.current = true;
    const y = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      overflow: html.style.overflow,
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
    };
    html.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${y}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    const block = (e: Event) => {
      const card = document.querySelector('[data-guide]');
      const node = e.target instanceof Node ? e.target : null;
      if (card && node && card.contains(node)) return;
      e.preventDefault();
    };
    document.addEventListener('wheel', block, { passive: false });
    document.addEventListener('touchmove', block, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (pageR.current) {
        setPage(null);
        setStep(0);
        return;
      }
      onCloseR.current();
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      ideaAlive.current = false;
      if (ideaTimer.current) clearTimeout(ideaTimer.current);
      ideaAbort.current?.abort();
      document.removeEventListener('wheel', block);
      document.removeEventListener('touchmove', block);
      document.removeEventListener('keydown', onKey, true);
      html.style.overflow = prev.overflow;
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      window.scrollTo(0, y);
    };
  }, []);

  const openPage = (id: PageId) => {
    setPage(id);
    setStep(0);
    if (id === 'idea' && ideaSt === 'ok') {
      setIdea('');
      setIdeaSt('');
    }
  };
  const sendIdea = () => {
    const text = idea.trim();
    if (!text || ideaBusy.current) return;
    // В Telegram идея уходит ссылкой боту: workers.dev с телефона часто не отвечает.
    if (openIdeaInBot(text)) {
      setIdea('');
      setIdeaSt(packIdeaStart(text) ? 'ok' : 'chat');
      return;
    }
    // С сайта не открываем t.me через window.open: на iPhone оно оставляет белый лист.
    // Ссылка «Отправить через бота» — обычный адрес, его нажимает сам человек.
    const tryId = ++ideaTry.current;
    if (ideaTimer.current) clearTimeout(ideaTimer.current);
    ideaAbort.current?.abort();
    ideaBusy.current = true;
    setIdeaSt('send');
    const ctrl = new AbortController();
    ideaAbort.current = ctrl;
    // Успех после ошибки всё ещё показываем: ответ мог дойти позже таймера.
    // Ошибка после успеха и ответ чужой попытки — нет.
    let phase: 'wait' | 'err' | 'ok' = 'wait';
    const finish = (st: 'ok' | 'err') => {
      if (!ideaAlive.current || ideaTry.current !== tryId || phase === 'ok') return;
      if (st === 'err' && phase === 'err') return;
      phase = st;
      if (ideaTimer.current) clearTimeout(ideaTimer.current);
      ideaTimer.current = null;
      ideaBusy.current = false;
      if (st === 'ok') {
        setIdea('');
        setIdeaSt('ok');
      } else setIdeaSt('err');
    };
    ideaTimer.current = setTimeout(() => {
      ctrl.abort();
      finish('err');
    }, ideaWaitMs());
    fetch(`${STATS_URL}/idea`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, initData: (TG && TG.initData) || '' }),
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        finish('ok');
      })
      .catch(() => finish('err'));
  };

  const view = !page ? 'home' : page === 'idea' ? (ideaSt === 'ok' ? 'thanks' : 'idea') : page;
  const accent = t?.text?.accent || ACCENT;
  const glow = `inset 0 0 9px 0 ${nvMix(accent, 45)}, inset 0 0 0 1.5px ${nvMix(accent, 60)}, 0 0 22px 2px ${nvMix(accent, 30)}, 0 24px 60px rgba(0,0,0,.3)`;
  const shell = (title: string, back: boolean, body: ReactNode) => (
    <div
      key={view}
      data-guide="1"
      data-ghome={page ? undefined : '1'}
      className="gd-anim"
      style={{
        width: 'min(440px, 100%)',
        maxHeight: 'min(640px, calc(100dvh - 24px))',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: 20,
        background: t?.bg?.base || '#fff',
        color: t?.text?.primary || '#1d1d1f',
        border: `1px solid ${t?.bg?.base === '#1C1C1E' ? '#409CFF' : '#0A66D6'}`,
        boxShadow: glow,
        fontFamily: t?.font?.family || 'inherit',
        fontSize: 15,
        lineHeight: 1.45,
      }}
    >
      <div style={{ padding: '12px 12px 8px', flex: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              lineHeight: 1.25,
              flex: '1 1 auto',
              minWidth: 0,
            }}
          >
            {title}
          </div>
          {back ? (
            <button type="button" data-act="menu" onClick={toMenu} style={ghost(t)}>
              Назад
            </button>
          ) : (
            <button type="button" data-act="close" aria-label="Закрыть" onClick={onClose} style={ghost(t)}>
              Закрыть
            </button>
          )}
        </div>
      </div>
      {body}
    </div>
  );

  const home = shell(
    'Справка',
    false,
    <>
      <div data-gbody="1" style={scrollBox}>
        <p style={{ margin: '0 0 10px', color: t?.text?.secondary || '#6e6e73' }}>Выберите страницу</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button type="button" data-gpage="about" data-act="about" onClick={() => openPage('about')} style={row(t)}>
            <span style={iconBox}>
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke={ACCENT}
                strokeWidth="1.9"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v6M12 8h.01" />
              </svg>
            </span>
            <span style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}>О приложении</span>
            <span aria-hidden="true" style={{ color: t?.text?.tertiary || '#8e8e93' }}>
              ›
            </span>
          </button>
          {PAGES.map((p) => (
            <button key={p.id} type="button" data-gpage={p.id} onClick={() => openPage(p.id)} style={row(t)}>
              <span style={iconBox}>
                <PageIcon id={p.id} />
              </span>
              <span style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}>{p.title}</span>
              <span aria-hidden="true" style={{ color: t?.text?.tertiary || '#8e8e93' }}>
                ›
              </span>
            </button>
          ))}
        </div>
      </div>
      <div style={{ padding: '8px 14px 14px', flex: 'none', borderTop: `1px solid ${t?.border?.subtle || '#e4e4e7'}` }}>
        <button type="button" data-idea="1" onClick={() => openPage('idea')} style={ideaBtn()}>
          Предложить идею
        </button>
      </div>
    </>,
  );

  const ideaForm = (
    <div data-gbody="1" data-ideaform="1" style={scrollBox}>
      {ideaSt === 'ok' ? (
        <p data-ideaok="1" style={{ margin: 0 }}>
          Отправлено. Спасибо.
        </p>
      ) : (
        <>
          <p style={{ margin: '0 0 10px', color: t?.text?.secondary || '#6e6e73' }}>
            Напишите, что добавить или поправить.
          </p>
          <textarea
            data-ideatext="1"
            value={idea}
            maxLength={1000}
            rows={6}
            onChange={(e) => setIdea(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              minHeight: 120,
              resize: 'vertical',
              border: `1px solid ${t?.border?.subtle || '#d2d2d7'}`,
              borderRadius: 12,
              padding: 12,
              font: 'inherit',
              fontSize: 16,
              lineHeight: 1.4,
              color: t?.text?.primary || '#1d1d1f',
              background: t?.bg?.subtle || '#f5f5f7',
            }}
          />
          <a
            data-ideabot="1"
            href={idea.trim() ? ideaBotHref(idea) : undefined}
            target="_blank"
            rel="noopener"
            onClick={(e) => {
              const text = idea.trim();
              if (!text) {
                e.preventDefault();
                return;
              }
              if (!openIdeaInBot(text)) return;
              e.preventDefault();
              setIdea('');
              setIdeaSt(packIdeaStart(text) ? 'ok' : 'chat');
            }}
            style={{
              ...ideaBtn(),
              marginTop: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              boxSizing: 'border-box',
              opacity: idea.trim() ? 1 : 0.5,
              pointerEvents: idea.trim() ? 'auto' : 'none',
            }}
          >
            Отправить через бота
          </a>
          {!!idea.trim() && !packIdeaStart(idea.trim()) && ideaSt !== 'chat' && (
            <p data-ideahint="1" style={{ margin: '8px 0 0', color: t?.text?.secondary || '#6e6e73', fontSize: 13 }}>
              В чате бота нажмите «Отправить».
            </p>
          )}
          {ideaSt === 'chat' && (
            <p data-ideachat="1" style={{ margin: '8px 0 0' }}>
              Текст открыт в боте. Нажмите там «Отправить».
            </p>
          )}
          <button
            type="button"
            data-ideasend="1"
            disabled={!idea.trim() || ideaSt === 'send'}
            onClick={sendIdea}
            style={{
              ...ideaBtn(),
              marginTop: 10,
              background: 'transparent',
              color: t?.text?.accent || ACCENT,
              border: `1px solid ${t?.border?.subtle || '#d2d2d7'}`,
              opacity: !idea.trim() || ideaSt === 'send' ? 0.5 : 1,
            }}
          >
            {ideaSt === 'send' ? 'Отправка…' : ideaSt === 'err' ? 'Повторить' : 'Отправить на сервер'}
          </button>
          {ideaSt === 'err' && (
            <p data-ideaerr="1" style={{ margin: '10px 0 0' }}>
              Не отправилось. Нажмите «Повторить» или «Отправить через бота».
            </p>
          )}
        </>
      )}
    </div>
  );

  const inner = !page
    ? home
    : page === 'about'
      ? shell(
          'О приложении',
          true,
          <div data-gbody="1" style={scrollBox}>
            <About />
          </div>,
        )
      : page === 'idea'
        ? shell('Предложить идею', true, ideaForm)
        : shell(
            chosen?.title || '',
            true,
            <>
              <div
                data-gsteps="1"
                style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '0 12px 8px', flex: 'none' }}
              >
                {steps.map((s, i) => (
                  <button
                    key={s.title}
                    type="button"
                    data-gstep={s.title}
                    aria-pressed={i === step}
                    onClick={() => setStep(i)}
                    style={chip(i === step, t)}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
              <div data-gbody="1" style={scrollBox}>
                {cur && <TextBlock text={cur.text} />}
              </div>
              <div style={{ display: 'flex', gap: 8, padding: '0 12px 12px', flex: 'none' }}>
                <button
                  type="button"
                  data-act="back"
                  onClick={() => (step === 0 ? toMenu() : setStep((n) => Math.max(0, n - 1)))}
                  style={navBtn(t, false)}
                >
                  Назад
                </button>
                <button
                  type="button"
                  data-act="next"
                  disabled={step >= steps.length - 1}
                  onClick={() => setStep((n) => Math.min(steps.length - 1, n + 1))}
                  style={navBtn(t, step >= steps.length - 1, true)}
                >
                  Дальше
                </button>
              </div>
            </>,
          );

  const node = (
    <div
      data-gscrim="1"
      data-tgback="1"
      className="gd-fade"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        boxSizing: 'border-box',
        background: 'rgba(8,12,18,.55)',
        overscrollBehavior: 'none',
        touchAction: 'none',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {inner}
    </div>
  );
  return createPortal(node, document.body);
}

const scrollBox: CSSProperties = {
  overflowY: 'auto',
  overflowX: 'hidden',
  padding: '4px 14px 14px',
  minHeight: 0,
  flex: '1 1 auto',
  WebkitOverflowScrolling: 'touch',
  touchAction: 'pan-y',
  overscrollBehavior: 'contain',
};

const iconBox: CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 12,
  display: 'grid',
  placeItems: 'center',
  background: 'rgba(10,100,214,.1)',
  flex: 'none',
};

function ideaBtn(): CSSProperties {
  return {
    width: '100%',
    minHeight: 52,
    border: 'none',
    borderRadius: 14,
    background: ACCENT,
    color: '#fff',
    font: 'inherit',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
  };
}
function row(t: any): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    minHeight: 56,
    padding: '8px 12px',
    borderRadius: 14,
    border: `1px solid ${t?.border?.subtle || '#e4e4e7'}`,
    background: t?.bg?.subtle || '#f5f5f7',
    color: t?.text?.primary || '#1d1d1f',
    font: 'inherit',
    fontSize: 16,
    cursor: 'pointer',
  };
}
function ghost(t: any): CSSProperties {
  return {
    border: 'none',
    background: 'transparent',
    color: t?.text?.accent || ACCENT,
    font: 'inherit',
    fontSize: 15,
    fontWeight: 600,
    padding: '8px 4px',
    cursor: 'pointer',
    flex: 'none',
  };
}

const BILL_RULES = [
  'Во вторник, среду и четверг проходят пленарные заседания и голосования.',
  'В понедельник и пятницу работают комитеты.',
  'Одну неделю в месяц депутаты работают с избирателями в регионах. В эту неделю пленарных голосований нет.',
];

/* Краткая справка в рамке итогов, отдельно от статуса голосований. */
export function BillQ({ t, m }: { t: any; m?: boolean }) {
  const [on, setOn] = useState(false);
  const dark = t?.bg?.base === '#1C1C1E';
  const accent = t?.text?.accent || (dark ? '#409CFF' : '#0A66D6');
  const trigger = useRef<HTMLButtonElement | null>(null);
  const fr = useRef<HTMLDivElement | null>(null);
  const bd = useRef<HTMLDivElement | null>(null);
  const busy = useRef(false);
  const shut = () => {
    if (busy.current) return;
    busy.current = true;
    playCardOut(fr.current, bd.current, !!m, () => {
      busy.current = false;
      setOn(false);
      trigger.current?.focus({ preventScroll: true });
    });
  };
  useBgLock(on, true);
  useEffect(() => {
    if (!on) return;
    fr.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      shut();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [on]);
  const glow = `inset 0 0 9px 0 ${nvMix(accent, 45)}, inset 0 0 0 1.5px ${nvMix(accent, 60)}, 0 0 22px 2px ${nvMix(accent, 30)}, 0 24px 60px rgba(0,0,0,.3)`;
  return (
    <>
      <button
        type="button"
        data-billq="1"
        ref={trigger}
        aria-haspopup="dialog"
        aria-label="О разделе"
        title="О разделе"
        onClick={(e) => {
          e.stopPropagation();
          setOn(true);
        }}
        style={{
          width: 44,
          height: 44,
          display: 'grid',
          placeItems: 'center',
          flex: 'none',
          border: 0,
          borderRadius: '50%',
          background: 'transparent',
          color: accent,
          font: 'inherit',
          fontSize: 16,
          fontWeight: 700,
          lineHeight: 1,
          cursor: 'pointer',
          padding: 0,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 23,
            height: 23,
            border: `1px solid ${nvMix(accent, 65)}`,
            borderRadius: '50%',
          }}
        >
          ?
        </span>
      </button>
      {on &&
        createPortal(
          <>
            <div
              ref={bd}
              data-billabout="1"
              onClick={shut}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 320,
                background: m ? 'rgba(8,12,18,.5)' : 'rgba(8,12,18,.35)',
                animation: m && !RMO() ? CARD_FADE : undefined,
              }}
            />
            <div
              ref={fr}
              className={m ? 'gd-sheet' : 'gd-anim'}
              role="dialog"
              tabIndex={-1}
              aria-modal="true"
              aria-labelledby="bill-about-title"
              style={{
                animation: m && !RMO() ? CARD_UP : undefined,
                ...(m
                  ? {
                      position: 'fixed' as const,
                      left: 10,
                      right: 10,
                      bottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
                      maxHeight: 'calc(100dvh - 20px - env(safe-area-inset-bottom, 0px))',
                      borderRadius: 22,
                    }
                  : {
                      position: 'fixed' as const,
                      top: 0,
                      bottom: 0,
                      left: 0,
                      right: 0,
                      margin: 'auto',
                      height: 'fit-content',
                      width: 'min(440px, calc(100vw - 48px))',
                      maxHeight: 'calc(100dvh - 80px)',
                      borderRadius: 20,
                    }),
                zIndex: 321,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                background: t?.bg?.base || '#fff',
                color: t?.text?.primary || '#1d1d1f',
                border: 'none',
                boxShadow: glow,
                fontFamily: t?.font?.family || 'inherit',
                fontSize: 15,
                lineHeight: 1.45,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, padding: '14px 16px 6px' }}>
                <div id="bill-about-title" style={{ flex: 1, fontSize: 17, fontWeight: 700, lineHeight: 1.25 }}>
                  О разделе
                </div>
                <button type="button" onClick={shut} style={ghost(t)}>
                  Закрыть
                </button>
              </div>
              <div style={{ overflowY: 'auto', flex: '1 1 auto', minHeight: 0, padding: '4px 16px 20px' }}>
                <p style={{ margin: '0 0 12px' }}>
                  Здесь показано, какие законопроекты Госдума рассмотрела в выбранный день и как по ним голосовали
                  депутаты.
                </p>
                <h3 style={{ fontSize: 15, margin: '0 0 4px' }}>Что такое Госдума?</h3>
                <p style={{ margin: '0 0 12px' }}>
                  Госдума — палата парламента России. В ней 450 депутатов. Они работают на заседаниях в Москве и
                  встречаются с избирателями в регионах.
                </p>
                <h3 style={{ fontSize: 15, margin: '0 0 4px' }}>Что такое законопроект?</h3>
                <p style={{ margin: '0 0 12px' }}>
                  Это проект федерального закона, внесённый в Госдуму. Даже если депутаты проголосовали за проект, это
                  ещё не значит, что закон вступил в силу. Между заседаниями комитеты готовят законопроекты: обсуждают
                  текст и решают, выносить ли его на голосование.
                </p>
                <h3 style={{ fontSize: 15, margin: '0 0 4px' }}>Когда проходят заседания?</h3>
                <p style={{ margin: '0 0 6px' }}>По обычному графику (статья 40 Регламента Госдумы):</p>
                <ul style={{ margin: 0, padding: '0 0 0 18px' }}>
                  {BILL_RULES.map((p) => (
                    <li key={p.slice(0, 24)} style={{ margin: '0 0 8px' }}>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
function chip(on: boolean, t: any): CSSProperties {
  return {
    border: `1px solid ${on ? ACCENT : t?.border?.subtle || '#d2d2d7'}`,
    background: on ? ACCENT : t?.bg?.base || '#fff',
    color: on ? '#fff' : t?.text?.primary || '#1d1d1f',
    borderRadius: 999,
    padding: '6px 10px',
    font: 'inherit',
    fontSize: 13,
    lineHeight: 1.2,
    cursor: 'pointer',
  };
}
function navBtn(t: any, off: boolean, accent?: boolean): CSSProperties {
  return {
    border: 'none',
    background: accent && !off ? ACCENT : t?.bg?.subtle || '#f5f5f7',
    color: accent && !off ? '#fff' : t?.text?.primary || '#1d1d1f',
    borderRadius: 10,
    padding: '8px 14px',
    font: 'inherit',
    fontSize: 15,
    fontWeight: 600,
    cursor: off ? 'default' : 'pointer',
    opacity: off ? 0.4 : 1,
  };
}

export function GuideBtn({ t, m, onClick }: { t: any; m: boolean; onClick: () => void }) {
  const dark = t?.bg?.base === '#1C1C1E';
  const accent = dark ? '#409CFF' : '#0A66D6';
  const s = m ? 36 : 44;
  return (
    <button
      onClick={onClick}
      data-guidebtn="1"
      aria-label="Как пользоваться сайтом"
      title="Как пользоваться сайтом"
      style={{
        width: s,
        height: s,
        boxSizing: 'border-box',
        flexShrink: 0,
        border: `2px solid ${accent}`,
        background: dark ? '#1C1C1E' : '#FFFFFF',
        borderRadius: '50%',
        cursor: 'pointer',
        fontSize: m ? 18 : 22,
        fontWeight: 700,
        lineHeight: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: dark ? '#fff' : accent,
        boxShadow: `0 0 8px ${dark ? 'rgba(64,156,255,.85)' : 'rgba(10,102,214,.75)'}`,
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      ?
    </button>
  );
}
