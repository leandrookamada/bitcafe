"""Indice das conversas do Claude Code, do Codex (GPT) e do Antigravity (Gemini) nesta maquina.

So le os arquivos desses aplicativos; nunca altera. Nomes, pastas, etiquetas, fixados e
arquivados ficam em data/organizacao.json, do proprio bitcafe.
"""
import json
import os
import re
import sqlite3
import subprocess
import shutil
import threading
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote, urlsplit

from jogo import gravar

UUID = re.compile(r"^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$")
QUEREMOS = ('"type":"user"', '"type":"assistant"', '"type":"custom-title"', '"type":"ai-title"', '"type":"cost-state"')
RUIDO = re.compile(r"<(system-reminder|local-command-caveat|local-command-stdout|command-message|command-args|task-notification)>.*?</\1>", re.S)
COMANDO = re.compile(r"<command-name>(.*?)</command-name>", re.S)

APPS = {"claude": "Claude", "gpt": "GPT", "gemini": "Gemini"}
SEM_GRAVAR = 10 * 60  # segundos


def longo(p):
    """Caminhos do Claude Code passam de 260 letras; o Windows exige o prefixo."""
    p = str(p)
    return "\\\\?\\" + os.path.abspath(p) if os.name == "nt" and not p.startswith("\\\\?\\") else p


def textos(d):
    """(texto, n. de ferramentas) de uma linha, sem lembretes internos nem resultados."""
    m = d.get("message")
    c = m.get("content") if isinstance(m, dict) else None
    if d.get("isMeta") or d.get("isSidechain") or d.get("isCompactSummary"):
        return "", 0
    partes, usos = [], 0
    for b in [{"type": "text", "text": c}] if isinstance(c, str) else c if isinstance(c, list) else []:
        if isinstance(b, dict) and b.get("type") == "text":
            partes.append(str(b.get("text") or ""))
        elif isinstance(b, dict) and b.get("type") == "tool_use":
            usos += 1
    t = RUIDO.sub("", COMANDO.sub(r"\1", "\n".join(partes))).strip()
    return t, usos


def segundos(iso):
    try:
        return datetime.fromisoformat(str(iso).replace("Z", "+00:00")).timestamp()
    except ValueError:
        return 0


def projeto(cwd):
    return re.split(r"[\\/]", cwd.rstrip("\\/"))[-1] or "sem projeto"


class Conversa:
    app = "claude"
    queremos = QUEREMOS
    vivo = False  # nos outros aplicativos, o arquivo diz se ha uma resposta em curso

    def __init__(self, id_, arquivo):
        self.id, self.arquivo, self.lido = id_, arquivo, 0
        self.dado = self.auto = self.primeira = self.cwd = self.ramo = self.origem = ""
        self.quando = self.custo = 0
        self.custos = {}  # dia -> US$
        self.mensagens = self.ferramentas = 0
        self.mexido = 0  # ultima gravacao do arquivo
        self.busca = []
        self.raiz = ""  # primeira mensagem do arquivo, para reconhecer copias

    def atualizar(self, tamanho):
        if tamanho < self.lido:  # arquivo reescrito
            self.__init__(self.id, self.arquivo)
        pasta = os.path.basename(os.path.dirname(self.arquivo))
        with open(self.arquivo, "rb") as f:
            f.seek(self.lido)
            for linha in f:
                if not linha.endswith(b"\n"):
                    break  # ainda sendo escrita
                self.lido += len(linha)
                t = linha.decode("utf-8", "replace")
                if any(q in t for q in self.queremos):
                    try:
                        self._linha(json.loads(t), pasta)
                    except (ValueError, AttributeError, TypeError):
                        pass

    def dito(self, d):
        """(de, texto, ferramentas, quando) de uma linha, ou None se nao e fala."""
        if d.get("type") not in ("user", "assistant"):
            return None
        return (d["type"], *textos(d), d.get("timestamp"))

    def _anotar(self, d):
        """Soma ao indice uma linha dos outros aplicativos."""
        f = self.dito(d)
        if not f:
            return
        de, texto, usos, quando = f
        self.ferramentas += usos
        if texto:
            self.quando = max(self.quando, segundos(quando))
            self.mensagens += 1
            self.busca.append(texto)
            if de == "user" and not self.primeira:
                self.primeira = texto[:160]

    def trabalhando(self):
        """Um arquivo parado ha muito tempo e resposta que caiu no meio, nao trabalho."""
        return self.vivo and time.time() - self.mexido < SEM_GRAVAR

    def _linha(self, d, pasta):
        tipo = d.get("type")
        if tipo == "custom-title":
            self.dado = str(d.get("customTitle") or "")
        elif tipo == "ai-title":
            self.auto = str(d.get("aiTitle") or "")
        elif tipo == "cost-state":
            total = float(d.get("totalCostUSD") or 0)
            gasto = total - self.custo if total >= self.custo else total  # recomecou do zero
            if gasto and self.quando:
                dia = time.strftime("%Y-%m-%d", time.localtime(self.quando))
                self.custos[dia] = self.custos.get(dia, 0) + gasto
            self.custo = total
        elif tipo in ("user", "assistant"):
            self.raiz = self.raiz or str(d.get("uuid") or "")
            cwd = d.get("cwd") or ""
            # Retomar so funciona na pasta em que a conversa nasceu.
            if cwd and (not self.cwd or re.sub(r"[^A-Za-z0-9]", "-", cwd) == pasta):
                self.cwd = cwd
            self.ramo = d.get("gitBranch") or self.ramo
            self.origem = d.get("entrypoint") or self.origem
            texto, _ = textos(d)
            if texto:
                self.quando = max(self.quando, segundos(d.get("timestamp")))
                self.mensagens += 1
                self.busca.append(texto)
                if tipo == "user" and not self.primeira and not texto.startswith("/"):
                    self.primeira = texto[:160]


class Codex(Conversa):
    """GPT, pelo aplicativo Codex ou pelo comando codex: ~/.codex/sessions."""
    app = "gpt"
    queremos = ('"type":"session_meta"', '"type":"item_completed"', '"type":"task_started"', '"type":"task_complete"', '"type":"turn_aborted"')
    USOS = ("CommandExecution", "McpToolCall", "FileChange", "Extension", "ImageView")

    def dito(self, d):
        p = d.get("payload") or {}
        i = p.get("item") if p.get("type") == "item_completed" else None
        if not isinstance(i, dict):
            return None
        if i.get("type") in self.USOS:
            return "assistant", "", 1, d.get("timestamp")
        if i.get("type") not in ("UserMessage", "AgentMessage"):
            return None
        texto = "\n".join(str(b.get("text") or "") for b in i.get("content") or [] if isinstance(b, dict) and str(b.get("type")).lower() == "text")
        return "user" if i["type"] == "UserMessage" else "assistant", texto.strip(), 0, d.get("timestamp")

    def _linha(self, d, pasta):
        p = d.get("payload") or {}
        if d.get("type") == "session_meta":
            self.cwd, self.origem = self.cwd or str(p.get("cwd") or ""), str(p.get("originator") or "")
        elif p.get("type") == "task_started":
            self.vivo = True
        elif p.get("type") in ("task_complete", "turn_aborted"):
            self.vivo = False
        else:
            self._anotar(d)


class Gemini(Conversa):
    """Gemini, pelo Antigravity ou pelo comando agy: ~/.gemini/antigravity*."""
    app = "gemini"
    queremos = ('"type":"USER_INPUT"', '"type":"PLANNER_RESPONSE"')
    PEDIDO = re.compile(r"<USER_REQUEST>(.*?)</USER_REQUEST>", re.S)

    def dito(self, d):
        if d.get("status") != "DONE":
            return None
        texto = str(d.get("content") or "")
        if d.get("type") == "USER_INPUT":
            return "user", "\n".join(self.PEDIDO.findall(texto) or [texto]).strip(), 0, d.get("created_at")
        if d.get("type") == "PLANNER_RESPONSE":
            return "assistant", texto.strip(), len(d.get("tool_calls") or []), d.get("created_at")
        return None

    def _linha(self, d, pasta):
        self._anotar(d)
        if d.get("status") == "DONE":  # resposta sem ferramenta encerra a vez dele
            self.vivo = d.get("type") == "USER_INPUT" or bool(d.get("tool_calls"))


def pasta_do_uri(uris):
    """Primeira pasta de uma lista JSON de enderecos file://."""
    try:
        u = json.loads(uris)[0]
    except (ValueError, IndexError, KeyError, TypeError):
        return ""
    p = unquote(urlsplit(str(u)).path)
    return p[1:].replace("/", "\\") if re.match(r"^/[A-Za-z]:", p) else p


class Conversas:
    def __init__(self, arquivo, raiz=None, codex=None, gemini=None):
        if raiz is None:  # as pastas de verdade; os testes passam as suas
            codex = codex or os.environ.get("CODEX_HOME") or Path.home() / ".codex"
            gemini = gemini or Path.home() / ".gemini"
        self.codex, self.gemini, self.resumos = codex and Path(codex), gemini and Path(gemini), {}
        casa = Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude")
        self.raiz, self.abertas_em = str(raiz or casa / "projects"), str(casa / "sessions")
        self.arquivo, self.trava = arquivo, threading.RLock()
        self.itens, self.pronto = {}, False
        self.copias, self.conferidas = {}, set()  # copia -> original, achadas pelo conteudo
        self.org = {"pastas": [], "conversas": {}}
        try:
            with open(arquivo, encoding="utf-8") as f:
                o = json.load(f)
            self.org = {"pastas": list(o["pastas"]), "conversas": dict(o["conversas"])}
        except FileNotFoundError:
            pass
        except (ValueError, KeyError, TypeError):
            os.replace(arquivo, "%s.corrompido-%d" % (arquivo, time.time()))

    # ---------- leitura ----------
    def _do_codex(self):
        if not self.codex:
            return
        nomes = {}
        try:
            for linha in (self.codex / "session_index.jsonl").read_text(encoding="utf-8", errors="replace").splitlines():
                try:
                    d = json.loads(linha)
                    nomes[d["id"]] = str(d.get("thread_name") or "")
                except (ValueError, KeyError, TypeError):
                    pass
        except OSError:
            pass
        for f in (self.codex / "sessions").glob("*/*/*/rollout-*.jsonl"):
            yield Codex, f.stem[-36:], str(f), nomes.get(f.stem[-36:], ""), ""

    def _do_gemini(self):
        for base in ("antigravity", "antigravity-cli") if self.gemini else ():
            resumos, banco = {}, self.gemini / base / "conversation_summaries.db"
            try:
                marca = banco.stat().st_mtime_ns
                if self.resumos.get(base, (0,))[0] != marca:
                    # immutable: le sem travar nem criar arquivos ao lado do banco do aplicativo
                    b = sqlite3.connect(banco.resolve().as_uri() + "?mode=ro&immutable=1", uri=True)
                    try:
                        l = b.execute("select conversation_id, title, workspace_uris from conversation_summaries").fetchall()
                    finally:
                        b.close()
                    self.resumos[base] = marca, {i: (t or "", pasta_do_uri(u)) for i, t, u in l}
            except (OSError, sqlite3.Error):
                pass  # sem o resumo, ficam a primeira mensagem e nenhum projeto
            resumos = self.resumos.get(base, (0, {}))[1]
            for f in (self.gemini / base / "brain").glob("*/.system_generated/logs/transcript_full.jsonl"):
                id_ = f.parents[2].name
                yield Gemini, id_, str(f), *resumos.get(id_, ("", ""))

    def _dos_outros(self):
        """Conversas dos outros aplicativos. Devolve os ids encontrados."""
        vistos = set()
        for achar in (self._do_codex, self._do_gemini):
            for classe, id_, caminho, titulo, cwd in achar():
                try:
                    if not UUID.match(id_):
                        continue
                    st = os.stat(longo(caminho))
                    vistos.add(id_)
                    with self.trava:
                        c = self.itens.get(id_)
                        if c is None or c.arquivo != longo(caminho):
                            c = self.itens[id_] = classe(id_, longo(caminho))
                        if c.lido != st.st_size:
                            c.atualizar(st.st_size)
                        c.mexido, c.auto, c.cwd = st.st_mtime, titulo or c.auto, cwd or c.cwd
                except OSError:
                    pass
        return vistos

    def varrer(self):
        vistos = self._dos_outros()
        try:
            pastas = [d.path for d in os.scandir(longo(self.raiz)) if d.is_dir()]
        except OSError:
            pastas = []
        for p in pastas:
            try:
                arquivos = [(f.name[:-6], f.path, f.stat().st_size) for f in os.scandir(p) if f.name.endswith(".jsonl")]
            except OSError:
                continue
            for id_, caminho, tamanho in arquivos:
                if not UUID.match(id_):
                    continue
                vistos.add(id_)
                with self.trava:
                    c = self.itens.get(id_)
                    if c is None or c.arquivo != caminho:
                        c = self.itens[id_] = Conversa(id_, caminho)
                    if c.lido != tamanho:
                        try:
                            c.atualizar(tamanho)
                        except OSError:
                            pass
        with self.trava:
            for id_ in set(self.itens) - vistos:
                del self.itens[id_]
            self.pronto = True
        self._parear()

    def _parear(self):
        """Liga copias feitas fora do cafe (ou antes desta versao): mesmo titulo e mesmas mensagens."""
        with self.trava:
            grupos = {}
            for c in self.itens.values():
                if c.dado and c.raiz and not self.org["conversas"].get(c.id, {}).get("copia_de"):
                    grupos.setdefault((c.cwd, c.dado), []).append(c)
        for l in grupos.values():
            for c in l:
                for o in l:
                    if c is o or len(l) < 2 or c.id in self.copias or o.id in self.copias or (c.id, o.id) in self.conferidas:
                        continue
                    try:
                        if os.stat(o.arquivo).st_ctime >= os.stat(c.arquivo).st_ctime:
                            continue
                        self.conferidas.add((c.id, o.id))
                        alvo = ('"uuid":"%s"' % c.raiz).encode()
                        with open(o.arquivo, "rb") as f:
                            if any(alvo in linha for linha in f):
                                self.copias[c.id] = o.id
                    except OSError:
                        pass

    def abertas(self):
        """Sessoes vivas agora (id -> estado)."""
        return {s["session"]: s["status"] for s in self.sessoes()}

    def sessoes(self):
        """O que o proprio Claude Code registra de cada sessao viva."""
        r = []
        try:
            for f in os.scandir(self.abertas_em):
                if f.name.endswith(".json"):
                    try:
                        d = json.loads(Path(f.path).read_text(encoding="utf-8"))
                        if vivo(int(d["pid"])):
                            quando = float(d.get("updatedAt") or d.get("startedAt") or 0) / 1000
                            r.append({"session": str(d["sessionId"]), "status": str(d.get("status") or ""), "project": projeto(str(d.get("cwd") or "")),
                                      "visto": quando, "desde": float(d.get("statusUpdatedAt") or 0) / 1000 or quando})
                    except (OSError, ValueError, KeyError, TypeError):
                        pass
        except OSError:
            pass
        return r

    def _publica(self, c, abertas):
        o = self.org["conversas"].get(c.id, {})
        return {
            "id": c.id, "app": c.app, "nome": self.nome(c.id), "titulo": o.get("titulo") or c.dado or c.auto or c.primeira or "Conversa sem título",
            "projeto": projeto(c.cwd), "caminho": c.cwd, "ramo": c.ramo,
            "quando": int(c.quando * 1000), "mensagens": c.mensagens, "custo": round(c.custo, 2), "origem": c.origem,
            "aberta": c.id in abertas or c.trabalhando(), "fixada": bool(o.get("fixada")), "arquivada": bool(o.get("arquivada")),
            "pasta": o.get("pasta", ""), "etiquetas": o.get("etiquetas", []), "copia_de": o.get("copia_de") or self.copias.get(c.id, ""),
        }

    def listar(self):
        abertas = self.abertas()
        with self.trava:
            l = [self._publica(c, abertas) for c in self.itens.values() if c.mensagens]
            l.sort(key=lambda x: -x["quando"])
            return {"pronto": self.pronto, "pastas": self.org["pastas"], "conversas": l}

    def custos(self):
        """Gasto por dia e projeto, em US$, como o Claude Code calcula."""
        r = {}
        with self.trava:
            for c in self.itens.values():
                for dia, v in c.custos.items():
                    p = r.setdefault(dia, {})
                    p[projeto(c.cwd)] = p.get(projeto(c.cwd), 0) + v
        return r

    def buscar(self, termo):
        palavras = termo.lower().split()
        achados = []
        if not palavras:
            return achados
        with self.trava:
            for c in self.itens.values():
                o = self.org["conversas"].get(c.id, {})
                titulo = " ".join([o.get("titulo", ""), c.dado, c.auto, c.cwd, " ".join(o.get("etiquetas", []))]).lower()
                trecho = ""
                if not all(p in titulo for p in palavras):
                    for t in reversed(c.busca):
                        b = t.lower()
                        if all(p in b for p in palavras):
                            i = max(0, b.find(palavras[0]) - 40)
                            trecho = ("…" if i else "") + " ".join(t[i:i + 140].split()) + "…"
                            break
                    else:
                        continue
                achados.append({"id": c.id, "trecho": trecho})
        return achados

    def _achar(self, id_):
        c = self.itens.get(id_)
        if not c:
            raise LookupError("conversa não encontrada")
        return c

    def ler(self, id_, limite=200):
        with self.trava:
            c = self._achar(id_)
            info = self._publica(c, self.abertas())
        l = []
        with open(c.arquivo, encoding="utf-8", errors="replace") as f:
            for linha in f:
                if not any(q in linha for q in c.queremos):
                    continue
                try:
                    d = json.loads(linha)
                except ValueError:
                    continue
                f_ = c.dito(d)
                if not f_:
                    continue
                de, texto, usos, quando = f_
                if usos and l and l[-1]["de"] == "assistant":
                    l[-1]["ferramentas"] += usos
                elif usos and not texto:
                    l.append({"de": "assistant", "texto": "", "quando": quando, "ferramentas": usos})
                if texto:
                    l.append({"de": de, "texto": texto, "quando": quando, "ferramentas": 0})
        return {**info, "total": len(l), "falas": l[-limite:] if limite else l}

    def markdown(self, id_):
        c = self.ler(id_, 0)
        p = ["# " + c["titulo"], "", "Projeto: %s" % c["projeto"], ""]
        for f in c["falas"]:
            if f["texto"]:
                p += ["## " + ("Você" if f["de"] == "user" else APPS[c["app"]]), "", f["texto"], ""]
        return "\n".join(p)

    # ---------- organizacao ----------
    def organizar(self, ids, mudanca):
        with self.trava:
            for id_ in ids:
                self._achar(id_)
            limpa = {}
            if "titulo" in mudanca:
                limpa["titulo"] = str(mudanca["titulo"]).strip()[:120]
            for k in ("fixada", "arquivada"):
                if k in mudanca:
                    limpa[k] = bool(mudanca[k])
            if "pasta" in mudanca:
                pasta = str(mudanca["pasta"]).strip()[:60]
                if pasta and pasta not in self.org["pastas"]:
                    self.org["pastas"] = sorted(self.org["pastas"] + [pasta], key=str.lower)
                limpa["pasta"] = pasta
            if "etiquetas" in mudanca:
                limpa["etiquetas"] = sorted({str(e).strip()[:30] for e in list(mudanca["etiquetas"])[:12] if str(e).strip()})
            for id_ in ids:
                o = {**self.org["conversas"].get(id_, {}), **limpa}
                self.org["conversas"][id_] = {k: v for k, v in o.items() if v}
            self._salvar()

    def pasta(self, nome, novo):
        """Renomeia a pasta; com novo vazio, desfaz a pasta e solta as conversas."""
        with self.trava:
            if nome not in self.org["pastas"]:
                raise LookupError("pasta não existe")
            novo = str(novo).strip()[:60]
            self.org["pastas"] = sorted({p for p in self.org["pastas"] if p != nome} | ({novo} if novo else set()), key=str.lower)
            for o in self.org["conversas"].values():
                if o.get("pasta") == nome:
                    o["pasta"] = novo
            self._salvar()

    def _salvar(self):
        os.makedirs(os.path.dirname(self.arquivo), exist_ok=True)
        gravar(self.arquivo, self.org)

    # ---------- abrir ----------
    def abrir(self, id_):
        with self.trava:
            c = self._achar(id_)
            cwd = c.cwd
        if id_ in self.abertas() or c.trabalhando():
            raise ValueError("esta conversa já está aberta em outra janela")
        if c.app == "gpt":
            return terminal(["resume", id_], cwd, "codex")
        if c.app == "gemini":  # conversas soltas do Antigravity nao tem pasta
            return terminal(["--conversation", id_], cwd or str(Path.home()), "agy")
        terminal(["--resume", id_], cwd)

    def quem(self, id_):
        """(projeto, aplicativo) de uma conversa."""
        with self.trava:
            c = self._achar(id_)
            return projeto(c.cwd), c.app

    def do_projeto(self, nomes):
        """Ids das conversas abertas em qualquer pasta com um desses nomes, ou dentro dela."""
        nomes = {n.strip().lower() for n in nomes if n.strip()}
        with self.trava:
            return [c.id for c in self.itens.values() if nomes & set(re.split(r"[\\/]", c.cwd.lower()))]

    def outros(self):
        """Atividade nos aplicativos que nao tem hook: (id, projeto, app, trabalhando, ferramentas)."""
        with self.trava:
            return [(c.id, projeto(c.cwd), c.app, c.trabalhando(), c.ferramentas) for c in self.itens.values() if c.app != "claude"]

    def nome(self, id_):
        """Nome dado pela pessoa, no cafe ou com /rename. Vazio se nunca renomeou."""
        with self.trava:
            c = self.itens.get(id_)
            return self.org["conversas"].get(id_, {}).get("titulo") or (("Cópia: " if id_ in self.copias else "") + c.dado if c and c.dado else "")

    def marcar_copia(self, novo, origem):
        """A copia herda o nome da original: sem outro nome, pareceria o mesmo agente em dobro."""
        with self.trava:
            c, o = self._achar(origem), self.org["conversas"]
            titulo = re.sub(r"^Cópia( \d+)?: ", "", self._publica(c, ())["titulo"])
            raiz = o.get(origem, {}).get("copia_de") or origem
            n = 1 + sum(x.get("copia_de") == raiz for x in o.values())
            o[novo] = {"titulo": ("Cópia%s: %s" % (" %d" % n if n > 1 else "", titulo))[:120], "copia_de": raiz}
            self._salvar()

    def esquecer(self, id_):
        with self.trava:
            if self.org["conversas"].pop(id_, None):
                self._salvar()

    def pasta_de(self, id_):
        with self.trava:
            c = self._achar(id_)
            if c.app != "claude":
                raise ValueError("pelo castelo só dá para escrever ao Claude. Abra esta conversa no terminal")
            return c.cwd

    def conhecida(self, caminho):
        with self.trava:
            if caminho not in {c.cwd for c in self.itens.values() if c.app == "claude"}:
                raise LookupError("projeto desconhecido")

    def nova(self, caminho, id_=None):
        self.conhecida(caminho)
        terminal(["--session-id", id_] if id_ else [], caminho)


def vivo(pid):
    if os.name != "nt":
        try:
            os.kill(pid, 0)
            return True
        except OSError:
            return False
    import ctypes
    k = ctypes.windll.kernel32
    k.OpenProcess.restype = ctypes.c_void_p
    h = k.OpenProcess(0x1000, False, pid)
    if not h:
        return False
    codigo = ctypes.c_ulong()
    k.GetExitCodeProcess(ctypes.c_void_p(h), ctypes.byref(codigo))
    k.CloseHandle(ctypes.c_void_p(h))
    return codigo.value == 259


def terminal(args, cwd, comando="claude"):
    exe = shutil.which(comando)
    if not exe:
        raise ValueError("o comando %s não foi encontrado" % comando)
    if not cwd or not os.path.isdir(cwd):
        raise ValueError("a pasta do projeto não existe mais")
    env = {k: v for k, v in os.environ.items() if not k.startswith(("CLAUDE", "BITCAFE_VIVO"))}
    subprocess.Popen([exe, *args], cwd=cwd, env=env, creationflags=getattr(subprocess, "CREATE_NEW_CONSOLE", 0))
