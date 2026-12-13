#!/usr/bin/env bash
# Compila il libro (libro/main.tex) con LuaLaTeX e copia il PDF in public/assets/.
set -euo pipefail
cd "$(dirname "$0")/.."
export SOURCE_DATE_EPOCH="${SOURCE_DATE_EPOCH:-$(git log -1 --format=%ct 2>/dev/null || date +%s)}"
mkdir -p libro/.build
latexmk -lualatex -interaction=nonstopmode -halt-on-error -outdir=.build -cd libro/main.tex
if [ "${1:-}" != "--check" ]; then
	cp libro/.build/main.pdf public/assets/la-confessione-di-dio.pdf
	echo "PDF: public/assets/la-confessione-di-dio.pdf"
fi
