"""Agentes simulados, para ver o cafe cheio sem gastar tokens."""
import random
import time

PROJETOS = ["portal-web", "api-pedidos", "relatorios", "infra", "bitcafe", "etl-vendas", "docs"]
SUBS = ["Explore", "Plan", "general-purpose", "code-reviewer"]
TRABALHO = [("Read", "main.py"), ("Edit", "rotas.ts"), ("Bash", "Rodar os testes"),
            ("Grep", ""), ("WebFetch", ""), ("Write", "README.md")]
PEDIDOS = [("Bash", "Instalar dependências do projeto"), ("AskUserQuestion", "Qual banco devo usar?"),
           ("ExitPlanMode", "Plano pronto para revisão"), ("Edit", "config.yaml")]


def simular(cafe, alvo=14):
    if cafe.bits == 0:
        cafe.bits, cafe.graos = 3000, 60
    n = 0
    sessoes = {}

    def ev(tipo, s, sub="", **k):
        cafe.evento({"type": tipo, "session": s, "agent": sub, "project": sessoes[s]["p"], **k})

    while True:
        total = sum(1 + len(s["subs"]) for s in sessoes.values())
        if total < alvo and (len(sessoes) < 4 or random.random() < 0.35) and len(sessoes) < 7:
            n += 1
            s = "demo-%d" % n
            sessoes[s] = {"p": PROJETOS[n % len(PROJETOS)], "subs": {}, "espera": {}}
            ev("session.start", s)
            ev("turn.start", s)
        elif total < alvo:
            s = random.choice(list(sessoes)[:3])
            n += 1
            sessoes[s]["subs"]["a%d" % n] = 1
            ev("agent.start", s, "a%d" % n, kind=random.choice(SUBS))
        for s, d in list(sessoes.items()):
            for sub in [""] + list(d["subs"]):
                if sub in d["espera"]:
                    if time.time() > d["espera"][sub][1]:
                        tool = d["espera"].pop(sub)[0]
                        ev("tool.end", s, sub, tool=tool, key=tool)
                    continue
                sorte = random.random()
                if sorte < 0.25:
                    tool, det = random.choice(TRABALHO)
                    ev("tool.start", s, sub, tool=tool, key="t", detail=det)
                    ev("tool.end", s, sub, tool=tool, key="t")
                elif sorte < 0.265:
                    tool, det = random.choice(PEDIDOS)
                    d["espera"][sub] = (tool, time.time() + random.uniform(10, 30))
                    ev("wait.start", s, sub, tool=tool, key=tool, detail=det)
                elif sorte < 0.275 and sub:
                    del d["subs"][sub]
                    ev("agent.end", s, sub)
                elif sorte < 0.285 and not sub:
                    ev("turn.end", s)
                elif sorte < 0.287 and not sub and not d["subs"]:
                    ev("session.end", s)
                    del sessoes[s]
                    break
        time.sleep(1)
