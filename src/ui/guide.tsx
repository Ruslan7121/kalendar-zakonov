// Справка по живой странице. Кнопка «?» в шапке открывает шаги текущей вкладки.
// Тексты — docs/GUIDE_TEXTS.md, дословно. Кадры web/static/help больше не используются.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

const ACCENT = '#0A64D6';

type Kind = 'page' | 'card' | 'sheet' | 'split';
type Undo = () => Promise<void> | void;
type Step = {
  title: string;
  text: string;
  kind: Kind;
  run: (undo: Undo[], alive: () => boolean) => Promise<HTMLElement[]>;
};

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
    kind: 'page',
    text: 'На этой части витрины каждый закон стоит в тот день, с которого он начинает действовать. У него видны дата и название. Выше отметки «сегодня» стоят законы, срок которых ещё впереди, ниже — законы, которые уже действуют.',
    run: async () => {
      await wait('[data-ltl]');
      const today = q('[data-ltoday]');
      if (today) {
        const r = today.getBoundingClientRect();
        window.scrollBy(0, r.top - 72);
      }
      await pause(30);
      return els('[data-ltl]', '[data-ltoday]');
    },
  },
  {
    title: 'Цвета',
    kind: 'page',
    text: 'Срок закона виден по цвету. Здесь:\n- синий — закон вступит в силу позже, рядом виден отсчёт дней;\n- зелёный — закон уже действует.',
    run: async (undo, alive) => colorRows(undo, alive),
  },
  {
    title: 'Карточка',
    kind: 'card',
    text: 'В карточке закон можно прочитать и отметить день, когда он начнёт действовать. Здесь:\n- «Суть» — краткое содержание закона;\n- «Кого коснётся» — кого он затронет;\n- «Официальный текст» — полный документ;\n- «Поделиться» — ссылка на карточку;\n- «Добавить в календарь» — напоминание на день вступления закона в силу.',
    run: async () => {
      const win = await openLaw();
      return win ? [win] : [];
    },
  },
  {
    title: 'Фильтры',
    kind: 'sheet',
    text: 'Ленту можно оставить только с нужными законами. Здесь:\n- «Для кого» — кого закон касается;\n- «Тема» — область: налоги, жильё, здоровье и другие;\n- «Что меняется» — вид перемены: запрет, выплата, новые права и другие.',
    run: async () => {
      q('[data-zbar-open]')?.click();
      await wait('[data-zgroup="t"]');
      q('[data-zall="t"]')?.click();
      q('[data-zall="c"]')?.click();
      await pause(40);
      const g = q('[data-zgroups]');
      const sheet = (g?.closest('.gd-sheet, .gd-pop') as HTMLElement | null) || g;
      return sheet ? [sheet] : [];
    },
  },
];

const PLENARY: Step[] = [
  {
    title: 'О странице',
    kind: 'page',
    text: 'На этой части витрины собраны голосования Госдумы по законопроектам за выбранный период.',
    run: async () => {
      await wait('[data-itogi]');
      const tile = q('[data-itile]');
      return [tile?.parentElement || q('[data-itogi]')].filter(Boolean) as HTMLElement[];
    },
  },
  {
    title: 'Период',
    kind: 'page',
    text: 'Сначала это определенный день: к нему относятся итоги и карточки. Сверху день можно сменить на неделю, месяц или год. Стрелки меняют дату.',
    run: async () => {
      await wait('[data-itogi] [data-periodhead], [data-periodhead]');
      return els('[data-itogi] [data-periodhead]', '[data-periodhead]');
    },
  },
  {
    title: 'Фракции',
    kind: 'page',
    text: 'В таблице видно, сколько вопросов периода поддержала каждая фракция и внефракционные. «10 из 85» — из 85 вопросов поддержано 10.',
    run: async () => {
      await wait('[data-ifr]');
      return els('[data-ifr]');
    },
  },
  {
    title: 'Итоги',
    kind: 'page',
    text: 'Четыре числа под датой сужают список. Здесь:\n- всего — все вопросы периода;\n- принято — принятые законопроекты;\n- отклонено — отклонённые;\n- не рассм. — пункты повестки, которые не голосовали.',
    run: async (undo, alive) => {
      await wait('[data-itot]');
      if (!q('[data-irf="nr"]')) {
        let n = 0;
        while (alive() && !q('[data-irf="nr"]') && n < 8) {
          const prev = q('[data-imprev]') as HTMLButtonElement | null;
          if (!prev || prev.disabled) break;
          prev.click();
          n += 1;
          await pause(50);
        }
        if (n)
          undo.push(async () => {
            for (let i = 0; i < n; i++) {
              q('[data-imnext]')?.click();
              await pause(30);
            }
          });
      }
      return els('[data-itot]');
    },
  },
  {
    title: 'Карточка',
    kind: 'page',
    text: 'У законопроекта своя карточка. На ней чтение и кольцо с числом голосов «за». Зелёное кольцо — законопроект принят, красное — отклонён. Под названием перечислены фракции, которые голосовали «за».',
    run: async () => {
      await wait('[data-itile]');
      return els('[data-itile]:not([data-inr])', '[data-itile]');
    },
  },
  {
    title: 'Открытая карточка',
    kind: 'card',
    text: 'В открытой карточке законопроект можно прочитать. Здесь:\n- «Суть» — краткое содержание;\n- «Кого коснётся» — кого он затронет;\n- «Поделиться» — ссылка на карточку.',
    run: async () => {
      const win = await openPlenary();
      return win ? [win] : [];
    },
  },
  {
    title: 'Фильтры',
    kind: 'sheet',
    text: 'Список можно оставить только с нужными голосованиями. Здесь:\n- «Для кого» — кого законопроект касается;\n- «Тема» — область: налоги, жильё, здоровье и другие;\n- «Что меняется» — вид перемены: запрет, выплата, новые права и другие.',
    run: async () => {
      const b = q('[data-ifopen]');
      if (b) {
        b.click();
        await wait('[data-igroup="1"]');
        qa('.gd-sheet button').forEach((btn) => {
          if (/^все /.test(btn.textContent || '')) btn.click();
        });
        await pause(40);
        return els('[aria-label="Фильтры итогов"]');
      }
      return els('[data-icols]');
    },
  },
];

const ORGANS: Step[] = [
  {
    title: 'О странице',
    kind: 'page',
    text: 'На этой части витрины за определенный период собраны документы органов власти: указы, акты Правительства, приказы министерств и указания Банка России.',
    run: async () => {
      await wait('[data-orgmap="map"]');
      return els('[data-omgrid]', '[data-orgmap="map"]');
    },
  },
  {
    title: 'Период',
    kind: 'page',
    text: 'Сверху стоят день, неделя, месяц и год. Стрелки меняют дату этого периода, ниже видно, сколько органов и сколько документов в него попало.',
    run: async () => {
      await wait('[data-orgmaphead]');
      const head = q('[data-orgmaphead]');
      const count = head?.nextElementSibling as HTMLElement | null;
      return [head, count].filter(Boolean) as HTMLElement[];
    },
  },
  {
    title: 'Карточка',
    kind: 'page',
    text: 'У каждого органа своя карточка, возле неё — число документов, которые к нему относятся.',
    run: async () => {
      await wait('[data-omtile]');
      return els('[data-omtile]');
    },
  },
  {
    title: 'Документ',
    kind: 'card',
    text: 'В карточке документ можно прочитать. Здесь:\n- «Суть» — что документ устанавливает;\n- «Кого коснётся» — кого он затронет;\n- «Полное название» — официальное имя документа;\n- «Официальный текст» — полный документ в источнике.',
    run: async () => {
      const win = await openOrganDoc();
      return win ? [win] : [];
    },
  },
  {
    title: 'Фильтры',
    kind: 'sheet',
    text: 'В фильтрах есть отбор по органам. На экране остаются карточки выбранных органов и документы, которые к ним относятся.',
    run: async () => {
      q('[data-zbar-open]')?.click();
      await wait('[data-calorg]');
      const g = q('[data-calorg]');
      const sheet = (g?.closest('.gd-sheet, .gd-pop') as HTMLElement | null) || g;
      return sheet ? [sheet] : [];
    },
  },
];

const NEWS: Step[] = [
  {
    title: 'О странице',
    kind: 'page',
    text: 'На этой части витрины за выбранный день собраны официальные новости органов: Госдумы, Правительства, Совета Федерации, министерств и Банка России.',
    run: async () => {
      await wait('[data-newsfeed]');
      return els('[data-newsday]', '[data-newsfeed]');
    },
  },
  {
    title: 'День',
    kind: 'page',
    text: 'Стрелки меняют день. Ниже стоят новости этой даты.',
    run: async () => {
      await wait('[data-nday]');
      return els('[data-nday]');
    },
  },
  {
    title: 'Карточка',
    kind: 'page',
    text: 'У новости своя карточка. На ней орган и заголовок, а ссылка ведёт на официальную публикацию.',
    run: async () => {
      await wait('[data-newsitem]');
      return els('[data-newsitem]');
    },
  },
  {
    title: 'Фильтры',
    kind: 'split',
    text: 'В фильтрах есть отбор по органам. Если орган выбран, видны его новости за все загруженные дни, по дням. «Показать более ранние дни» подгружает прошлый месяц.',
    run: async () => {
      const open = q('[data-nfopen]');
      if (open) {
        open.click();
        await wait('[aria-label="Фильтры новостей"]');
      }
      const more = q('[data-nmore]');
      if (more) more.scrollIntoView({ block: 'end' });
      await pause(40);
      return els('[aria-label="Фильтры новостей"]', '[data-nchiprow]', '[data-nmore]');
    },
  },
];

const STEPS: Record<string, Step[]> = { l: LAWS, i: PLENARY, c: ORGANS, d: NEWS };

const MON = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

function pause(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
function q(sel: string, root: ParentNode = document) {
  return root.querySelector(sel) as HTMLElement | null;
}
function qa(sel: string, root: ParentNode = document) {
  return [...root.querySelectorAll(sel)] as HTMLElement[];
}
function els(...sels: string[]) {
  const out: HTMLElement[] = [];
  for (const s of sels) {
    const el = q(s);
    if (el && !out.includes(el)) out.push(el);
  }
  return out;
}
async function wait(sel: string, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const el = q(sel);
    if (el) return el;
    await pause(40);
  }
  return null;
}
function monthName() {
  return (q('[data-lmonth] span')?.textContent || '').trim();
}
function monthIdx(s: string) {
  const [name, y] = s.split(/\s+/);
  const i = MON.indexOf(name);
  return i < 0 || !y ? null : +y * 12 + i;
}
async function restoreMonth(saved: string) {
  const want = monthIdx(saved);
  for (let i = 0; i < 8 && monthName() && monthName() !== saved; i++) {
    const cur = monthIdx(monthName());
    if (want == null || cur == null) break;
    const btn = q(
      cur > want ? '[aria-label="Предыдущий месяц"]' : '[aria-label="Следующий месяц"]',
    ) as HTMLButtonElement | null;
    if (!btn || btn.disabled) break;
    btn.click();
    await pause(40);
  }
}
function closeExtras() {
  q('[data-gdclose]')?.click();
  qa('[data-zclose]').forEach((b) => b.click());
  q('[data-omback]')?.click();
}
async function colorRows(undo: Undo[], alive: () => boolean) {
  const saved = monthName();
  if (saved) undo.push(() => restoreMonth(saved));
  const find = () => {
    const rows = qa('[data-lo]');
    return {
      green: rows.find((r) => (r.textContent || '').includes('действует')) || null,
      blue: rows.find((r) => /через|завтра/.test(r.textContent || '')) || null,
    };
  };
  const walk = async (dir: 'prev' | 'next') => {
    if (!alive()) return false;
    const btn = q(
      dir === 'prev' ? '[aria-label="Предыдущий месяц"]' : '[aria-label="Следующий месяц"]',
    ) as HTMLButtonElement | null;
    if (!btn || btn.disabled) return false;
    btn.click();
    await pause(50);
    return alive();
  };
  let { green, blue } = find();
  for (let i = 0; i < 4 && !(green && blue); i++) {
    if (!(await walk('next'))) break;
    ({ green, blue } = find());
  }
  if (!(green && blue)) {
    await restoreMonth(saved);
    for (let i = 0; i < 4 && !(green && blue); i++) {
      if (!(await walk('prev'))) break;
      ({ green, blue } = find());
    }
  }
  if (!(green && blue)) await restoreMonth(saved);
  ({ green, blue } = find());
  const out = [blue, green].filter(Boolean) as HTMLElement[];
  if (!out.length) {
    const any = q('[data-lo]');
    if (any) out.push(any);
  }
  const first = out[0];
  if (first) {
    const r = first.getBoundingClientRect();
    if (r.top < 64 || r.bottom > window.innerHeight - 220) window.scrollBy(0, r.top - 72);
  }
  return out;
}
function exact(root: ParentNode, text: string) {
  return qa('div, span, a, button, p', root).find((e) => (e.textContent || '').trim() === text) || null;
}
function showInCard(win: HTMLElement) {
  const scroll = q('[data-gdscroll]', win);
  const sut = exact(win, 'Суть');
  const ics = q('[data-lawics]', win) || exact(win, 'Поделиться');
  if (!scroll || !sut) return;
  const span = (ics || sut).getBoundingClientRect().bottom - sut.getBoundingClientRect().top;
  if (!ics || span > scroll.clientHeight - 8) scroll.scrollTop = 0;
  else scroll.scrollTop += sut.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
}
async function openLaw() {
  const buttons = qa('[data-lo] [role="button"]');
  buttons[0]?.click();
  const body = await wait('[data-lbody]');
  const win = (body?.closest('[data-gdwin]') as HTMLElement | null) || body;
  if (win) showInCard(win);
  return win;
}
async function openPlenary() {
  const tiles = qa('[data-itile]:not([data-inr])');
  for (const t of tiles.slice(0, 8)) {
    t.click();
    const body = await wait('[data-iv]');
    const win = body?.closest('[data-gdwin]') as HTMLElement | null;
    await pause(60);
    if (win && (win.textContent || '').includes('Суть') && (win.textContent || '').includes('Кого коснётся'))
      return win;
    q('[data-gdclose]')?.click();
    await pause(40);
  }
  tiles[0]?.click();
  const body = await wait('[data-iv]');
  return (body?.closest('[data-gdwin]') as HTMLElement | null) || body;
}
async function openOrganDoc() {
  q('[data-omtile]')?.click();
  await wait('[data-omdoc]');
  for (const d of qa('[data-omdoc]').slice(0, 8)) {
    d.click();
    const body = await wait('[data-orgdocwin]');
    const win = body?.closest('[data-gdwin]') as HTMLElement | null;
    await pause(50);
    if (win && (win.textContent || '').includes('Суть') && (win.textContent || '').includes('Кого коснётся'))
      return win;
    q('[data-gdclose]')?.click();
    await pause(40);
  }
  const body = q('[data-orgdocwin]');
  return (body?.closest('[data-gdwin]') as HTMLElement | null) || body;
}
function tabBar() {
  const nav = q('[data-mnavbar]');
  if (nav && nav.getBoundingClientRect().height > 0) return nav;
  return q('[data-gdtop] [role="tablist"]');
}
function union(list: HTMLElement[], dock: 'top' | 'bottom', helpH: number) {
  if (!list.length) return null;
  const nav = q('[data-mnavbar]')?.getBoundingClientRect().height || 0;
  let top = Infinity;
  let left = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const el of list) {
    const r = el.getBoundingClientRect();
    top = Math.min(top, r.top);
    left = Math.min(left, r.left);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  }
  const viewTop = dock === 'top' ? helpH : 0;
  const viewBot = dock === 'bottom' ? window.innerHeight - helpH - nav : window.innerHeight - nav;
  const t = Math.max(top, viewTop);
  const b = Math.min(bottom, viewBot);
  const l = Math.max(left, 4);
  const rgt = Math.min(right, window.innerWidth - 4);
  if (b - t < 8 || rgt - l < 8) return null;
  return { top: t - 4, left: l - 4, width: rgt - l + 8, height: b - t + 8 };
}

function TextBlock({ text }: { text: string }) {
  const i = text.indexOf('Здесь:');
  if (i < 0) return <p style={{ margin: 0 }}>{text}</p>;
  const lead = text.slice(0, i + 'Здесь:'.length).trim();
  const items = text
    .slice(i + 'Здесь:'.length)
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

export function Guide({ t, tab, onClose }: { t: any; m?: boolean; tab: string; onClose: () => void }) {
  const steps = STEPS[tab] || LAWS;
  const [step, setStep] = useState(0);
  const [about, setAbout] = useState(false);
  const [hole, setHole] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [dock, setDock] = useState<'top' | 'bottom'>('top');
  const card = useRef<HTMLDivElement | null>(null);
  const onCloseR = useRef(onClose);
  onCloseR.current = onClose;
  const cur = steps[Math.min(step, steps.length - 1)];
  const kind: Kind = about ? 'page' : cur.kind;

  useEffect(() => {
    setStep(0);
    setAbout(false);
  }, [tab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      onCloseR.current();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  useEffect(() => {
    let dead = false;
    const alive = () => !dead;
    const undo: Undo[] = [];
    const root = document.documentElement;
    const nextDock: 'top' | 'bottom' = about || cur.kind === 'page' ? 'bottom' : 'top';
    root.setAttribute('data-ghelp', about ? 'page' : cur.kind);
    const navNow = q('[data-mnavbar]')?.getBoundingClientRect().height || 72;
    root.style.setProperty('--gnav-h', navNow + 'px');
    setDock(nextDock);
    qa('[data-gmark]').forEach((el) => el.removeAttribute('data-gmark'));
    (async () => {
      await pause(30);
      if (!alive()) return;
      const helpH = (card.current?.offsetHeight || 180) + 16;
      const navH = q('[data-mnavbar]')?.getBoundingClientRect().height || 0;
      root.style.setProperty('--ghelp-h', nextDock === 'top' ? helpH + 'px' : '0px');
      root.style.setProperty('--gnav-h', navH + 'px');
      closeExtras();
      await pause(40);
      if (!alive()) return;
      let list: HTMLElement[] = [];
      if (about) {
        const bar = tabBar();
        list = bar ? [bar] : [];
      } else list = await cur.run(undo, alive);
      if (!alive()) return;
      list.forEach((el) => el.setAttribute('data-gmark', '1'));
      if (nextDock === 'top') {
        const nav = q('[data-mnavbar]')?.getBoundingClientRect().height || 0;
        list.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.top < helpH + 4) window.scrollBy(0, r.top - helpH - 8);
          else if (r.bottom > window.innerHeight - nav - 8 && r.height < window.innerHeight - helpH - nav)
            window.scrollBy(0, r.bottom - (window.innerHeight - nav - 8));
        });
      }
      await pause(40);
      if (!alive()) return;
      setHole(union(list, nextDock, (card.current?.offsetHeight || helpH) + 12));
    })();
    return () => {
      dead = true;
      closeExtras();
      undo.forEach((fn) => {
        void fn();
      });
      qa('[data-gmark]').forEach((el) => el.removeAttribute('data-gmark'));
      root.removeAttribute('data-ghelp');
      root.style.removeProperty('--ghelp-h');
      root.style.removeProperty('--gnav-h');
    };
  }, [tab, step, about, cur]);

  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const apply = () => {
      const h = el.offsetHeight + 16;
      if (dock === 'top') document.documentElement.style.setProperty('--ghelp-h', h + 'px');
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [dock, step, about, tab]);

  useEffect(() => {
    let dead = false;
    const id = window.setInterval(() => {
      if (dead) return;
      const helpH = (card.current?.offsetHeight || 0) + 12;
      const list = qa('[data-gmark]');
      if (list.length) setHole(union(list, dock, helpH));
    }, 400);
    return () => {
      dead = true;
      window.clearInterval(id);
    };
  }, [dock, step, about, tab]);

  const navH = typeof document !== 'undefined' ? q('[data-mnavbar]')?.getBoundingClientRect().height || 0 : 0;
  const place = dock === 'bottom' ? { top: 'auto', bottom: navH + 8 } : { top: 8, bottom: 'auto' as const };

  return (
    <>
      <style>{`
        html[data-ghelp] .gd-fade { opacity: 0 !important; pointer-events: none !important; }
        html[data-ghelp="card"] [data-gdmodal="1"] {
          top: var(--ghelp-h, 180px) !important;
          bottom: var(--gnav-h, 72px) !important;
          align-items: flex-start !important;
          padding: 8px !important;
          overflow: hidden !important;
          z-index: 320 !important;
        }
        html[data-ghelp="card"] [data-gdwin] { max-height: 100% !important; }
        html[data-ghelp="sheet"] .gd-sheet, html[data-ghelp="sheet"] .gd-pop,
        html[data-ghelp="split"] .gd-sheet, html[data-ghelp="split"] .gd-pop {
          top: var(--ghelp-h, 180px) !important;
          bottom: auto !important;
          margin: 0 !important;
          z-index: 330 !important;
        }
        html[data-ghelp="sheet"] .gd-sheet, html[data-ghelp="sheet"] .gd-pop {
          max-height: calc(100dvh - var(--ghelp-h, 180px) - 16px) !important;
        }
        html[data-ghelp="split"] .gd-sheet, html[data-ghelp="split"] .gd-pop { max-height: 34vh !important; }
      `}</style>
      <div
        ref={card}
        data-guide="1"
        data-gkind={kind}
        style={{
          position: 'fixed',
          left: 8,
          right: 8,
          zIndex: 400,
          boxSizing: 'border-box',
          maxWidth: 'calc(100vw - 16px)',
          maxHeight: kind === 'page' ? '46vh' : kind === 'card' ? 220 : '38vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 16,
          background: '#fff',
          color: '#1d1d1f',
          border: '1px solid #e4e4e7',
          boxShadow: '0 12px 40px rgba(0,0,0,.18)',
          fontFamily: t?.font?.family || 'inherit',
          fontSize: 14,
          lineHeight: 1.45,
          ...place,
        }}
      >
        <div
          data-gsteps="1"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '10px 10px 0', flex: 'none' }}
        >
          {steps.map((s, i) => (
            <button
              key={s.title}
              type="button"
              data-gstep={s.title}
              aria-pressed={!about && i === step}
              onClick={() => {
                setAbout(false);
                setStep(i);
              }}
              style={chip(!about && i === step, t)}
            >
              {s.title}
            </button>
          ))}
        </div>
        <div
          data-gbody="1"
          style={{ overflowY: 'auto', overflowX: 'hidden', padding: '10px 12px', minHeight: 0, flex: '1 1 auto' }}
        >
          {about ? (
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
          ) : (
            <TextBlock text={cur.text} />
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '0 10px 10px', flex: 'none' }}>
          <button
            type="button"
            data-act="back"
            disabled={about || step === 0}
            onClick={() => {
              setAbout(false);
              setStep((n) => Math.max(0, n - 1));
            }}
            style={navBtn(t, about || step === 0)}
          >
            Назад
          </button>
          <button
            type="button"
            data-act="next"
            disabled={about || step >= steps.length - 1}
            onClick={() => {
              setAbout(false);
              setStep((n) => Math.min(steps.length - 1, n + 1));
            }}
            style={navBtn(t, about || step >= steps.length - 1, true)}
          >
            Дальше
          </button>
          <button
            type="button"
            data-act="about"
            aria-pressed={about}
            onClick={() => setAbout(true)}
            style={chip(about, t)}
          >
            О приложении
          </button>
        </div>
      </div>
      {hole && (
        <div
          data-guide-hole="1"
          style={{
            position: 'fixed',
            zIndex: 350,
            pointerEvents: 'none',
            boxSizing: 'border-box',
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
            borderRadius: 12,
            border: `2px solid ${ACCENT}`,
            boxShadow: '0 0 0 9999px rgba(8,12,18,.55)',
          }}
        />
      )}
    </>
  );
}

function chip(on: boolean, t: any): CSSProperties {
  return {
    border: `1px solid ${on ? ACCENT : '#d2d2d7'}`,
    background: on ? ACCENT : '#fff',
    color: on ? '#fff' : t?.text?.primary || '#1d1d1f',
    borderRadius: 999,
    padding: '5px 8px',
    font: 'inherit',
    fontSize: 13,
    lineHeight: 1.2,
    cursor: 'pointer',
  };
}
function navBtn(t: any, off: boolean, accent?: boolean): CSSProperties {
  return {
    border: 'none',
    background: accent && !off ? ACCENT : '#f5f5f7',
    color: accent && !off ? '#fff' : t?.text?.primary || '#1d1d1f',
    borderRadius: 10,
    padding: '6px 12px',
    font: 'inherit',
    fontSize: 14,
    fontWeight: 600,
    cursor: off ? 'default' : 'pointer',
    opacity: off ? 0.45 : 1,
  };
}

export function GuideBtn({ t, onClick }: { t: any; m: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      data-guidebtn="1"
      aria-label="Как пользоваться сайтом"
      title="Как пользоваться сайтом"
      style={{
        width: 36,
        height: 36,
        border: 'none',
        background: t?.bg?.subtle || '#f5f5f7',
        borderRadius: '50%',
        cursor: 'pointer',
        fontSize: 18,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: t?.text?.primary || '#1d1d1f',
      }}
    >
      ?
    </button>
  );
}
