// Видимая область экрана и экранная клавиатура (iPhone, Telegram): единое место, где это определяется.
// Зачем: на iPhone окно Telegram становится ниже на высоту клавиатуры, и закрепленные внизу элементы (нижняя панель вкладок,
// «Наверх», звёздочка) поднимались бы над ней. Мы сдвигаем их вниз ровно на эту разницу: они остаются под клавиатурой.
// Результат — переменные CSS на <html> и атрибут data-kb (есть, пока клавиатура открыта или закрывается):
//   --gd-vh  — высота видимой области, px;  --gd-kb — 1 или 0;
//   --gd-kbo — на сколько px сдвинуть вниз закрепленное у нижнего края (высота клавиатуры): панель остается под клавиатурой
//              и не «выезжает» после нее, а стоит на месте, когда клавиатура уходит.
// Источники событий: visualViewport (resize, scroll), прокрутка окна, события Telegram (viewportChanged, safeAreaChanged), фокус полей.
import { useEffect } from 'react';
import { TG } from './telegram';

const isTextInput = (e: any) =>
  !!e &&
  (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') &&
  !['checkbox', 'radio', 'button', 'range'].includes(e.type);

/** Допуск: на сколько видимая область может быть ниже окна, чтобы это еще считалось нормой (px). */
export const KB_GAP = 60;
/** Через сколько мс после закрытия клавиатуры повторно проверяем, что область вернулась в норму. */
export const KB_RECHECK_MS = [150, 450, 900, 1600];

export function useViewport(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const de = document.documentElement;
    const vv: any = window.visualViewport;
    const tg: any = TG;
    const inTg = !!tg;
    let focused = false;
    let closing = false; // клавиатура закрывается: окно еще не вернулось к полной высоте
    let softClose = false; // закрыли кнопкой «Готово/Найти» (Enter): кнопки внизу видны сразу, под уходящей клавиатурой; иначе (прокрутка пальцем) ждем, пока окно вернется
    let base = window.innerHeight; // полная высота окна без клавиатуры
    let baseW = window.innerWidth;
    const timers: any[] = [];
    let blurTimer: ReturnType<typeof setTimeout> | undefined;
    let focusProbe: ReturnType<typeof setTimeout> | undefined;
    const clearTimers = () => timers.splice(0).forEach(clearTimeout);
    let filterKeyboard = false;
    let filterScrollTimer: ReturnType<typeof setTimeout> | undefined;
    let filterViewportHeight = vv?.height ?? base;
    const update = () => {
      const h = window.innerHeight;
      if (window.innerWidth !== baseW) {
        baseW = window.innerWidth; // поворот экрана: старая высота не годится
        base = h;
      }
      // В Telegram окно после клавиатуры иногда остается ниже экрана до следующего касания: тогда панель оказалась бы посреди экрана.
      // Полная высота (base) не снижается, и панель все равно сдвигается к нижнему краю экрана.
      const stuck = inTg && !focused && h < base - 2;
      const active = focused || closing || stuck;
      if (!active)
        base = h; // клавиатуры нет: следим за высотой (панели Safari, поворот)
      else if (!focused && h > base) base = h;
      if (closing && !focused && h >= base - 2) closing = false;
      // Пока клавиатура открыта или закрывается, закрепленные внизу элементы остаются на своем месте под ней:
      // окно Telegram стало ниже на высоту клавиатуры, и панель сдвигается вниз ровно на эту разницу.
      const offset = active ? Math.max(0, base - h) : 0;
      de.style.setProperty('--gd-vh', Math.round(vv ? vv.height : h) + 'px');
      de.style.setProperty('--gd-kbo', Math.round(offset) + 'px');
      if (closing && !focused && h >= base - 2 && (!vv || Math.abs(vv.offsetTop) <= 2)) closing = false;
      const kb = focused || closing;
      // Safari can pan the visual viewport rather than resize the layout viewport.
      const visualTop = vv && vv.scale <= 1.01 ? Math.max(0, vv.offsetTop) : 0;
      const filterField = document.activeElement?.closest('[data-ifind]');
      const visibleHeight = vv?.height ?? h;
      // Stay anchored during keyboard dismissal too, even on Safari where innerHeight never shrank.
      filterKeyboard =
        (!vv || vv.scale <= 1.01) &&
        (!!filterField || filterKeyboard) &&
        (filterViewportHeight - visibleHeight >= KB_GAP || visualTop > 2);
      if (!filterField && !filterKeyboard) filterViewportHeight = visibleHeight;
      de.style.setProperty('--gd-vtop', Math.round(visualTop) + 'px');
      de.toggleAttribute('data-filter-kb', filterKeyboard);
      clearTimeout(filterScrollTimer);
      if (filterKeyboard && filterField) {
        const reveal = () => {
          if (!filterField.contains(document.activeElement)) return;
          const scroller = filterField.closest<HTMLElement>('[data-ifbody]');
          if (!scroller) return;
          const field = filterField.getBoundingClientRect();
          const view = scroller.getBoundingClientRect();
          // Reveal the focused field without scrolling the page or moving the sheet.
          if (field.top < view.top + 8) scroller.scrollTop += field.top - view.top - 8;
          else if (field.bottom > view.bottom - 8) scroller.scrollTop += field.bottom - view.bottom + 8;
        };
        reveal();
        // Safari can apply its native focus scrolling after the viewport event.
        filterScrollTimer = setTimeout(reveal, 160);
      }
      de.style.setProperty('--gd-kb', kb ? '1' : '0');
      if (kb) de.setAttribute('data-kb', '1');
      else de.removeAttribute('data-kb');
      // data-kbf — поле в фокусе: закрепленные внизу кнопки прозрачны (иначе при подъеме клавиатуры они на кадр оказываются над ней и мигают)
      if (focused || (closing && !softClose)) de.setAttribute('data-kbf', '1');
      else de.removeAttribute('data-kbf');
    };
    const recheck = () => {
      clearTimers();
      KB_RECHECK_MS.forEach((ms) =>
        timers.push(
          setTimeout(() => {
            if (focused) return;
            if (ms === KB_RECHECK_MS[KB_RECHECK_MS.length - 1]) closing = false; // дольше не ждем (в Telegram высота остается прежней и панель сдвинута, вне Telegram текущая высота считается нормой)
            update();
          }, ms),
        ),
      );
    };
    const closeFocus = () => {
      if (!focused || isTextInput(document.activeElement)) return;
      focused = false;
      closing = true;
      clearTimeout(focusProbe);
      clearTimeout(blurTimer);
      update();
      recheck();
    };
    const watchFocus = () => {
      clearTimeout(focusProbe);
      if (!focused) return;
      // WebKit may remove or blur a focused input without delivering focusout.
      // Probe only while typing; never leave toolbar visibility tied to a stale focus flag.
      focusProbe = setTimeout(() => {
        if (!isTextInput(document.activeElement)) closeFocus();
        else watchFocus();
      }, 150);
    };
    const onKeyDown = (e: any) => {
      if (e.key === 'Enter' && isTextInput(e.target)) softClose = true;
    };
    const onFocusIn = (e: any) => {
      if (!isTextInput(e.target)) return;
      if (!focused && !closing) base = window.innerHeight;
      focused = true;
      closing = false;
      softClose = false;
      clearTimers();
      clearTimeout(blurTimer);
      update();
      watchFocus();
    };
    const onFocusOut = () => {
      if (!focused) return;
      clearTimeout(blurTimer);
      blurTimer = setTimeout(closeFocus, 60);
    };
    update();
    if (vv) {
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
    }
    window.addEventListener('resize', update);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('focusout', onFocusOut, true);
    if (isTextInput(document.activeElement)) onFocusIn({ target: document.activeElement });
    // события Telegram: окно мини-приложения изменило высоту или безопасные зоны
    const tgEvents = ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged'];
    const tgHandler = () => {
      update();
      if (!focused && closing) recheck();
    };
    try {
      tgEvents.forEach((n) => tg && tg.onEvent && tg.onEvent(n, tgHandler));
    } catch (e) {
      /* Telegram недоступен */
    }
    return () => {
      if (vv) {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      }
      window.removeEventListener('resize', update);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('focusin', onFocusIn, true);
      document.removeEventListener('focusout', onFocusOut, true);
      clearTimers();
      clearTimeout(blurTimer);
      clearTimeout(focusProbe);
      try {
        tgEvents.forEach((n) => tg && tg.offEvent && tg.offEvent(n, tgHandler));
      } catch (e) {
        /* Telegram недоступен */
      }
      clearTimeout(filterScrollTimer);
      de.removeAttribute('data-filter-kb');
      de.style.removeProperty('--gd-vtop');
      de.removeAttribute('data-kb');
      de.removeAttribute('data-kbf');
      de.style.removeProperty('--gd-kb');
      de.style.removeProperty('--gd-kbo');
    };
  }, [on]);
}
