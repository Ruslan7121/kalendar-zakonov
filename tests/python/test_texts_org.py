#!/usr/bin/env python3
"""Правило 15: texts_check.py видит документы ORG без «Сути»/«Кого коснётся»;
todo.py пишет их в out/TODO.md в раздел «Документы органов».
Суффикс «— тексты не готовы» из‑за органов — только для дней с ORG_HIDE_FROM.
Сеть не нужна. Запуск из корня репозитория: python3 tests/python/test_texts_org.py"""

import os, sys, json, tempfile, subprocess, shutil

R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path[:0] = [os.path.join(os.path.join(R, 'pipeline'), d) for d in ('lib', 'collect', 'merge', 'check')]
import common as C
import texts_check

# --- помощники и одна константа во всех слоях ---
assert C.ORG_HIDE_FROM == '19.11.2026'
assert not C.org_hide_from('18.11.2026') and C.org_hide_from('19.11.2026')
rules = open(os.path.join(R, 'src', 'ui', 'documents.mjs'), encoding='utf-8').read()
assert f"const ORG_HIDE_FROM = '{C.ORG_HIDE_FROM}'" in rules
for name in ('src/canvas.tsx', 'pipeline/merge/split_data.mjs'):
    assert 'ui/documents.mjs' in open(os.path.join(R, name), encoding='utf-8').read()

assert C.org_missing({'ty': 'решение', 'sut': ['А.'], 'who': 'Все.'}) == []
assert C.org_missing({'ty': 'решение', 'sut': 'А.'}) == ['«Кого коснётся»']
assert C.org_missing({'ty': 'заседание'}) == []
assert C.org_no({'t': 'Приказ № 131н от 01.09.2026: Тема'}) == '№ 131н'

# --- texts_check на синтетическом canvas ---
T = tempfile.mkdtemp(prefix='gd-org-texts-')
os.makedirs(T + '/out/logs', exist_ok=True)
CV = T + '/canvas.tsx'
os.environ.update(GD_ROOT=T, CANVAS=CV)
C.CANVAS, C.ROOT, C.OUT, C.LOGS = CV, T, T + '/out', T + '/out/logs'


def write(day, org, short=True, bp_ok=True):
    bp = {'1-8': {'sut': ['Суть.'], 'who': 'Все.'}} if bp_ok else {'1-8': {'sut': ['Суть.']}}
    short_raw = '10|Короткое название карточки о форме отчетности' if short else '9|Порядок'
    open(CV, 'w').write(
        'const DATA: Record<string,string> = {};\n'
        f"DATA['{day}'] = `10|1-8|О законе|3-е|1|400/0/0/50|`;\n"
        f'const SHORT_RAW = `{short_raw}`;\n'
        'const BP: Record<string, { sut?: string[]; who?: string; bs?: [string, string][] }> = '
        + json.dumps(bp, ensure_ascii=False)
        + ';\n'
        '/* ORG:start */const ORG: any[] = ' + json.dumps(org, ensure_ascii=False) + ';/* ORG:end */\n'
        '/* ORGX:start */const ORGX: Record<string, any> = {};/* ORGX:end */\n'
    )


old = [
    {
        'o': 'minfin',
        'd': '05.11.2026',
        'ty': 'решение',
        'k': 'Приказ',
        't': 'Приказ № 131н от 01.09.2026: Формы отчетности',
        'u': 'http://example/1',
        'sut': 'Утверждены формы.',
        'who': '',
    },
    {
        'o': 'gov',
        'd': '05.11.2026',
        'ty': 'решение',
        'k': 'Распоряжение',
        't': 'Распоряжение № 1-р от 05.11.2026: О назначении',
        'u': 'http://example/2',
        'sut': ['Первый абзац.', 'Второй.'],
        'who': 'Кадры.',
    },
    {
        'o': 'sf',
        'd': '05.11.2026',
        'ty': 'заседание',
        'k': 'Заседание',
        't': 'Заседание Совета Федерации',
        'u': 'http://example/3',
    },
]
write('05.11.2026', old)
gap = texts_check.org_gap(open(CV).read(), '05.11.2026')
assert len(gap) == 1 and gap[0][1] == ['«Кого коснётся»'], gap
assert texts_check.main('05.11.2026') == 0, 'долг до 19.11 не ставит суффикс, если законопроекты готовы'

new = [
    {
        'o': 'minfin',
        'd': '19.11.2026',
        'ty': 'решение',
        'k': 'Приказ',
        't': 'Приказ № 1 от 19.11.2026: Новая форма',
        'u': 'http://example/n',
        'sut': 'Текст.',
        'who': '',
    },
]
write('19.11.2026', new)
assert texts_check.main('19.11.2026') == 1, 'с 19.11 документ без who — тексты не готовы'
new[0]['who'] = 'Распорядители бюджета.'
write('19.11.2026', new)
assert texts_check.main('19.11.2026') == 0, 'после «Кого коснётся» тексты за 19.11 готовы'


def sub(a, b):
    t = open(CV).read()
    open(CV, 'w').write(t.replace(a, b))


# SHORT: развёрнутая фраза, обычно 6–12 слов, образец — 25–26.11.2026 (правило владельца); проверка допускает 2–12 слов
write('08.12.2026', [])
assert texts_check.main('08.12.2026') == 0, 'SHORT из 6 слов — развёрнутая фраза, готов'
sub('10|Короткое название карточки о форме отчетности', '10|Форма отчетности организаций')
assert texts_check.main('08.12.2026') == 0, 'SHORT из 3 слов тоже допустим (обычно, не жестко)'
sub('10|Форма отчетности организаций', '10|Х')
assert texts_check.main('08.12.2026') == 1, 'SHORT из одного слова — не готов'
sub('10|Х', '10|' + ' '.join(['слово'] * 13))
assert texts_check.main('08.12.2026') == 1, 'SHORT из 13 слов — слишком длинный'
write('26.11.2026', [])
sub('10|Короткое название карточки о форме отчетности', '10|' + ' '.join(['слово'] * 13))
assert texts_check.main('26.11.2026') == 1, 'SHORT из 13 слов не готов и для 26.11.2026'

# SHORT законопроекта с 08.12.2026: не начинается с «Порядок/Правила/Перечень/О внесении/Изменения в» и без «отклон»; до 08.12 не проверяется
for bad in [
    'Порядок посещения мест содержания под стражей',
    'Правила работы гостиниц и других средств',
    'Перечень стран для владельцев финансовых организаций',
    'О внесении изменений в закон о закупках госкомпаний',
    'Изменения в закон о рекламе микрозаймов и ее местах',
    'Законопроект отклонен: запрет рекламы микрозаймов в метро',
]:
    assert not texts_check.short_rule_ok(bad, '08.12.2026'), bad
    assert not texts_check.short_ready(bad, '1-е', '09.12.2026'), bad
assert texts_check.short_rule_ok('Порядок посещения мест содержания под стражей', '26.11.2026'), (
    'до 08.12.2026 не проверяется'
)
assert texts_check.short_rule_ok('Порядок работы', '09.12.2026') and texts_check.short_rule_ok(
    'Таблица поправок', '09.12.2026'
)
assert texts_check.short_ready(
    'Запретить рекламу микрозаймов на вокзалах, в метро и рядом со школами', '1-е', '09.12.2026'
)
write('09.12.2026', [])
sub(
    '10|Короткое название карточки о форме отчетности',
    '10|Порядок посещения мест содержания под стражей парламентариями',
)
assert texts_check.main('09.12.2026') == 1, 'SHORT, начинающийся с «Порядок», не готов с 08.12.2026'
write('26.11.2026', [])
sub(
    '10|Короткое название карточки о форме отчетности',
    '10|Порядок посещения мест содержания под стражей парламентариями',
)
assert texts_check.main('26.11.2026') == 0, '26.11.2026 правило начала не проверяется'

# «Суть» с 09.12.2026: не меньше 3 абзацев и 90 слов; старые дни не проверяются по объему
P = ' '.join(['слово'] * 31)
assert texts_check.sut_ready({'sut': [P, P, P], 'who': 'Все.'}, '09.12.2026')
assert not texts_check.sut_ready({'sut': [P, P], 'who': 'Все.'}, '09.12.2026'), 'два абзаца — мало'
assert not texts_check.sut_ready({'sut': ['Коротко.', 'Коротко.', 'Коротко.'], 'who': 'Все.'}, '10.12.2026'), (
    'меньше 90 слов — мало'
)
assert not texts_check.sut_ready({'sut': [P, P, P]}, '09.12.2026'), 'без «Кого коснётся» — не готово'
assert texts_check.sut_ready({'sut': ['Суть.'], 'who': 'Все.'}, '08.12.2026'), 'до 09.12.2026 объем не проверяется'
write('09.12.2026', [])
assert texts_check.main('09.12.2026') == 1, 'с 09.12.2026 короткая «Суть» — тексты не готовы'
write('26.11.2026', [])
assert texts_check.main('26.11.2026') == 0, '26.11.2026 с короткой «Сутью» не ломается'

# --- todo.py на синтетическом canvas: ранние документы остаются в долге ---
# 19.11.2026: раньше эта часть шла по настоящему src/canvas.tsx и ждала долг у Приказа № 131н за 05.11 —
# тест ломался бы, как только этот долг допишут. Теперь только синтетические данные.
write('05.11.2026', old)
# заглушки блоков, которые читает todo.py (на синтетическом canvas их нет)
open(CV, 'a').write(
    'const PROC: Record<string, any> = {};\nconst PLAIN: Record<string, any> = {\n};\n'
    'const ZTAG: Record<string, any> = {};\nconst CAL: any = {"p": []};\nconst ZAUTO: string[] = [];\nconst LAWS: any = {"months": {}};\n'
    "const ORGN: Record<string, string> = { minfin: 'Минфин', gov: 'Правительство', sf: 'Совет Федерации' };\nconst SFM: any = {};\n"
)
env = dict(os.environ, GD_ROOT=T, CANVAS=CV)
status = os.path.join(R, 'docs', 'STATUS.md')  # todo.py дописывает docs/STATUS.md клона — вернуть как было
prev = open(status).read() if os.path.exists(status) else None
r = subprocess.run(
    [sys.executable, os.path.join(R, 'pipeline', 'check', 'todo.py')], cwd=T, env=env, capture_output=True, text=True
)
if prev is not None:
    open(status, 'w').write(prev)
assert r.returncode == 0, r.stderr
todo = open(os.path.join(T, 'out', 'TODO.md')).read()
assert '## Документы органов' in todo, 'в TODO.md нет раздела «Документы органов»'
assert 'Приказ № 131н' in todo and '05.11.2026' in todo and 'Кого коснётся' in todo
assert texts_check.org_gap(open(CV, encoding='utf-8').read(), '05.11.2026')
assert texts_check.main('05.11.2026') == 0  # долг есть, суффикса нет
shutil.rmtree(T, ignore_errors=True)
print('test_texts_org: OK')
