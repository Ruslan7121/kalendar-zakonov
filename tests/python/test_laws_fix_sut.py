"""Короткая «Суть» в LAWS_FIX не затирает более длинный официальный текст карточки."""

import json
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')


def block(src, name):
    pre = f'const {name}: any = '
    i = src.index(pre) + len(pre)
    return json.loads(src[i : src.index(';\n', i)])


def apply(laws, fix):
    for mk, arr in laws['months'].items():
        for i, card in enumerate(arr):
            patch = fix.get(mk, {}).get(str(i))
            if not patch:
                continue
            keep = card.get('sut') if isinstance(card.get('sut'), str) else ''
            card.update(patch)
            nxt = patch.get('sut')
            if keep.strip() and isinstance(nxt, str) and nxt.strip() and len(nxt.strip()) < len(keep.strip()):
                card['sut'] = keep


src = open(os.path.join(ROOT, 'src/data.ts'), encoding='utf-8').read()
assert (
    'patch.sut.trim().length < keep.trim().length'
    in open(os.path.join(ROOT, 'src/data-merge.ts'), encoding='utf-8').read()
), 'защита от короткой заглушки не найдена'
L = block(src, 'LAWS')
F = block(src, 'LAWS_FIX')
apply(L, F)
core = json.loads(open(os.path.join(ROOT, 'data/core.json'), encoding='utf-8').read())['LAWS']
kept = 0
for mk, arr in L['months'].items():
    for i, card in enumerate(arr):
        live = core['months'][mk][i]['sut']
        assert live == card['sut'], (mk, i, card['title'])
        stub = F.get(mk, {}).get(str(i), {}).get('sut')
        if isinstance(stub, str) and stub.strip() and len(stub.strip()) < len(card['sut'].strip()):
            kept += 1
            assert live != stub
bud = next(x for x in core['months']['12.2026'] if '195-ФЗ' in x['law'] and x['d'] == '01.12.2026')
assert 'не более 5000 рублей' in bud['sut'], bud['sut'][:240]
assert not bud['sut'].startswith('Новый технологический сбор с электроники целиком')
assert kept == 0  # короткие заглушки сняты с записей, где официальный текст длиннее
