// Справка по заранее снятым кадрам телефона (30.11.2026).
// Кнопка «?» открывает меню: короткий обзор всех разделов и подробный путь по каждому.
// Кадры лежат в web/static/help/ и публикуются как help/*.png. Живая страница не листается:
// в конкретный день нужного момента (карточка, «не рассм.», открытый документ) может не быть,
// и анимация вкладок с анимацией окон тогда не совпадала.
import { useState, useEffect, useRef, useLayoutEffect, createPortal } from 'grok/canvas';
import { useEscape } from './layers';

type Hot = { l: number; t: number; w: number; h: number };
type Step = { f: string; hot: Hot; title: string; text: string; next?: string };
type RouteId = 'all' | 'l' | 'i' | 'c' | 'd';
type Route = { name: string; sub: string; steps: Step[] };
type Req = { mode: 'menu' | 'tour'; route: RouteId; step: number; done: boolean };
type View = Req & { frame: string; on: 0 | 1; a: string; b: string; snap: boolean };

const W = 390;
const H = 844;
const EASE = 'cubic-bezier(.22,.9,.3,1)';
const DUR = '.3s';

const ORDER: RouteId[] = ['all', 'l', 'i', 'c', 'd'];

const ROUTES: Record<RouteId, Route> = {
  all: {
    name: 'Коротко обо всех разделах',
    sub: 'Зачем каждый раздел и что в нём есть',
    steps: [
      {
        f: 'laws',
        hot: { l: 0, t: 777, w: 390, h: 67 },
        title: 'Четыре раздела',
        text: 'Внизу законы, голосования, документы органов и новости. Дальше каждый раздел откроется сам.',
      },
      {
        f: 'laws',
        hot: { l: 14, t: 175, w: 362, h: 80 },
        title: 'Вступают в силу',
        text: 'Закон начинает действовать в свой день. В карточке — суть и «Кого коснётся».',
      },
      {
        f: 'plenary',
        hot: { l: 14, t: 501, w: 176, h: 127 },
        title: 'Пленарные заседания',
        text: 'За день видно, чем кончилось голосование и как голосовала каждая фракция.',
      },
      {
        f: 'organs',
        hot: { l: 14, t: 212, w: 362, h: 78 },
        title: 'Работа госорганов',
        text: 'Указы, постановления, приказы и указания Банка России. Орган выбирается на карте.',
      },
      {
        f: 'news',
        hot: { l: 22, t: 154, w: 362, h: 124 },
        title: 'Новости',
        text: 'Заголовок, время и ссылка на официальную ленту. Сам документ лежит в другом разделе.',
      },
      {
        f: 'laws-filters',
        hot: { l: 10, t: 157, w: 370, h: 360 },
        title: 'Фильтры',
        text: '«Для кого», «Тема» и «Что меняется» сужают список на этот раз. Поиск ищет по названию и сути.',
      },
    ],
  },
  l: {
    name: 'Вступают в силу',
    sub: 'Когда закон начинает действовать',
    steps: [
      {
        f: 'laws',
        hot: { l: 14, t: 104, w: 362, h: 40 },
        title: 'Месяц',
        text: 'Стрелки меняют месяц. Ниже дни, когда законы вступают в силу.',
        next: 'К закону',
      },
      {
        f: 'laws',
        hot: { l: 14, t: 175, w: 362, h: 80 },
        title: 'Закон',
        text: 'Строка — закон этой даты. Дальше откроется его карточка.',
        next: 'Открыть',
      },
      {
        f: 'laws-card',
        hot: { l: 10, t: 270, w: 370, h: 430 },
        title: 'Карточка',
        text: '«Суть» коротко говорит, о чём закон. «Кого коснётся» — кого он затронет. Ниже ссылка на официальный источник.',
        next: 'К поиску',
      },
      {
        f: 'laws',
        hot: { l: 14, t: 60, w: 362, h: 38 },
        title: 'Поиск',
        text: 'Поиск идёт по названию, сути и «Кого коснётся», сразу за все месяцы.',
        next: 'К фильтрам',
      },
      {
        f: 'laws-filters',
        hot: { l: 10, t: 157, w: 370, h: 360 },
        title: 'Фильтры',
        text: 'Три группы меток. «Сбросить» возвращает полный список. Этот выбор не сохраняется.',
        next: 'К интересам',
      },
      {
        f: 'laws-my',
        hot: { l: 10, t: 108, w: 370, h: 400 },
        title: 'Мои интересы',
        text: 'Звезда запоминает метки «Для кого» и «Тема». «Только моё» оставляет законы с этими метками. На карточке тогда стоит «Для вас».',
        next: 'Готово',
      },
    ],
  },
  i: {
    name: 'Пленарные заседания',
    sub: 'Голосования Госдумы по дням',
    steps: [
      {
        f: 'plenary',
        hot: { l: 14, t: 106, w: 362, h: 72 },
        title: 'День',
        text: 'Стрелки меняют день. На этом кадре — как голосовали фракции и сколько вопросов принято.',
        next: 'К карточке',
      },
      {
        f: 'plenary',
        hot: { l: 14, t: 501, w: 176, h: 127 },
        title: 'Голосование',
        text: 'На карточке чтение и итог. Под названием — как голосовали фракции.',
        next: 'Дальше',
      },
      {
        f: 'plenary',
        hot: { l: 292, t: 423, w: 85, h: 68 },
        title: 'Не рассмотрено',
        text: '«Не рассм.» — сколько пунктов повестки в этот день не голосовали.',
        next: 'К фильтрам',
      },
      {
        f: 'plenary-filters',
        hot: { l: 10, t: 152, w: 370, h: 360 },
        title: 'Фильтры',
        text: 'Те же три группы, что у законов. Они действуют, пока вы их не сбросите.',
        next: 'К интересам',
      },
      {
        f: 'laws-my',
        hot: { l: 10, t: 108, w: 370, h: 400 },
        title: 'Мои интересы',
        text: 'Звезда здесь та же: метки «Для кого» и «Тема» и переключатель «Только моё».',
        next: 'Готово',
      },
    ],
  },
  c: {
    name: 'Работа госорганов',
    sub: 'Документы органов власти',
    steps: [
      {
        f: 'organs',
        hot: { l: 14, t: 106, w: 362, h: 72 },
        title: 'Период',
        text: 'Документы можно смотреть за день, неделю, месяц или год.',
        next: 'К карте',
      },
      {
        f: 'organs',
        hot: { l: 14, t: 212, w: 362, h: 78 },
        title: 'Карта органов',
        text: 'Нажмите группу — откроется её список.',
        next: 'Открыть группу',
      },
      {
        f: 'organs-feed',
        hot: { l: 14, t: 158, w: 362, h: 91 },
        title: 'Список группы',
        text: 'Здесь документы выбранной группы за этот день.',
        next: 'К документу',
      },
      {
        f: 'organs-doc',
        hot: { l: 10, t: 217, w: 370, h: 430 },
        title: 'Документ',
        text: 'В «Сути» — что документ устанавливает, сроки и на кого он распространяется. «Кого коснётся» — отдельно.',
        next: 'К поиску',
      },
      {
        f: 'organs',
        hot: { l: 14, t: 60, w: 362, h: 38 },
        title: 'Поиск и фильтры',
        text: 'Поиск и «Фильтры» оставляют нужные органы. «Сбросить» снимает выбор.',
        next: 'Готово',
      },
    ],
  },
  d: {
    name: 'Новости',
    sub: 'Заголовок, время и ссылка',
    steps: [
      {
        f: 'news',
        hot: { l: 22, t: 108, w: 362, h: 34 },
        title: 'День',
        text: 'Лента за одну дату. Стрелки меняют день.',
        next: 'К органам',
      },
      {
        f: 'news-filters',
        hot: { l: 10, t: 468, w: 370, h: 300 },
        title: 'Органы',
        text: 'Оставьте нужные: Госдума, Правительство, Совет Федерации, Банк России и другие.',
        next: 'К новости',
      },
      {
        f: 'news',
        hot: { l: 22, t: 154, w: 362, h: 124 },
        title: 'Новость',
        text: 'В карточке заголовок, время и ссылка на официальную ленту.',
        next: 'Дальше',
      },
      {
        f: 'news',
        hot: { l: 0, t: 777, w: 390, h: 67 },
        title: 'Где документ',
        text: 'Новость остаётся здесь. Указ, постановление или голосование открываются в своих разделах.',
        next: 'Готово',
      },
    ],
  },
};

const FRAMES = [
  'laws',
  'laws-card',
  'laws-filters',
  'laws-my',
  'plenary',
  'plenary-filters',
  'organs',
  'organs-feed',
  'organs-doc',
  'news',
  'news-filters',
];

function frameUrl(name: string) {
  // split_data.mjs исполняет модуль в Node, где нет document: там достаточно относительного пути.
  const rel = 'help/' + name + '.png';
  if (typeof document === 'undefined') return rel;
  return new URL(rel, document.baseURI).href;
}

function frameOf(s: Req) {
  if (s.mode === 'menu') return 'laws';
  const steps = ROUTES[s.route].steps;
  return steps[s.done ? steps.length - 1 : s.step].f;
}

const LAWS = frameUrl('laws');
const START: Req = { mode: 'menu', route: 'all', step: 0, done: false };

const CSS = `
.gdh-root { position: fixed; inset: 0; z-index: 420; display: flex; align-items: center; justify-content: center; background: rgba(8,12,18,.35); }
.gdh-fit { position: relative; flex: none; }
.gdh-phone { position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform-origin: top left; background: #fff; border-radius: 32px; overflow: hidden; box-shadow: 0 18px 50px rgba(0,0,0,.22); color: #1d1d1f; }
.gdh-frame { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; opacity: 0; transition: opacity ${DUR} ${EASE}; }
.gdh-frame.on { opacity: 1; }
.gdh-hole { position: absolute; border-radius: 16px; box-shadow: 0 0 0 9999px rgba(8,12,18,.55); outline: 2px solid #0A64D6; z-index: 3; pointer-events: none; transition: left ${DUR} ${EASE}, top ${DUR} ${EASE}, width ${DUR} ${EASE}, height ${DUR} ${EASE}, opacity ${DUR} ${EASE}; }
.gdh-hole.snap { transition: opacity ${DUR} ${EASE}; }
.gdh-back { position: absolute; inset: 0; z-index: 4; background: rgba(8,12,18,.45); opacity: 0; pointer-events: none; transition: opacity ${DUR} ${EASE}; }
.gdh-back.on { opacity: 1; }
.gdh-sheet, .gdh-coach { position: absolute; left: 10px; right: 10px; z-index: 5; background: #fff; color: #1d1d1f; border-radius: 22px; box-shadow: 0 24px 60px rgba(0,0,0,.28); padding: 14px 14px 12px; transition: opacity ${DUR} ${EASE}, transform ${DUR} ${EASE}, top ${DUR} ${EASE}; }
.gdh-sheet { bottom: 10px; }
.gdh-sheet.hide, .gdh-coach.hide { opacity: 0; transform: translateY(12px); pointer-events: none; }
.gdh-coach { top: 64px; }
.gdh-bd { animation: gdhIn ${DUR} ${EASE}; }
@keyframes gdhIn { from { opacity: 0 } to { opacity: 1 } }
.gdh-h { margin: 0; font-size: 20px; letter-spacing: -.02em; }
.gdh-sub { margin: 4px 0 0; font-size: 14px; line-height: 1.4; color: #6e6e73; }
.gdh-list { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.gdh-route { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; border: 0; border-radius: 14px; padding: 10px 12px; cursor: pointer; font: inherit; background: #f5f5f7; color: #1d1d1f; }
.gdh-route.primary { background: #0A64D6; color: #fff; }
.gdh-route b { display: block; font-size: 15px; }
.gdh-route i { display: block; margin-top: 2px; font-size: 13px; font-style: normal; opacity: .8; }
.gdh-go { margin-left: auto; font-size: 18px; }
.gdh-x, .gdh-ghost { border: 0; background: transparent; color: #6e6e73; font: inherit; font-weight: 650; cursor: pointer; }
.gdh-x { font-size: 22px; width: 32px; height: 32px; line-height: 1; }
.gdh-eye { font-size: 12.5px; font-weight: 700; color: #0A64D6; }
.gdh-bar { height: 3px; border-radius: 2px; background: #eee; margin: 8px 0 10px; }
.gdh-bar i { display: block; height: 100%; background: #0A64D6; border-radius: 2px; transition: width ${DUR} ${EASE}; }
.gdh-coach h3 { margin: 0; font-size: 17px; }
.gdh-coach p, .gdh-sheet p { margin: 6px 0 0; font-size: 14.5px; line-height: 1.4; color: #3a3a3f; }
.gdh-row { display: flex; align-items: center; gap: 8px; margin-top: 12px; }
.gdh-next { margin-left: auto; border: 0; background: #0A64D6; color: #fff; border-radius: 999px; padding: 8px 14px; min-height: 40px; font: inherit; font-weight: 700; cursor: pointer; }
.gdh-q { position: absolute; z-index: 6; top: 1.66%; right: 13.3%; width: 8.7%; height: 4%; border: 0; border-radius: 17px; background: transparent; cursor: pointer; }
@media (max-width: 700px) {
  .gdh-root { background: #e6e6eb; }
  .gdh-phone { border-radius: 22px; }
}
@media (prefers-reduced-motion: reduce) {
  .gdh-root *, .gdh-root *::before, .gdh-root *::after { transition-duration: .01ms !important; animation-duration: .01ms !important; }
}
`;

export function Guide({ t, onClose }: { t: any; m: boolean; go: (k: string) => void; onClose: () => void }) {
  const [req, setReq] = useState<Req>(START);
  const [view, setView] = useState<View>({ ...START, frame: 'laws', on: 0, a: LAWS, b: LAWS, snap: false });
  const seen = useRef(new Set<string>());
  const phone = useRef<HTMLDivElement>(null);
  const coach = useRef<HTMLDivElement>(null);
  const [coachTop, setCoachTop] = useState(64);
  const [scale, setScale] = useState(1);
  useEscape(true, onClose);

  // Телефон всегда 390×844, как кадры. На узком экране он уменьшается целиком, вместе с текстом,
  // иначе подписи переносятся, а подсветка остаётся на месте кадра.
  useLayoutEffect(() => {
    const fit = () => {
      const pad = window.innerWidth <= 700 ? 0 : 24;
      const s = Math.min(1, (window.innerWidth - pad) / W, (window.innerHeight - pad) / H);
      setScale(s > 0.2 ? s : 1);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    for (const name of FRAMES) {
      const src = frameUrl(name);
      if (seen.current.has(src)) continue;
      const im = new Image();
      im.onload = () => seen.current.add(src);
      im.src = src;
    }
  }, []);

  useEffect(() => {
    let dead = false;
    const frame = frameOf(req);
    const src = frameUrl(frame);
    const apply = () => {
      if (dead) return;
      seen.current.add(src);
      setView((prev) => {
        if (
          prev.mode === req.mode &&
          prev.route === req.route &&
          prev.step === req.step &&
          prev.done === req.done &&
          prev.frame === frame
        )
          return prev;
        const switched = prev.frame !== frame;
        const on: 0 | 1 = switched ? (prev.on === 0 ? 1 : 0) : prev.on;
        return {
          mode: req.mode,
          route: req.route,
          step: req.step,
          done: req.done,
          frame,
          on,
          a: on === 0 && switched ? src : prev.a,
          b: on === 1 && switched ? src : prev.b,
          snap: switched || prev.mode !== 'tour' || req.mode !== 'tour' || prev.done || req.done,
        };
      });
    };
    if (seen.current.has(src)) apply();
    else {
      const im = new Image();
      im.onload = apply;
      im.onerror = apply;
      im.src = src;
    }
    return () => {
      dead = true;
    };
  }, [req]);

  useEffect(() => {
    if (!view.snap) return;
    let id2 = 0;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => {
        setView((v) =>
          v.snap && v.frame === view.frame && v.step === view.step && v.mode === view.mode && v.done === view.done
            ? { ...v, snap: false }
            : v,
        );
      });
    });
    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [view.snap, view.frame, view.step, view.mode, view.done]);

  const route = ROUTES[view.route];
  const step = route.steps[view.step];
  const hot = view.mode === 'tour' && !view.done ? step.hot : null;

  useLayoutEffect(() => {
    const stage = phone.current;
    const card = coach.current;
    if (!stage || !card || view.mode !== 'tour') return;
    const sy = stage.clientHeight / H;
    const box = hot || route.steps[Math.min(view.step, route.steps.length - 1)].hot;
    const ch = card.offsetHeight || 190;
    const nav = 86 * sy;
    const top = box.t * sy;
    const bot = (box.t + box.h) * sy;
    const gap = 12;
    let y: number;
    if (stage.clientHeight - nav - bot - gap >= ch) y = bot + gap;
    else if (top - gap - ch >= 8) y = top - gap - ch;
    else y = Math.max(8, stage.clientHeight - nav - ch - 8);
    setCoachTop(y);
  }, [view, hot, route.steps]);

  const open = (id: RouteId) => setReq({ mode: 'tour', route: id, step: 0, done: false });
  const menu = () => setReq((r) => ({ ...r, mode: 'menu', step: 0, done: false }));
  const next = () =>
    setReq((r) => {
      if (r.mode !== 'tour' || r.done) return r;
      const n = ROUTES[r.route].steps.length;
      if (r.step >= n - 1) return { ...r, done: true };
      return { ...r, step: r.step + 1 };
    });
  const back = () => setReq((r) => ({ ...r, done: false, step: Math.max(0, r.step - 1) }));
  const again = () => setReq((r) => ({ ...r, mode: 'tour', step: 0, done: false }));
  const ask = () => {
    if (view.mode === 'tour') menu();
    else onClose();
  };

  const holeStyle = {
    left: ((hot ? hot.l : step.hot.l) / W) * 100 + '%',
    top: ((hot ? hot.t : step.hot.t) / H) * 100 + '%',
    width: ((hot ? hot.w : step.hot.w) / W) * 100 + '%',
    height: ((hot ? hot.h : step.hot.h) / H) * 100 + '%',
    opacity: hot ? 1 : 0,
  };

  return createPortal(
    <div
      className="gdh-root"
      onClick={onClose}
      style={{
        fontFamily: t?.font?.family || '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
      }}
    >
      <style>{CSS}</style>
      <div className="gdh-fit" style={{ width: W * scale, height: H * scale }}>
        <div
          ref={phone}
          className="gdh-phone"
          style={{ transform: `scale(${scale})` }}
          data-guide="1"
          data-guide-frame={view.frame}
          role="dialog"
          aria-modal="true"
          aria-label="Справка"
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
        >
          <img className={view.on === 0 ? 'gdh-frame on' : 'gdh-frame'} src={view.a} alt="" />
          <img className={view.on === 1 ? 'gdh-frame on' : 'gdh-frame'} src={view.b} alt="" />
          <div
            className={view.snap ? 'gdh-hole snap' : 'gdh-hole'}
            data-guide-hole="1"
            aria-hidden="true"
            style={holeStyle}
          />
          <div className={view.mode === 'menu' ? 'gdh-back on' : 'gdh-back'} />
          <div
            className={view.mode === 'menu' ? 'gdh-sheet' : 'gdh-sheet hide'}
            data-guide-menu={view.mode === 'menu' ? '1' : undefined}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <h2 className="gdh-h">Справка</h2>
                <p className="gdh-sub">Короткий обзор всех разделов или подробный путь по одному.</p>
              </div>
              <button type="button" className="gdh-x" aria-label="Закрыть" onClick={onClose}>
                ×
              </button>
            </div>
            <div className="gdh-list">
              {ORDER.map((id) => {
                const r = ROUTES[id];
                return (
                  <button
                    type="button"
                    key={id}
                    className={id === 'all' ? 'gdh-route primary' : 'gdh-route'}
                    data-go={id}
                    onClick={() => open(id)}
                  >
                    <span>
                      <b>{r.name}</b>
                      <i>{r.sub}</i>
                    </span>
                    <span className="gdh-go">›</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div
            ref={coach}
            className={view.mode === 'tour' ? 'gdh-coach' : 'gdh-coach hide'}
            style={{ top: coachTop }}
            data-guide-step={view.mode === 'tour' ? String(view.done ? route.steps.length : view.step + 1) : undefined}
          >
            {view.done ? (
              <div className="gdh-bd" key="done">
                <div className="gdh-eye">{route.name}</div>
                <h3 style={{ marginTop: 6 }}>Раздел просмотрен</h3>
                <p>Можно открыть другой раздел или пройти этот ещё раз.</p>
                <div className="gdh-row">
                  <button type="button" className="gdh-ghost" data-act="menu" onClick={menu}>
                    Все разделы
                  </button>
                  <button type="button" className="gdh-next" data-act="again" onClick={again}>
                    Ещё раз
                  </button>
                </div>
              </div>
            ) : (
              <div className="gdh-bd" key={view.route + ':' + view.step}>
                <div className="gdh-eye">
                  {route.name} · {view.step + 1} из {route.steps.length}
                </div>
                <div className="gdh-bar">
                  <i style={{ width: Math.round(((view.step + 1) / route.steps.length) * 100) + '%' }} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <div className="gdh-row">
                  <button type="button" className="gdh-ghost" data-act="menu" onClick={menu}>
                    Все разделы
                  </button>
                  <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 6 }}>
                    {view.step > 0 && (
                      <button type="button" className="gdh-ghost" data-act="back" onClick={back}>
                        Назад
                      </button>
                    )}
                    <button type="button" className="gdh-next" data-act="next" onClick={next}>
                      {step.next || (view.step === route.steps.length - 1 ? 'Готово' : 'Дальше')}
                    </button>
                  </span>
                </div>
              </div>
            )}
          </div>
          <button type="button" className="gdh-q" aria-label="Меню справки" onClick={ask} />
        </div>
      </div>
    </div>,
    document.body,
  );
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
        background: t?.bg?.subtle || t?.surface || '#f5f5f7',
        borderRadius: '50%',
        cursor: 'pointer',
        fontSize: 18,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: t?.text?.primary || t?.fg || '#1d1d1f',
      }}
    >
      ?
    </button>
  );
}
