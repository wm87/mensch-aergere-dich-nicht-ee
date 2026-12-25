"""Stellt die Dateien für GitHub Pages in _site zusammen und prüft sie vorher.

Aufruf: python scripts/build_site.py [Version]
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / '_site'
VERSION_LINE = "const VERSION = 'dev';"


def find_problems(service_worker):
    problems = []

    # Der Offline-Cache muss genau die Dateien enthalten, die das Spiel braucht
    cached = set(re.findall(r"^    '([^']+)',?$", service_worker, re.MULTILINE)) - {'./'}
    needed = {path.relative_to(ROOT).as_posix() for pattern in ('css/*.css', 'js/*.js', 'assets/*icon*') for path in ROOT.glob(pattern)}
    needed.add('manifest.webmanifest')
    problems += [f'Fehlt in FILES in sw.js: {name}' for name in sorted(needed - cached)]
    problems += [f'Steht in sw.js, existiert aber nicht: {name}' for name in sorted(cached - needed)]

    # Alles, was die Seite lädt, muss vorhanden und lokal sein
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    for name in re.findall(r'<(?:link|script)[^>]+(?:href|src)="([^"]+)"', page):
        if not (ROOT / name).is_file():
            problems.append(f'index.html lädt eine Datei, die nicht im Projekt liegt: {name}')
    for script in ROOT.glob('js/*.js'):
        for name in re.findall(r"^import .* from '([^']+)';", script.read_text(encoding='utf-8'), re.MULTILINE):
            if not (script.parent / name).is_file():
                problems.append(f'{script.name} importiert eine fehlende Datei: {name}')

    manifest = json.loads((ROOT / 'manifest.webmanifest').read_text(encoding='utf-8'))
    problems += [f'Symbol aus dem Manifest fehlt: {icon["src"]}' for icon in manifest['icons'] if not (ROOT / icon['src']).is_file()]

    if service_worker.count(VERSION_LINE) != 1:
        problems.append(f'In sw.js fehlt die Zeile: {VERSION_LINE}')
    return problems


def main():
    version = sys.argv[1] if len(sys.argv) > 1 else 'lokal'
    service_worker = (ROOT / 'sw.js').read_text(encoding='utf-8')

    problems = find_problems(service_worker)
    if problems:
        sys.exit('\n'.join(problems))

    shutil.rmtree(SITE, ignore_errors=True)
    SITE.mkdir()
    for name in ('index.html', 'manifest.webmanifest'):
        shutil.copy2(ROOT / name, SITE)
    for name in ('css', 'js'):
        shutil.copytree(ROOT / name, SITE / name)
    (SITE / 'assets').mkdir()
    for path in ROOT.glob('assets/*icon*'):
        shutil.copy2(path, SITE / 'assets')
    (SITE / 'sw.js').write_text(service_worker.replace(VERSION_LINE, f"const VERSION = '{version}';"), encoding='utf-8')

    print(f'{sum(path.is_file() for path in SITE.rglob("*"))} Dateien in _site, Version {version}')


if __name__ == '__main__':
    main()
