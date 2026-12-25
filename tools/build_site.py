"""Stellt die Seite für GitHub Pages in _site zusammen und prüft sie dabei.

Aufruf: python tools/build_site.py [Version]

Es wird nichts übersetzt oder gebündelt. Das Skript kopiert die Dateien, trägt sie in den
Offline-Speicher ein und lässt den Browser alle Module sofort laden statt Schritt für Schritt.
"""
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / '_site'
CONTENT = ('index.html', 'manifest.webmanifest', 'assets', 'src')
ONLINE_ONLY = {'index.html', 'assets/social.jpg'}  # ./ steht für index.html, das Vorschaubild brauchen nur Netzwerke

IMPORT = re.compile(r"^import\s[^;]*?from '([^']+)';", re.MULTILINE)
PAGE_FILES = re.compile(r'<(?:link|script)[^>]+(?:href|src)="([^"]+)"')


def find_modules(entry):
    """Alle Module in der Reihenfolge, in der sie gebraucht werden."""
    modules, queue = [], [entry]
    while queue:
        module = queue.pop(0)
        if module in modules:
            continue
        if not module.is_file():
            sys.exit(f'Ein Import führt ins Leere: {module.relative_to(ROOT).as_posix()}')
        modules.append(module)
        queue += [(module.parent / name).resolve() for name in IMPORT.findall(module.read_text(encoding='utf-8'))]
    return modules


def find_problems(page, modules):
    manifest = json.loads((ROOT / 'manifest.webmanifest').read_text(encoding='utf-8'))
    needed = PAGE_FILES.findall(page) + [icon['src'] for icon in manifest['icons']] + ['assets/social.jpg']
    problems = [f'Datei fehlt oder liegt nicht im Projekt: {name}' for name in needed if not (ROOT / name).is_file()]
    problems += [f'Wird nirgends benutzt: {path.relative_to(ROOT).as_posix()}' for path in (ROOT / 'src').rglob('*.js') if path not in modules]

    icons = set(re.findall(r'id="i-(\w+)"', page))
    source = page + ''.join(module.read_text(encoding='utf-8') for module in modules)
    used = set(re.findall(r'#i-(\w+)"', page)) | set(re.findall(r"(?:icon|button)\('(\w+)'", source))
    return problems + [f'Symbol fehlt in index.html: {name}' for name in sorted(used - icons)]


def replace_once(text, old, new):
    if text.count(old) != 1:
        sys.exit(f'Erwartet genau einmal: {old}')
    return text.replace(old, new)


def main():
    version = sys.argv[1][:12] if len(sys.argv) > 1 else 'lokal'
    page = (ROOT / 'index.html').read_text(encoding='utf-8')
    modules = find_modules(ROOT / 'src' / 'main.js')
    problems = find_problems(page, modules)
    if problems:
        sys.exit('\n'.join(problems))

    shutil.rmtree(SITE, ignore_errors=True)
    SITE.mkdir()
    for name in CONTENT:
        source = ROOT / name
        shutil.copytree(source, SITE / name) if source.is_dir() else shutil.copy2(source, SITE)

    preload = '\n'.join(f'    <link rel="modulepreload" href="{module.relative_to(ROOT).as_posix()}">' for module in modules)
    (SITE / 'index.html').write_text(replace_once(page, '</head>', f'{preload}\n</head>'), encoding='utf-8')

    files = sorted(path.relative_to(SITE).as_posix() for path in SITE.rglob('*') if path.is_file())
    worker = (ROOT / 'sw.js').read_text(encoding='utf-8')
    worker = replace_once(worker, "const VERSION = 'dev';", f"const VERSION = '{version}';")
    worker = replace_once(worker, 'const FILES = [];', f"const FILES = {json.dumps(['./', *(name for name in files if name not in ONLINE_ONLY)], indent=4)};")
    (SITE / 'sw.js').write_text(worker, encoding='utf-8')

    size = sum(path.stat().st_size for path in SITE.rglob('*') if path.is_file())
    print(f'{len(files) + 1} Dateien in _site, {size / 1024:.0f} KB, Version {version}')


if __name__ == '__main__':
    main()
