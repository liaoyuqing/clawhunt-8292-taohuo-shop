#!/usr/bin/env python3
"""Rebuild the self-hosted woff2 subsets used by the shop.

Source files (not committed because of size): the official Noto Serif SC / Noto Sans SC
variable font TTFs, licensed under SIL OFL 1.1 (license texts are in 05-provenance/licenses/
and copied next to the generated files). Usage:

    python scripts/build-fonts.py --source-dir <directory containing NotoSerifSC-VF.ttf and NotoSansSC-VF.ttf>

The character set is the union of index.html, src/**, 02-inputs/data/catalog.json, printable
ASCII and a small punctuation/symbol supplement. Both subsets are variable fonts (wght axis).
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # 03-reference
REPO_ROOT = ROOT.parent                                  # 交付包根（同时是仓库根）
OUT_DIR = ROOT / 'public' / 'fonts'
SOURCE_FILES = [('NotoSerifSC-VF.ttf', 'taohuo-serif-sc.woff2'), ('NotoSansSC-VF.ttf', 'taohuo-sans-sc.woff2')]
EXTRA = '·—¥→←×…「」『』《》〈〉、。，；：？！（）【】“”‘’○●/\\|_+=-*'


def collect_chars() -> str:
    chars: set[str] = set()
    for path in [ROOT / 'index.html', REPO_ROOT / '02-inputs' / 'data' / 'catalog.json']:
        chars.update(path.read_text(encoding='utf-8'))
    for path in sorted((ROOT / 'src').rglob('*')):
        if path.suffix in {'.ts', '.tsx', '.css'}:
            chars.update(path.read_text(encoding='utf-8'))
    chars.update(chr(c) for c in range(0x20, 0x7F))
    chars.update(EXTRA)
    return ''.join(sorted(c for c in chars if c >= ' ' and c not in '\r\n\t'))


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-dir', required=True, help='directory containing the two Noto SC VF .ttf files')
    args = parser.parse_args()
    source_dir = Path(args.source_dir)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    chars = collect_chars()
    chars_file = OUT_DIR / 'subset-chars.txt'
    chars_file.write_text(chars, encoding='utf-8')
    print(f'character set: {len(chars)} characters')
    for source_name, out_name in SOURCE_FILES:
        source = source_dir / source_name
        if not source.is_file():
            print(f'missing source font: {source_name}', file=sys.stderr)
            return 2
        out = OUT_DIR / out_name
        cmd = [sys.executable, '-m', 'fontTools.subset', str(source), '--flavor=woff2', '--layout-features=*',
               '--no-hinting', f'--output-file={out}', f'--text-file={chars_file}']
        subprocess.run(cmd, check=True)
        print(f'{source_name} -> {out_name}: {out.stat().st_size} bytes')
    for src, dst in [('NotoSerifSC-OFL.txt', 'OFL-NotoSerifSC.txt'), ('NotoSansSC-OFL.txt', 'OFL-NotoSansSC.txt')]:
        license_src = REPO_ROOT / '05-provenance' / 'licenses' / src
        if license_src.is_file():
            shutil.copyfile(license_src, OUT_DIR / dst)
            print(f'copied license: {dst}')
        else:
            print(f'license not copied (not found): {src}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())