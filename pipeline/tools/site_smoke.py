"""Read-only check of published static site coherence, without user tracking."""

import argparse
import hashlib
import json
import re
import time
from urllib.parse import urljoin
from urllib.request import Request, urlopen

SITE = 'https://ruslan7121.github.io/kalendar-zakonov/'
ASSET = re.compile(r'app\.([a-f0-9]{10})\.js')
CORE = re.compile(rb'core\.([a-f0-9]{10})\.json')


def fetch(base, path):
    url = urljoin(base, path)
    request = Request(url, headers={'Cache-Control': 'no-cache', 'User-Agent': 'KalendarZakonov-Smoke/1'})
    with urlopen(request, timeout=25) as response:
        if response.status != 200:
            raise ValueError(f'HTTP {response.status}: {path}')
        content = response.read(16 * 1024 * 1024 + 1)
        if len(content) > 16 * 1024 * 1024:
            raise ValueError(f'Слишком большой ответ: {path}')
        return content


def verify(read):
    nonce = f'?smoke={time.time_ns()}'
    index = read('index.html' + nonce).decode('utf-8')
    version = json.loads(read('version.json' + nonce))
    if not isinstance(version, dict) or not isinstance(version.get('js'), str):
        raise ValueError('version.json не содержит имя сборки')
    js = version['js']
    match = ASSET.fullmatch(js)
    if not match or f'src="{js}"' not in index:
        raise ValueError('index.html и version.json указывают на разные сборки')
    script = read(js)
    if hashlib.sha256(script).hexdigest()[:10] != match.group(1):
        raise ValueError('JS не соответствует своему хешу')
    core_files = set(CORE.findall(script))
    if len(core_files) != 1:
        raise ValueError('Не найден однозначный файл core в бандле')
    core_hash = next(iter(core_files)).decode('ascii')
    core = read('data/core.' + core_hash + '.json')
    if hashlib.sha256(core).hexdigest()[:10] != core_hash:
        raise ValueError('core.json не соответствует своему хешу')
    if not isinstance(json.loads(core), dict):
        raise ValueError('core.json не является объектом')
    return js


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default=SITE)
    parser.add_argument('--attempts', type=int, choices=range(1, 6), default=3)
    args = parser.parse_args()
    base = args.url.rstrip('/') + '/'
    for attempt in range(1, args.attempts + 1):
        try:
            version = verify(lambda path: fetch(base, path))
            print(f'Живой сайт: OK, {version}; index, version, JS и core согласованы')
            return 0
        except (OSError, ValueError, TypeError) as exc:
            print(f'Попытка {attempt}/{args.attempts}: {exc}')
            if attempt < args.attempts:
                time.sleep(15)
    return 1


if __name__ == '__main__':
    raise SystemExit(main())
