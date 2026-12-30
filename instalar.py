"""Liga ou desliga os hooks do bitcafe no Claude Code.

  python instalar.py             so as sessoes abertas nesta pasta
  python instalar.py --global    todas as sessoes deste usuario
  python instalar.py --remover   desfaz (combine com --global se for o caso)
  python instalar.py --iniciar-com-windows            abre o cafe quando voce entra no Windows
  python instalar.py --iniciar-com-windows --remover  desfaz
"""
import argparse
import json
import shutil
import sys
import time
from pathlib import Path

HOOK = Path(__file__).resolve().parent / "hook.py"
EVENTOS = ["SessionStart", "SessionEnd", "UserPromptSubmit", "PreToolUse", "PostToolUse",
           "PostToolUseFailure", "PermissionRequest", "PermissionDenied", "Notification",
           "SubagentStart", "SubagentStop", "Stop", "StopFailure", "Interrupt"]
# Estes precisam terminar antes de o Claude Code seguir ou fechar.
SINCRONOS = {"SessionEnd", "Interrupt"}
AVISOS = "agent_needs_input|elicitation_dialog|elicitation_url_dialog|elicitation_complete|elicitation_response"


def nosso(h):
    return any(str(a).replace("\\", "/").endswith("bitcafe/hook.py") or str(a) == str(HOOK)
               for a in h.get("args", []))


def sem_bitcafe(cfg):
    hooks = {}
    for evento, grupos in cfg.get("hooks", {}).items():
        novos = []
        for g in grupos:
            restantes = [h for h in g.get("hooks", []) if not nosso(h)]
            if restantes or not g.get("hooks"):
                novos.append({**g, "hooks": restantes})
        if novos:
            hooks[evento] = novos
    cfg = {**cfg, "hooks": hooks}
    if not hooks:
        del cfg["hooks"]
    return cfg


def com_bitcafe(cfg):
    cfg = sem_bitcafe(cfg)
    hooks = cfg.setdefault("hooks", {})
    for evento in EVENTOS:
        h = {"type": "command", "command": sys.executable,
             "args": ["-I", "-S", str(HOOK)], "timeout": 5}
        if evento not in SINCRONOS:
            h["async"] = True
        grupo = {"hooks": [h]}
        if evento == "Notification":
            grupo["matcher"] = AVISOS
        hooks.setdefault(evento, []).append(grupo)
    # Segundo hook, em primeiro plano, que pode devolver a sua decisao.
    hooks["PermissionRequest"].append({"hooks": [{
        "type": "command", "command": sys.executable,
        "args": ["-I", "-S", str(HOOK), "decidir"], "timeout": 3600}]})
    return cfg


def gravar(alvo, muda):
    cfg = {}
    if alvo.exists():
        cfg = json.loads(alvo.read_text(encoding="utf-8-sig"))
        copia = alvo.with_name("%s.bitcafe-%s.bak" % (alvo.name, time.strftime("%Y%m%d-%H%M%S")))
        shutil.copy2(alvo, copia)
        print("Cópia de segurança:", copia)
    alvo.parent.mkdir(parents=True, exist_ok=True)
    alvo.write_text(json.dumps(muda(cfg), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def tem_bitcafe(alvo):
    if not alvo.exists():
        return False
    cfg = json.loads(alvo.read_text(encoding="utf-8-sig"))
    return sem_bitcafe(cfg) != cfg


def comando_inicio():
    py = Path(sys.executable).with_name("pythonw.exe")
    return '"%s" "%s" --ao-vivo --bandeja --sem-navegador' % (py, HOOK.parent / "servidor.py")


def iniciar_com_windows(remover, chave=r"Software\Microsoft\Windows\CurrentVersion\Run"):
    import winreg
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, chave) as k:
        if not remover:
            winreg.SetValueEx(k, "bitcafe", 0, winreg.REG_SZ, comando_inicio())
            return print("O BitHogwarts vai abrir junto com o Windows.")
        try:
            winreg.DeleteValue(k, "bitcafe")
        except FileNotFoundError:
            pass
        print("O BitHogwarts não abre mais junto com o Windows.")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--global", dest="todas", action="store_true")
    p.add_argument("--remover", action="store_true")
    p.add_argument("--iniciar-com-windows", action="store_true")
    a = p.parse_args()
    if a.iniciar_com_windows:
        return iniciar_com_windows(a.remover)
    geral = Path.home() / ".claude/settings.json"
    local = HOOK.parent / ".claude/settings.local.json"
    alvo, outro = (geral, local) if a.todas else (local, geral)
    if not a.remover and tem_bitcafe(outro):
        # Instalado nos dois lugares, cada evento contaria em dobro.
        if not a.todas:
            raise SystemExit("Os hooks já estão ligados em todas as sessões. Nada a fazer.")
        gravar(outro, sem_bitcafe)
        print("Hooks do BitHogwarts removidos de", outro, "para não contar em dobro")
    if a.remover and not tem_bitcafe(alvo):
        raise SystemExit("Não há hooks do BitHogwarts em %s." % alvo)
    gravar(alvo, sem_bitcafe if a.remover else com_bitcafe)
    print("Hooks do BitHogwarts", "removidos de" if a.remover else "instalados em", alvo)


if __name__ == "__main__":
    main()
