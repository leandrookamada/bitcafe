"""Servidor local do bitcafe. So biblioteca padrao, so em 127.0.0.1.

  python servidor.py           abre o cafe em http://127.0.0.1:4747
  python servidor.py --demo    14 agentes simulados, com progresso separado
  python servidor.py --ao-vivo recarrega sozinho quando o codigo muda
  python servidor.py --bandeja icone perto do relogio, com avisos do Windows
"""
import argparse
import json
import os
import queue
import select
import socket
import subprocess
import sys
import threading
import time
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import meteo
from conversas import Conversas, projeto as nome_do_projeto
from decidir import NEGAR, PERMITIR, SEMPRE, descrever, tipo, visivel
from jogo import Cafe, ErroJogo
from mensagens import Mensagens

RAIZ = Path(__file__).resolve().parent
WEB = RAIZ / "web"
MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css",
        ".json": "application/json", ".svg": "image/svg+xml"}
LIMITE, LIMITE_PEDIDO = 64 * 1024, 1024 * 1024
REABRIR = 3  # codigo de saida: o codigo mudou
ESPERA_AVISO = 5  # segundos com a mao levantada antes de avisar


class Transmissao:
    """Distribui mensagens para os navegadores abertos (SSE)."""

    def __init__(self):
        self.filas, self.trava = set(), threading.Lock()
        self.versao = time.time_ns()  # a pagina recarrega quando muda

    def publicar(self, tipo, dados):
        texto = "event: %s\ndata: %s\n\n" % (tipo, json.dumps(dados, ensure_ascii=False))
        with self.trava:
            for f in list(self.filas):
                try:
                    f.put_nowait(texto)
                except queue.Full:
                    self.filas.discard(f)  # aba travada; o navegador reconecta
                    f.cheia = True

    def entrar(self):
        f = queue.Queue(maxsize=500)
        f.cheia = False
        with self.trava:
            self.filas.add(f)
        return f

    def sair(self, f):
        with self.trava:
            self.filas.discard(f)


class Pedidos:
    """Permissoes esperando voce. O conteudo fica so na memoria e so aparece na janela."""

    def __init__(self, cafe, nome_de=lambda _: ""):
        self.cafe, self.nome_de, self.trava, self.abertos = cafe, nome_de, threading.Lock(), {}
        cafe.ao_soltar = self.encerrar

    def receber(self, dados, desligou):
        if not self.cafe.ajustes["aprovar"] or not isinstance(dados.get("input"), dict) or not self.cafe.aceita(str(dados.get("session") or "")):
            return None
        id_, p = uuid.uuid4().hex, {"fim": threading.Event(), "decisao": None, "janela": None}
        p.update(tool=str(dados.get("tool"))[:200], input=dados["input"], session=str(dados.get("session") or "")[:200])
        p["claro"] = not visivel(descrever(p["tool"], p["input"]))[1]  # com texto disfarcado, sempre pergunta
        with self.trava:
            self.abertos[id_] = p
        if p["claro"] and self.cafe.esta_livre(p["session"], tipo(p["tool"])):
            self.encerrar(id_)
            return "allow"
        p["nome"] = p["cafe"] = self.cafe.ligar_pedido(*(str(dados.get(k) or "")[:200] for k in ("session", "agent", "key", "tool", "detail")), id_)
        if p["nome"] and not dados.get("agent"):
            p["nome"] = self.nome_de(str(dados.get("session"))) or p["nome"]
        try:
            while p["cafe"] and not p["fim"].wait(1):
                if desligou():
                    break
            return p["decisao"]
        finally:
            self.encerrar(id_)
            self.cafe.soltar_pedido(id_, bool(p["decisao"]))

    def encerrar(self, id_):
        """O pedido deixou de valer (respondido no terminal, por exemplo)."""
        with self.trava:
            p = self.abertos.pop(id_, None)
        if p:
            p["fim"].set()
            if p["janela"] and p["janela"].poll() is None:
                p["janela"].terminate()

    def mostrar(self, id_, realce=False):
        """Abre a janela nativa. A decisao vem do clique nela, nunca desta chamada."""
        with self.trava:
            p = self.abertos.get(id_)
            if not p:
                raise ErroJogo("este pedido já foi respondido")
            if p["janela"] and p["janela"].poll() is None:
                return
            p["realce"] = realce
            p["janela"] = subprocess.Popen([sys.executable, "-I", str(RAIZ / "decidir.py")], stdin=subprocess.PIPE,
                                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        threading.Thread(target=self._acompanhar, args=(p,), daemon=True).start()

    def _acompanhar(self, p):
        p["janela"].communicate(json.dumps({k: p[k] for k in ("nome", "tool", "input", "realce")}).encode())
        codigo = p["janela"].returncode
        d = {PERMITIR: "allow", SEMPRE: "allow" if p["claro"] else None, NEGAR: "deny"}.get(codigo)
        if not d or p["fim"].is_set():
            return
        atendidos = [p]
        if codigo == SEMPRE:
            self.cafe.liberar(p["session"], tipo(p["tool"]))
            with self.trava:  # outros pedidos iguais que ja esperavam nesta conversa
                atendidos += [o for o in self.abertos.values() if o is not p and o["claro"] and (o["session"], tipo(o["tool"])) == (p["session"], tipo(p["tool"]))]
        for o in atendidos:
            o["decisao"] = d
            o["fim"].set()


class Avisos:
    """Chama voce quando alguem fica com a mao levantada."""

    def __init__(self, cafe, mostrar, nome_de=lambda _: ""):
        self.cafe, self.mostrar, self.nome_de, self.avisados = cafe, mostrar, nome_de, set()

    def pulso(self):
        agora = time.time() * 1000
        espera = [a for a in self.cafe.retrato()["agentes"] if a["estado"] == "waiting"]
        novos = [a for a in espera if (a["id"], a["desde"]) not in self.avisados and agora - a["desde"] > ESPERA_AVISO * 1000]
        self.avisados &= {(a["id"], a["desde"]) for a in espera}
        if not novos:
            return
        self.avisados |= {(a["id"], a["desde"]) for a in novos}
        if not self.cafe.ajustes["avisos"]:
            return
        a = novos[0]
        if len(espera) > 1:
            self.mostrar("%d agentes precisam de você" % len(espera), ", ".join(sorted({self.nome_de(x["session"]) or x["projeto"] for x in espera})))
        else:
            self.mostrar("%s precisa de você" % (self.nome_de(a["session"]) or a["projeto"]), a["detalhe"] or a["ferramenta"] or "Esperando sua resposta")


class Servidor(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 128  # o padrao e 5: uma leva de hooks ao mesmo tempo seria recusada
    # No Windows, reutilizar endereco deixaria dois servidores na mesma porta.
    allow_reuse_address = os.name != "nt"

    def __init__(self, porta, cafe, transmissao, conversas=None):
        super().__init__(("127.0.0.1", porta), Rotas)
        self.cafe, self.transmissao, self.conversas = cafe, transmissao, conversas
        self.pedidos = Pedidos(cafe, conversas.nome) if conversas else Pedidos(cafe)
        self.mensagens = Mensagens(conversas, transmissao.publicar) if conversas else None
        p = self.server_address[1]
        self.hosts = {"127.0.0.1:%d" % p, "localhost:%d" % p}

    def handle_error(self, request, client_address):
        # Hook ou aba que fecha a conexao antes da resposta e normal.
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


class Rotas(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def _responder(self, codigo, corpo=b"", mime="application/json", extra=(), quadro="'none'"):
        self.send_response(codigo)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'self'; frame-ancestors " + quadro)
        for k, v in extra:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(corpo)

    def _json(self, dados, codigo=200):
        self._responder(codigo, json.dumps(dados, ensure_ascii=False).encode("utf-8", "replace"))

    def _erro(self, codigo, texto):
        self._json({"erro": texto}, codigo)

    def _permitido(self):
        """Barra outros sites (Origin) e DNS rebinding (Host)."""
        origem = self.headers.get("Origin")
        if self.headers.get("Host") not in self.server.hosts or (
                origem and origem.removeprefix("http://") not in self.server.hosts):
            self._erro(403, "origem não permitida")
            return False
        return True

    def do_GET(self):
        if not self._permitido():
            return
        url = urlsplit(self.path)
        if url.path == "/api/fluxo":
            return self._fluxo()
        if url.path.startswith("/api/"):
            return self._consultar(url.path[5:], {k: v[0] for k, v in parse_qs(url.query).items()})
        alvo = (WEB / (url.path.lstrip("/") or "index.html")).resolve()
        if not alvo.is_relative_to(WEB) or not alvo.is_file() or alvo.suffix not in MIME:
            return self._erro(404, "não encontrado")
        # So a vista de leitura pode aparecer dentro de outro painel, e so de um desta maquina.
        self._responder(200, alvo.read_bytes(), MIME[alvo.suffix], quadro="http://127.0.0.1:* http://localhost:*" if alvo.name == "castelo.html" else "'none'")

    def _consultar(self, rota, q):
        c = self.server.conversas
        try:
            if rota == "resumo":
                dias, custos = {d["dia"]: d for d in self.server.cafe.resumo()}, c.custos() if c else {}
                for k in sorted(custos)[-14:]:
                    dias.setdefault(k, {"dia": k, "tarefas": 0, "bits": 0, "graos": 0, "projetos": {}})
                return self._json([{**d, "custos": {p: round(v, 4) for p, v in custos.get(k, {}).items()}} for k, d in sorted(dias.items(), reverse=True)[:14]])
            if c and rota == "conversas":
                return self._json({**c.listar(), "ativas": self.server.mensagens.retrato()})
            if c and rota == "projeto":
                return self._json(c.do_projeto(q.get("nomes", "")[:500].split(",")))
            if c and rota == "buscar":
                return self._json(c.buscar(q.get("q", "")[:200]))
            if c and rota == "conversa":
                return self._json(c.ler(q.get("id", ""), 0 if q.get("tudo") else 200))
            if c and rota == "exportar":
                return self._responder(200, c.markdown(q.get("id", "")).encode("utf-8", "replace"), "text/markdown",
                                       [("Content-Disposition", 'attachment; filename="conversa.md"')])
        except LookupError as e:
            return self._erro(404, str(e))
        except OSError:
            return self._erro(500, "não foi possível ler a conversa")
        self._erro(404, "não encontrado")

    def _fluxo(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        fila = self.server.transmissao.entrar()
        try:
            inicial = json.dumps(self.server.cafe.retrato(), ensure_ascii=False)
            versao = str(self.server.transmissao.versao)
            self.wfile.write(("event: versao\ndata: \"%s\"\n\n" % versao).encode())
            self.wfile.write(("event: estado\ndata: %s\n\n" % inicial).encode())
            while not fila.cheia:
                try:
                    self.wfile.write(fila.get(timeout=15).encode())
                except queue.Empty:
                    self.wfile.write(b": vivo\n\n")
        except OSError:
            pass
        finally:
            self.server.transmissao.sair(fila)

    def _desligou(self):
        """O hook do outro lado encerrou?"""
        try:
            if select.select([self.connection], [], [], 0)[0]:
                return not self.connection.recv(1, socket.MSG_PEEK)
        except OSError:
            return True
        return False

    def do_POST(self):
        try:
            tamanho = int(self.headers.get("Content-Length", "0"))
            cabe = 0 < tamanho <= (LIMITE_PEDIDO if self.path == "/api/pedido" else LIMITE)
            # Ler antes de recusar: com dados por ler, o Windows derruba a conexao e a resposta se perde.
            corpo = self.rfile.read(tamanho) if cabe else b""
            if not self._permitido():
                return
            if not cabe:
                return self._erro(413, "tamanho inválido")
            if self.headers.get_content_type() != "application/json":
                return self._erro(415, "envie JSON")
            dados = json.loads(corpo)
            if not isinstance(dados, dict):
                raise ValueError("JSON inválido")
            if self.path == "/api/pedido":
                return self._json({"decisao": self.server.pedidos.receber(dados, self._desligou)})
            feito = self._agir(self.path, dados)
            if feito is False:
                return self._erro(404, "não encontrado")
            self._json(feito or {})
        except json.JSONDecodeError:
            self._erro(400, "JSON inválido")
        except TypeError:
            self._erro(400, "pedido inválido")
        except (ErroJogo, LookupError, ValueError) as e:
            self._erro(400, str(e))
        except ConnectionError:
            raise
        except OSError:
            self._erro(502, "não foi possível concluir agora")

    def _convidar(self, id_, projeto=None, app="claude"):
        c, cafe = self.server.conversas, self.server.cafe
        if projeto is None:
            projeto, app = c.quem(id_)
        cafe.convidar(id_, projeto, app)
        cafe.reencontrar([s for s in c.sessoes() if s["session"] == id_])

    def _agir(self, rota, d):
        cafe, c, id_ = self.server.cafe, self.server.conversas, str(d.get("id"))
        if rota == "/api/evento":
            cafe.com_hook.add(str(d.get("session"))[:200])
            # O que ja esta liberado nao levanta a mao. Se ainda assim precisar perguntar, /api/pedido levanta.
            if d.get("type") != "wait.start" or not cafe.esta_livre(str(d.get("session")), tipo(str(d.get("tool")))):
                cafe.evento(d)
        elif rota == "/api/comprar":
            return {"uid": cafe.comprar(id_)}
        elif rota == "/api/mover":
            cafe.mover(int(d.get("uid", 0)), str(d.get("cena") or ""), int(d.get("x", 0)), int(d.get("y", 0)), bool(d.get("virado")))
        elif rota == "/api/usar":
            cafe.usar(id_, bool(d.get("ligado")))
        elif rota == "/api/dispensar":
            cafe.dispensar(id_)
        elif rota == "/api/projeto":
            cafe.fixar_avatar(str(d.get("projeto")), str(d.get("avatar")))
        elif rota == "/api/responder":
            self.server.pedidos.mostrar(id_, bool(d.get("sempre")))
        elif rota == "/api/voltar-a-perguntar":
            cafe.voltar_a_perguntar(str(d.get("session")))
        elif rota == "/api/ajustes":
            self._ajustar(d)
        elif c and rota == "/api/organizar":
            ids = d.get("ids")
            if not isinstance(ids, list) or not isinstance(d.get("mudanca"), dict):
                raise ValueError("pedido inválido")
            c.organizar([str(i) for i in ids[:500]], d["mudanca"])
        elif c and rota == "/api/castelo":
            ids = d.get("ids")
            if not isinstance(ids, list):
                raise ValueError("pedido inválido")
            for i in [str(x) for x in ids[:500]]:
                self._convidar(i) if d.get("dentro") else cafe.desconvidar(i)
        elif c and rota == "/api/pasta":
            c.pasta(str(d.get("nome")), str(d.get("novo") or ""))
        elif c and rota == "/api/abrir":
            c.abrir(id_)
            if cafe.ajustes["escolher"]:  # abrir pelo castelo ja e escolher
                self._convidar(id_)
        elif c and rota == "/api/nova":
            caminho, novo = str(d.get("caminho")), str(uuid.uuid4()) if cafe.ajustes["escolher"] else None
            c.nova(caminho, novo)
            if novo:
                self._convidar(novo, nome_do_projeto(caminho))
        elif c and rota == "/api/mensagem":
            texto, m = str(d.get("texto") or ""), self.server.mensagens
            caminho = str(d.get("caminho") or "") or c.pasta_de(id_)
            novo = m.nova(caminho, texto) if d.get("caminho") else m.enviar(id_, texto, bool(d.get("copia")))
            if cafe.ajustes["escolher"]:
                self._convidar(novo, nome_do_projeto(caminho))
            return {"id": novo}
        elif c and rota == "/api/parar":
            self.server.mensagens.parar(id_)
        else:
            return False

    def _ajustar(self, d):
        cafe, muda = self.server.cafe, {k: bool(d[k]) for k in ("avisos", "aprovar", "escolher") if k in d}
        if "cidade" in d:
            cidade = str(d["cidade"]).strip()[:80]
            muda.update(meteo.achar(cidade) if cidade else {"cidade": "", "lat": None, "lon": None})
            cafe.clima_real = None
        cafe.ajustar(**muda)
        if "escolher" in muda and self.server.conversas:
            cafe.reencontrar(self.server.conversas.sessoes())
        if muda.get("cidade"):
            atualizar_clima(cafe)


def atualizar_clima(cafe):
    if cafe.ajustes["cidade"]:
        try:
            cafe.clima_real = meteo.agora(cafe.ajustes["lat"], cafe.ajustes["lon"])
            cafe.ajustar()
        except (OSError, ValueError, KeyError, TypeError):
            pass  # sem internet: mantem o ultimo clima conhecido


def marcar_tempo(cafe, avisos):
    n = 0
    while True:
        time.sleep(1)
        n += 1
        cafe.pulso()
        if avisos:
            avisos.pulso()
        if n % 5 == 0 and cafe.sujo:
            cafe.salvar()
        if n % 1800 == 2:
            threading.Thread(target=atualizar_clima, args=(cafe,), daemon=True).start()


def levar_atividade(cafe, conversas, vistos):
    """Codex e Antigravity nao avisam o castelo: a atividade vem dos arquivos deles."""
    cafe.sessoes_sem_hook(conversas.sessoes())
    for id_, projeto, app, trabalha, usos in conversas.outros():
        cafe.atividade(id_, projeto, app, trabalha, usos - vistos.get(id_, usos))  # o que ja existia nao rende
        vistos[id_] = usos


def acompanhar_conversas(conversas, cafe=None):
    vistos = {}
    while True:
        try:
            conversas.varrer()
            if cafe:
                levar_atividade(cafe, conversas, vistos)
        except Exception as e:  # um arquivo estranho nao pode derrubar o painel
            print("conversas:", e, file=sys.stderr)
        time.sleep(5)


def marcas(arquivos):
    r = {}
    for a in arquivos:
        try:
            r[a] = a.stat().st_mtime_ns
        except OSError:
            pass  # sumiu entre listar e ler
    return r


def esperar_mudanca(listar):
    """Bloqueia ate algo mudar e ficar 0,6 s quieto, para nao pegar edicao pela metade."""
    antes = marcas(listar())
    while True:
        time.sleep(0.5)
        agora = marcas(listar())
        if agora != antes:
            while True:
                time.sleep(0.6)
                depois = marcas(listar())
                if depois == agora:
                    return
                agora = depois


def fontes():
    return [*RAIZ.glob("*.py"), WEB / "catalogo.json"]


def vigiar_web(transmissao):
    while True:
        esperar_mudanca(lambda: [a for a in WEB.rglob("*.*") if a.name != "catalogo.json"])
        transmissao.versao = time.time_ns()
        transmissao.publicar("versao", str(transmissao.versao))


def supervisionar(argumentos):
    """Modo ao vivo: o cafe roda num processo filho, que sai e renasce quando o codigo muda."""
    abrir = True
    while True:
        filho = subprocess.Popen(
            [sys.executable, str(RAIZ / "servidor.py"), *argumentos, *([] if abrir else ["--sem-navegador"])],
            env={**os.environ, "BITCAFE_VIVO": "1"}, creationflags=0 if sys.stdout else getattr(subprocess, "CREATE_NO_WINDOW", 0))
        abrir = False
        try:
            codigo = filho.wait()
        except BaseException:
            filho.terminate()
            raise
        if codigo == 0 or codigo == 4:
            return  # fechado pela pessoa, ou ja havia um cafe aberto
        if codigo != REABRIR:
            print("O castelo parou com erro. Corrija o código para reabrir.", flush=True)
            esperar_mudanca(fontes)


def criar(porta, demo=False):
    catalogo = json.loads((WEB / "catalogo.json").read_text(encoding="utf-8"))
    t = Transmissao()
    cafe = Cafe(catalogo, str(RAIZ / "data" / ("demo.json" if demo else "progresso.json")), publicar=t.publicar)
    return Servidor(porta, cafe, t, Conversas(str(RAIZ / "data" / "organizacao.json"))), cafe


def main():
    p = argparse.ArgumentParser(description="BitHogwarts")
    p.add_argument("--porta", type=int, default=int(os.environ.get("BITCAFE_PORT", "4747")))
    p.add_argument("--demo", action="store_true", help="agentes simulados")
    p.add_argument("--sem-navegador", action="store_true")
    p.add_argument("--ao-vivo", action="store_true", help="recarrega quando o código muda")
    p.add_argument("--bandeja", action="store_true", help="ícone perto do relógio, com avisos")
    a = p.parse_args()
    if a.ao_vivo:
        try:
            supervisionar([x for x in sys.argv[1:] if x != "--ao-vivo"])
        except KeyboardInterrupt:
            pass
        return
    try:
        servidor, cafe = criar(a.porta, a.demo)
    except OSError:
        print("A porta %d já está em uso. O BitHogwarts já está aberto?" % a.porta, file=sys.stderr)
        sys.exit(4)
    if not a.demo:
        cafe.reencontrar(servidor.conversas.sessoes())
    url, codigo, bandeja, avisos = "http://127.0.0.1:%d" % a.porta, [0], None, None

    def fechar(c=0):
        codigo[0] = c
        threading.Thread(target=servidor.shutdown, daemon=True).start()

    if a.bandeja and os.name == "nt":
        from bandeja import Bandeja, icone
        arquivo = RAIZ / "data" / "bitcafe.ico"
        arquivo.parent.mkdir(exist_ok=True)
        icone(str(arquivo))
        bandeja = Bandeja(str(arquivo), lambda: webbrowser.open(url), fechar)
        avisos = Avisos(cafe, bandeja.avisar, servidor.conversas.nome)
    threading.Thread(target=marcar_tempo, args=(cafe, avisos), daemon=True).start()
    threading.Thread(target=acompanhar_conversas, args=(servidor.conversas, None if a.demo else cafe), daemon=True).start()
    if os.environ.get("BITCAFE_VIVO"):
        def vigiar_codigo():
            esperar_mudanca(fontes)
            while servidor.mensagens and servidor.mensagens.retrato():
                time.sleep(0.5)  # reabrir agora cortaria uma resposta do Claude no meio
            fechar(REABRIR)
        threading.Thread(target=vigiar_web, args=(servidor.transmissao,), daemon=True).start()
        threading.Thread(target=vigiar_codigo, daemon=True).start()
    if a.demo:
        from demo import simular
        threading.Thread(target=simular, args=(cafe,), daemon=True).start()
    print("BitHogwarts aberto em %s%s (Ctrl+C para fechar)" % (url, " [demo]" if a.demo else ""), flush=True)
    if not a.sem_navegador:
        webbrowser.open(url)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        cafe.salvar()
        if bandeja:
            bandeja.fechar()
    sys.exit(codigo[0])


if __name__ == "__main__":
    main()
