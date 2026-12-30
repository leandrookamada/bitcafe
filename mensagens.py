"""Envia mensagens para uma conversa do Claude Code e acompanha a resposta.

Usa o proprio comando claude, com as permissoes normais: o que precisar de aprovacao
levanta a mao no cafe. O texto vai pela entrada padrao, nunca pela linha de comando.
"""
import json
import os
import shutil
import subprocess
import threading
import time
import uuid

LIMITE_TEXTO = 40000
PAUSA = 0.15  # segundos entre dois avisos de texto para a pagina


class Mensagens:
    def __init__(self, conversas, publicar, extra=()):
        self.conversas, self.publicar, self.extra = conversas, publicar, list(extra)
        self.trava, self.ativas = threading.Lock(), {}

    def enviar(self, id_, texto, copia=False):
        """Continua uma conversa. Devolve o id em que a resposta vai chegar."""
        cwd = self.conversas.pasta_de(id_)
        if copia:
            novo = str(uuid.uuid4())
            self.conversas.marcar_copia(novo, id_)  # antes de comecar: o agente ja entra com o nome certo
            try:
                return self._iniciar(novo, texto, cwd, ["--resume", id_, "--fork-session", "--session-id", novo])
            except (OSError, ValueError):
                self.conversas.esquecer(novo)
                raise
        if id_ not in self.ativas and id_ in self.conversas.abertas():
            raise ValueError("esta conversa está aberta em outra janela. Continue por lá ou envie numa cópia")
        return self._iniciar(id_, texto, cwd, ["--resume", id_])

    def nova(self, caminho, texto):
        self.conversas.conhecida(caminho)
        novo = str(uuid.uuid4())
        return self._iniciar(novo, texto, caminho, ["--session-id", novo])

    def _iniciar(self, id_, texto, cwd, args):
        texto = texto.strip()
        if not texto:
            raise ValueError("escreva uma mensagem")
        if len(texto) > LIMITE_TEXTO:
            raise ValueError("a mensagem passa de %d letras" % LIMITE_TEXTO)
        exe = shutil.which("claude")
        if not exe:
            raise ValueError("o comando claude não foi encontrado")
        if not cwd or not os.path.isdir(cwd):
            raise ValueError("a pasta do projeto não existe mais")
        with self.trava:
            if id_ in self.ativas:
                raise ValueError("espere a resposta anterior terminar")
            v = self.ativas[id_] = {"id": id_, "pergunta": texto, "texto": "", "fazendo": "", "desde": int(time.time() * 1000), "parada": False}
        try:
            env = {k: x for k, x in os.environ.items() if not k.startswith(("CLAUDE", "BITCAFE_VIVO"))}
            v["processo"] = subprocess.Popen(
                [exe, "-p", *args, "--output-format", "stream-json", "--include-partial-messages", "--verbose", *self.extra],
                cwd=cwd, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except OSError:
            del self.ativas[id_]
            raise
        self._avisar(v, "enviada")
        threading.Thread(target=self._acompanhar, args=(v,), daemon=True).start()
        return id_

    def _avisar(self, v, estado, **mais):
        self.publicar("resposta", {"id": v["id"], "estado": estado, "texto": v["texto"], "fazendo": v["fazendo"], **mais})

    def _acompanhar(self, v):
        p, erros, fim, ultimo = v["processo"], [], None, 0
        lendo = threading.Thread(target=lambda: erros.append(p.stderr.read()), daemon=True)
        lendo.start()
        try:
            p.stdin.write(v["pergunta"].encode("utf-8", "replace"))
            p.stdin.close()
        except OSError:
            pass  # o motivo vem no fim, pelo codigo de saida
        for linha in p.stdout:
            try:
                d = json.loads(linha)
            except ValueError:
                continue
            if d.get("parent_tool_use_id"):
                continue  # conversa interna de um subagente
            if d.get("type") == "result":
                fim = d
            elif self._somar(v, d) and time.time() - ultimo > PAUSA:
                ultimo = time.time()
                self._avisar(v, "respondendo")
        codigo = p.wait()
        lendo.join(2)
        self.conversas.varrer()  # a pagina rele a conversa ja completa
        with self.trava:
            del self.ativas[v["id"]]
        if v["parada"]:
            self._avisar(v, "parada")
        elif fim and not fim.get("is_error") and not codigo:
            self._avisar(v, "pronta")
        else:
            motivo = str((fim or {}).get("result") or b"".join(erros).decode("utf-8", "replace").strip() or "o Claude encerrou sem responder")
            self._avisar(v, "erro", erro=motivo[-300:])

    def _somar(self, v, d):
        e = d.get("event") if d.get("type") == "stream_event" else None
        if not isinstance(e, dict):
            return False
        b, x = e.get("content_block") or {}, e.get("delta") or {}
        if e.get("type") == "content_block_start" and b.get("type") == "tool_use":
            v["fazendo"] = str(b.get("name") or "")
        elif e.get("type") == "content_block_start" and b.get("type") == "text":
            v["fazendo"], v["texto"] = "", v["texto"] + ("\n\n" if v["texto"] else "")
        elif x.get("type") == "text_delta":
            v["texto"] += str(x.get("text") or "")
        else:
            return False
        return True

    def parar(self, id_):
        with self.trava:
            v = self.ativas.get(id_)
            if not v or "processo" not in v:
                raise LookupError("não há resposta em andamento")
            v["parada"] = True
        if os.name == "nt":  # encerra tambem o que o Claude abriu
            subprocess.run(["taskkill", "/PID", str(v["processo"].pid), "/T", "/F"], capture_output=True,
                           creationflags=subprocess.CREATE_NO_WINDOW)
        else:
            v["processo"].terminate()

    def retrato(self):
        with self.trava:
            return [{k: v[k] for k in ("id", "pergunta", "texto", "fazendo", "desde")} for v in self.ativas.values()]
