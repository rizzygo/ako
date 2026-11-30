#!/usr/bin/env python3
"""Confere os links externos das trilhas, lições e páginas do Ako.

Pega cada endereço https dos arquivos publicados, abre e segue os redirecionamentos.
Marca como quebrado: erro HTTP 4xx/5xx, domínio que não responde e a "página 404 disfarçada",
quando o site responde 200 mas cai numa página de erro (caso da Escola Virtual em 30/11/2026).

Uso:
  python3 scripts/links.py              # confere tudo e sai com erro se algum link quebrou
  python3 scripts/links.py --tsv x.tsv  # grava também um relatório com todos os links

Roda no CI uma vez por semana e em todo PR que mexe em conteúdo (.github/workflows/links.yml).
Precisa de internet aberta: no computador ou no GitHub Actions.
"""
import concurrent.futures as cf
import html
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARQUIVOS = ["trilhas/dados/*.json", "trilhas/materiais/*.html", "trilhas/materiais/**/*.html",
            "favos/**/*.html", "guias/**/*.html", "index.html", "privacidade/*.html"]

URL = re.compile(r"https?://[^\s\"'<>)\\`]+")

# Endereços de exemplo, montados em JavaScript ou que só funcionam com login.
IGNORAR = re.compile(
    r"rizzygo\.com\.br|localhost|127\.0\.0\.1|example\.(com|org)|exemplo\.com|seu-usuario|IP-do-servidor"
    r"|__URL_COD__|wa\.me/|chatgpt\.com/#|gemini\.google\.com/saved|api\.github\.com"
    r"|googleapis\.com|gstatic\.com|cloudflareinsights|w3\.org|schema\.org|firebaseapp\.com"
    r"|ifconfig\.me|linkedin\.com/in/|chat\.whatsapp\.com"
)

# Sinais de página de erro servida com status 200.
ERRO_NA_URL = re.compile(r"/(erro|error)/?404|/404(\.html)?([/?#]|$)|not-?found", re.I)
ERRO_NO_TITULO = re.compile(r"\b404\b|not found|página não encontrada|page not found|não encontrad", re.I)

# Sites que recusam robô (403/429/999) mesmo com o link certo. Conferir à mão de vez em quando.
RECUSA_ROBO = {403, 429, 999}
# Sites que derrubam a conexão de servidores fora do Brasil (o GitHub Actions roda nos EUA).
# Abrem normal no navegador; conferidos à mão em 30/11/2026.
SO_NO_NAVEGADOR = re.compile(r"(^|\.)gov\.br/")

AGENTE = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"


def coletar():
    arquivos = subprocess.run(["git", "ls-files", *ARQUIVOS], cwd=RAIZ, capture_output=True,
                              text=True, check=True).stdout.split()
    achados = {}
    for arq in arquivos:
        texto = (RAIZ / arq).read_text(encoding="utf-8", errors="ignore")
        for m in URL.finditer(texto):
            u = html.unescape(m.group(0)).rstrip(".,;:")
            if u.endswith("://") or IGNORAR.search(u):
                continue
            achados.setdefault(u, set()).add(arq)
    return achados


def abrir(url, metodo="GET"):
    req = urllib.request.Request(url, method=metodo, headers={
        "User-Agent": AGENTE, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=25) as r:
        corpo = r.read(200_000) if metodo == "GET" else b""
        return r.status, r.geturl(), corpo


def conferir_youtube(url):
    """O YouTube responde 200 até para vídeo apagado. O oEmbed diz se o vídeo ou a playlist existe."""
    try:
        status, _, corpo = abrir("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(url, safe=""))
        titulo = re.search(rb'"title":"(.*?)"', corpo)
        return url, "ok", str(status), url, titulo.group(1).decode("unicode_escape") if titulo else ""
    except urllib.error.HTTPError as e:
        return url, "quebrado", str(e.code), url, "vídeo ou playlist indisponível"
    except Exception as e:
        return url, "morto", "", "", type(e).__name__


def conferir(url, tentativa=1):
    """Abre o link. Erro 5xx ou queda de conexão ganham uma segunda chance, porque costumam passar."""
    resultado = _conferir(url)
    if tentativa == 1 and (resultado[1] == "morto" or resultado[2].startswith("5")):
        time.sleep(8)
        return conferir(url, 2)
    return resultado


def _conferir(url):
    try:
        status, final, corpo = abrir(url)
    except urllib.error.HTTPError as e:
        status, final, corpo = e.code, e.geturl() or url, b""
    except Exception as e:  # domínio morto, timeout, TLS
        situacao = "robo" if SO_NO_NAVEGADOR.search(url) else "morto"
        return url, situacao, "", "", type(e).__name__
    if "youtube.com/" in url:
        return conferir_youtube(url)
    titulo = ""
    m = re.search(rb"<title[^>]*>(.*?)</title>", corpo, re.I | re.S)
    if m:
        titulo = html.unescape(m.group(1).decode("utf-8", "ignore")).strip().replace("\n", " ")[:120]
    if status >= 400:
        situacao = "robo" if status in RECUSA_ROBO else "quebrado"
    elif ERRO_NA_URL.search(final) and not ERRO_NA_URL.search(url):
        situacao = "quebrado"
    elif ERRO_NO_TITULO.search(titulo):
        situacao = "quebrado"
    elif final.rstrip("/") != url.rstrip("/"):
        situacao = "redireciona"
    else:
        situacao = "ok"
    return url, situacao, str(status), final, titulo


def main():
    tsv = sys.argv[sys.argv.index("--tsv") + 1] if "--tsv" in sys.argv else None
    achados = coletar()
    with cf.ThreadPoolExecutor(max_workers=12) as ex:
        resultados = sorted(ex.map(conferir, achados), key=lambda r: (r[1] != "quebrado", r[1], r[0]))
    if tsv:
        with open(tsv, "w", encoding="utf-8") as f:
            f.write("situacao\tstatus\turl\tfinal\ttitulo\tarquivos\n")
            for url, sit, st, final, tit in resultados:
                f.write(f"{sit}\t{st}\t{url}\t{final}\t{tit}\t{' '.join(sorted(achados[url]))}\n")
    quebrados = [r for r in resultados if r[1] in ("quebrado", "morto")]
    for url, sit, st, final, tit in quebrados:
        print(f"QUEBRADO {st or sit}: {url}\n  em {', '.join(sorted(achados[url]))}\n  foi para {final or '-'} ({tit})")
    robo = sum(1 for r in resultados if r[1] == "robo")
    print(f"\n{len(resultados)} links, {len(quebrados)} quebrados, {robo} recusaram robô (conferir à mão).")
    return 1 if quebrados else 0


if __name__ == "__main__":
    sys.exit(main())
