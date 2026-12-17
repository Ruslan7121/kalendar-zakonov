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
js = ('const core="core.' + core_hash + '.json";').encode()
js_name = 'app.' + hashlib.sha256(js).hexdigest()[:10] + '.js'
files = {
    'index.html': ('<script src="' + js_name + '"></script>').encode(),
    'version.json': json.dumps({'js': js_name}).encode(),
    js_name: js,
    'data/core.' + core_hash + '.json': core,
}


def read(path):
    return files[path.split('?')[0]]


assert verify(read) == js_name
for path, invalid in [
    ('index.html', b'<html>old</html>'),
    (js_name, b'broken'),
    ('data/core.' + core_hash + '.json', b'bad'),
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
print('quality_tools: OK')
