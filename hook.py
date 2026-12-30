"""Hook do Claude Code -> bitcafe.

  hook.py            avisa o cafe (em segundo plano)
  hook.py decidir    leva um pedido de permissao e espera a decisao tomada na janela
                     do bitcafe; o terminal continua mostrando o mesmo pedido

Le o evento no stdin, traduz para o formato generico do bitcafe e envia ao
servidor local. Sempre sai com 0 e so escreve no stdout quando voce decide pela janela:
assim nada entra no contexto do Claude (zero tokens) e, com o bitcafe desligado, nada
acontece.
"""
import json
import os
import socket
import sys
import zlib

# Ferramentas que, por si so, ja sao um pedido de resposta ao analista.
PERGUNTAS = {"AskUserQuestion", "ExitPlanMode"}
AVISOS_ESPERA = {"agent_needs_input", "elicitation_dialog", "elicitation_url_dialog"}
AVISOS_FIM = {"elicitation_complete", "elicitation_response"}

SIMPLES = {
    "SessionStart": "session.start",
    "SessionEnd": "session.end",
    "UserPromptSubmit": "turn.start",
    "Stop": "turn.end",
    "StopFailure": "turn.abort",
    "Interrupt": "turn.abort",
    "SubagentStart": "agent.start",
    "SubagentStop": "agent.end",
    "PermissionRequest": "wait.start",
    "PermissionDenied": "wait.end",
    "PreToolUse": "tool.start",
    "PostToolUse": "tool.end",
    "PostToolUseFailure": "tool.fail",
}


def _detalhe(tool, entrada):
    """Resumo curto. Nao envia comando, prompt nem conteudo de arquivo."""
    if tool == "AskUserQuestion":
        perguntas = entrada.get("questions") or []
        if perguntas and isinstance(perguntas[0], dict):
            return str(perguntas[0].get("question", ""))[:160]
        return ""
    if tool == "ExitPlanMode":
        return "Plano pronto para revisão"
    if entrada.get("description"):
        return str(entrada["description"])[:160]
    caminho = entrada.get("file_path") or entrada.get("notebook_path")
    if caminho:
        return str(caminho).replace("\\", "/").rsplit("/", 1)[-1][:160]
    return ""


def traduzir(h):
    """Evento do Claude Code -> evento generico, ou None se nao interessa."""
    nome = h.get("hook_event_name")
    tool = h.get("tool_name") or ""
    entrada = h.get("tool_input")
    if not isinstance(entrada, dict):
        entrada = {}
    tipo = SIMPLES.get(nome)
    detalhe = _detalhe(tool, entrada)
    chave = ""
    if tool in PERGUNTAS:
        # A resposta altera o tool_input, entao a chave e o nome da ferramenta.
        chave = tool
        if nome == "PreToolUse":
            tipo = "wait.start"
    elif tool:
        bruto = json.dumps(entrada, sort_keys=True).encode("utf-8", "replace")
        chave = "%s:%08x" % (tool, zlib.crc32(bruto))
    if nome == "Notification":
        aviso = h.get("notification_type")
        chave = "aviso"
        if aviso in AVISOS_ESPERA:
            tipo, detalhe = "wait.start", str(h.get("message") or "")[:160]
        elif aviso in AVISOS_FIM:
            tipo = "wait.end"
    if not tipo or not h.get("session_id"):
        return None
    cwd = str(h.get("cwd") or "").replace("\\", "/").rstrip("/")
    return {
        "source": "claude-code",
        "type": tipo,
        "session": str(h["session_id"]),
        "agent": str(h.get("agent_id") or ""),
        "kind": str(h.get("agent_type") or ""),
        "project": cwd.rsplit("/", 1)[-1],
        "tool": tool,
        "key": chave,
        "detail": detalhe,
    }


def enviar(evento, porta, rota="/api/evento", espera=0.5):
    corpo = json.dumps(evento).encode("utf-8")
    cabecalho = (
        "POST %s HTTP/1.0\r\nHost: 127.0.0.1:%d\r\n"
        "Content-Type: application/json\r\nContent-Length: %d\r\n\r\n" % (rota, porta, len(corpo))
    ).encode("ascii")
    with socket.create_connection(("127.0.0.1", porta), timeout=0.5) as s:
        s.settimeout(espera)
        s.sendall(cabecalho + corpo)
        if rota == "/api/evento":
            return s.recv(64)
        partes = []
        while True:
            b = s.recv(4096)
            if not b:
                return b"".join(partes)
            partes.append(b)


def decidir(h, porta):
    """Bloqueia ate a pessoa decidir na janela, o terminal responder ou o cafe fechar."""
    evento = traduzir(h)
    if not evento or evento["tool"] in PERGUNTAS:
        return None
    evento["input"] = h.get("tool_input")
    r = enviar(evento, porta, "/api/pedido", 3600).split(b"\r\n\r\n", 1)[1]
    d = json.loads(r).get("decisao")
    if d not in ("allow", "deny"):
        return None
    decisao = {"behavior": d}
    if d == "deny":
        decisao["message"] = "O usuário negou este pedido pelo BitHogwarts."
    return {"hookSpecificOutput": {"hookEventName": "PermissionRequest", "decision": decisao}}


def main():
    try:
        h = json.loads(sys.stdin.buffer.read().decode("utf-8", "replace"))
        porta = int(os.environ.get("BITCAFE_PORT", "4747"))
        if sys.argv[1:] == ["decidir"]:
            resposta = decidir(h, porta)
            if resposta:
                print(json.dumps(resposta))
            return
        evento = traduzir(h)
        if evento:
            enviar(evento, porta)
    except Exception:
        pass  # Um jogo nunca pode atrapalhar o trabalho do agente.


if __name__ == "__main__":
    main()
    sys.exit(0)
