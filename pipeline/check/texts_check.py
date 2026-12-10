#!/usr/bin/env python3
"""Готовы ли тексты дня (правила 13 и 15): у каждого голосования дня по законопроекту — своё короткое название (SHORT),
у каждого законопроекта — «Суть» и «Кого коснётся» (BP) и полное название (INFO/INIC t или полная повестка);
у каждого документа органа (указ, постановление, распоряжение, приказ, указание, письмо ЦБ и т. д.) — свои «Суть» и «Кого коснётся».
Заседания и новости органов этих текстов не требуют.
Правило 15: документы без обоих текстов прогон собирает в данные и пишет в out/TODO.md за любой день.
На сайте плитка без текстов скрывается только для дней с ORG_HIDE_FROM (19.11.2026) и позже; более ранние дни
показываются как раньше (без пустых блоков «Суть»/«Кого коснётся»). Суффикс коммита Actions «— тексты не готовы»
из‑за документов органов ставится только для дней с этой даты; по законопроектам (правило 13) — как раньше.
Этот шаг ничего не пишет в canvas. Запуск: python3 texts_check.py ДД.ММ.ГГГГ"""

import sys, os, re, json

sys.path[:0] = [
    os.path.dirname(os.path.abspath(__file__)),
    os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'),
]
import common as C


def org_gap(src, day):
    """Документы органов дня без «Сути» или «Кого коснётся»: [(запись, [чего нет])]."""
    out = []
    for e in C.org_items(src, day):
        miss = C.org_missing(e)
        if miss:
            out.append((e, miss))
    return out


# SHORT — развёрнутая фраза, обычно 6–12 слов, образец — 25–26.11.2026 (правило владельца 10.12.2026). Проверка мягкая: не короче 2 слов и не длиннее 12,
# потому что "обычно" не жесткая граница, а служебные голосования («Порядок работы», таблицы поправок) короче.
SHORT_MIN, SHORT_MAX = 2, 12

# Правило владельца 10.12.2026 для названий законопроектов (SHORT): название говорит, что меняется и для кого (глагол или направление),
# не начинается с «Порядок», «Правила», «Перечень», «О внесении», «Изменения в» и не содержит «отклон» (у отклоненных пишем, что предлагалось).
# Проверка мягкая, только эти два признака и только для дней с 08.12.2026; процедурные голосования (порядок работы, таблицы поправок) не затрагиваются.
SHORT_RULE_FROM = '08.12.2026'
SHORT_BAD_START = re.compile(r'^\s*(порядок|правила|перечень|о внесении|изменени\w* в)\b', re.I)
SHORT_BAD_WORD = re.compile(r'отклон', re.I)


def short_rule_ok(title, day):
    """С 08.12.2026 SHORT законопроекта не начинается с «Порядок/Правила/Перечень/О внесении/Изменения в» и не содержит «отклон»."""
    title = (title or '').strip()
    if not day or C.org_day_key(day) < C.org_day_key(SHORT_RULE_FROM):
        return True
    if title == 'Порядок работы' or re.match(r'^таблица поправок', title, re.I):
        return True
    return not (SHORT_BAD_START.search(title) or SHORT_BAD_WORD.search(title))


# «Суть» законопроекта на «Пленарных заседаниях» (правило владельца 10.12.2026): три абзаца, всего 90–150 слов,
# образец — 25–26.11.2026. Проверяем нижнюю границу (не меньше 3 абзацев и 90 слов) для дней с 09.12.2026; раньше не проверяем.
SUT_RULE_FROM = '09.12.2026'
SUT_MIN_PARAS, SUT_MIN_WORDS = 3, 90


def sut_ready(entry, day):
    """«Суть» и «Кого коснётся» есть; с 09.12.2026 — не меньше 3 абзацев и 90 слов в «Сути»."""
    e = entry or {}
    sut = [p for p in (e.get('sut') or []) if (p or '').strip()]
    if not sut or not (e.get('who') or '').strip():
        return False
    if day and C.org_day_key(day) >= C.org_day_key(SUT_RULE_FROM):
        return len(sut) >= SUT_MIN_PARAS and sum(len(p.split()) for p in sut) >= SUT_MIN_WORDS
    return True


def short_ready(title, question, day=None):
    """SHORT готов, когда это развёрнутая фраза, обычно 6–12 слов, образец — 25–26.11.2026: проверка допускает от 2 до 12 слов. «Порядок работы» и «Таблица поправок» не удлиняются."""
    title = (title or '').strip()
    if not title:
        return False
    if not short_rule_ok(title, day):
        return False
    q = question or ''
    if re.search(r'проекте порядка работы', q, re.I) or re.search(r'таблиц\w* поправок', q, re.I):
        return True
    if re.search(r'^таблица поправок', title, re.I) or title == 'Порядок работы':
        return True
    lo, hi = SHORT_MIN, SHORT_MAX
    return lo <= len(title.split()) <= hi


def main(day):
    src = C.read_canvas()
    m = re.search(r'^const SHORT_RAW = `(.*?)`;', src, re.S | re.M)
    short = dict(l.split('|', 1) for l in (m.group(1).split('\n') if m else []) if '|' in l)
    pre = 'const BP: Record<string, { sut?: string[]; who?: string; bs?: [string, string][] }> = '
    bl = next((l for l in src.split('\n') if l.startswith(pre)), '')
    bp = json.loads(bl[len(pre) :].rstrip(';')) if bl else {}
    vs = [(v, n, q) for d, v, n, q, r in C.votes(src, day) if re.fullmatch(r'\d+-\d+', n)]
    no_short = [v for v, n, q in vs if not short_ready(short.get(v), q, day)]
    bills = sorted({n for v, n, q in vs})
    no_sut = [n for n in bills if not sut_ready(bp.get(n), day)]
    og = org_gap(src, day)
    org_block = C.org_hide_from(day)  # суффикс из‑за органов — только с ORG_HIDE_FROM
    if no_short or no_sut or (og and org_block):
        parts = []
        if vs or no_short or no_sut:
            parts.append(
                f'голосований без SHORT по правилу (длина обычно 6–12 слов, допустимо 2–12; с 08.12.2026 без «Порядок/Правила/Перечень/О внесении/Изменения в» в начале и без «отклон») {len(no_short)} из {len(vs)}, законопроектов без «Сути»/«Кого коснётся» нужного объема {len(no_sut)} из {len(bills)}'
            )
        parts.append(f'документов органов без «Сути»/«Кого коснётся» {len(og)}')
        msg = f'ТЕКСТЫ НЕ ГОТОВЫ за {day}: ' + ', '.join(parts)
        print(msg, flush=True)
        C.log('texts_check.log', msg)
        return 1
    bits = []
    if vs:
        bits.append(f'{len(vs)} голосований, {len(bills)} законопроектов')
    if og:
        msg = f'texts_check: за {day} долг документов органов без «Сути»/«Кого коснётся»: {len(og)} (до {C.ORG_HIDE_FROM}, на суффикс коммита не влияет)'
        if bits:
            msg = (
                f'texts_check: тексты законопроектов за {day} готовы ({", ".join(bits)}); '
                + msg[len('texts_check: ') :]
            )
        print(msg, flush=True)
        C.log('texts_check.log', msg)
        return 0
    bits.append('документы органов готовы')
    print(f'texts_check: тексты за {day} готовы ({", ".join(bits)})')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]) if len(sys.argv) > 1 else 2)
