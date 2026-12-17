"""Tests of release smoke check and honest summary states."""

import hashlib
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'pipeline/tools'))
from quality_summary import lighthouse_report, tests_report
from site_smoke import verify

with tempfile.TemporaryDirectory() as directory:
    log = Path(directory) / 'log'
    log.write_text('== test 1\nTEXTS: draft\n== test 2\n', encoding='utf-8')
    assert 'тексты требуют заполнения' in tests_report(
        log, {'TEST_OUTCOME': 'success', 'TEST_OK': '1', 'TEXTS_PENDING': '1'}
    )
    assert 'Не подтверждены' in tests_report(log, {})
    assert 'Не пройдены' in tests_report(log, {'TEST_OUTCOME': 'failure'})
    log.write_text(json.dumps([{'isRepresentativeRun': True, 'summary': {'performance': 0.85}}]))
    assert '| Производительность | 85 |' in lighthouse_report(log)

core = b'{"laws":[]}'
core_hash = hashlib.sha256(core).hexdigest()[:10]
month = b'{"DATA":{}}'
month_name = 'm-2026-12.' + hashlib.sha256(month).hexdigest()[:10] + '.json'
votes = b'{"VT":{}}'
votes_name = 'm-2026-12-v.' + hashlib.sha256(votes).hexdigest()[:10] + '.json'
js = (f'const files=["core.{core_hash}.json","{month_name}","{votes_name}"];').encode()
js_name = 'app.' + hashlib.sha256(js).hexdigest()[:10] + '.js'
files = {
    'index.html': ('<script src="' + js_name + '"></script>').encode(),
    'version.json': json.dumps({'js': js_name}).encode(),
    js_name: js,
    'data/core.' + core_hash + '.json': core,
    'data/' + month_name: month,
    'data/' + votes_name: votes,
}


def read(path):
    key = path.split('?')[0]
    if key not in files:
        raise FileNotFoundError(key)
    return files[key]


assert verify(read) == js_name
for path, invalid in [
    ('index.html', b'<html>old</html>'),
    (js_name, b'broken'),
    ('data/core.' + core_hash + '.json', b'bad'),
    ('data/' + month_name, b'bad'),
    ('data/' + votes_name, b'bad'),
]:
    old = files[path]
    files[path] = invalid
    try:
        verify(read)
    except ValueError:
        pass
    else:
        raise AssertionError(f'accepted invalid {path}')
    files[path] = old
del files['data/' + votes_name]
try:
    verify(read)
except OSError:
    pass
else:
    raise AssertionError('accepted missing votes archive')
files['data/' + votes_name] = votes


def replace_script(contents, additional=None):
    name = 'app.' + hashlib.sha256(contents).hexdigest()[:10] + '.js'
    files[name] = contents
    files['index.html'] = f'<script src="{name}"></script>'.encode()
    files['version.json'] = json.dumps({'js': name}).encode()
    if additional:
        files.update(additional)


for wrong in [b'[]', b'not JSON']:
    name = 'm-2026-11.' + hashlib.sha256(wrong).hexdigest()[:10] + '.json'
    replace_script(js + name.encode(), {'data/' + name: wrong})
    try:
        verify(read)
    except ValueError:
        pass
    else:
        raise AssertionError('accepted malformed month JSON with correct hash')

replace_script(f'const core="core.{core_hash}.json";'.encode())
try:
    verify(read)
except ValueError:
    pass
else:
    raise AssertionError('accepted missing archive references')

print('quality_tools: OK')
