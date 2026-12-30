"""Regras do bitcafe: quem esta na cafeteria, em que estado, e a economia."""
import json
import os
import random
import threading
import time

# Economia. So trabalho concluido rende; falha e espera nao rendem.
BITS_FERRAMENTA = 2
BITS_TAREFA = 15
BITS_SUBAGENTE = 10
GRAOS_TAREFA = 1
SEGUNDOS_POR_BIT = 10

# Agentes que somem sem avisar (terminal fechado, queda) sao recolhidos.
SEM_SINAL_RENDER = 5 * 60
SEM_SINAL_TRABALHANDO = 30 * 60
SEM_SINAL_OCIOSO = 3 * 3600
SEM_SINAL_ESPERANDO = 12 * 3600
LAPIDE = 10 * 60
CORRIDA = 3  # hooks assincronos podem chegar fora de ordem por instantes

TIPOS = {
    "session.start", "session.end", "turn.start", "turn.end", "turn.abort",
    "agent.start", "agent.end", "tool.start", "tool.end", "tool.fail",
    "wait.start", "wait.end",
}
# Metas do dia e conquistas premiam tarefas concluidas e respostas suas, nunca volume
# de ferramentas ou de agentes, para nao incentivar gasto de tokens.
METAS = [
    {"id": "cinco", "nome": "Concluir 5 tarefas", "campo": "tarefas", "alvo": 5, "bits": 60, "graos": 0},
    {"id": "dez", "nome": "Concluir 10 tarefas", "campo": "tarefas", "alvo": 10, "bits": 100, "graos": 2},
    {"id": "rapidas", "nome": "Responder 3 pedidos em até 2 minutos", "campo": "rapidas", "alvo": 3, "bits": 40, "graos": 1},
]
CONQUISTAS = [
    {"id": "primeira", "nome": "Carta de Hogwarts", "como": "Concluir a primeira tarefa", "alvo": 1, "bits": 50, "graos": 0},
    {"id": "dia10", "nome": "Dia de N.O.M.s", "como": "Concluir 10 tarefas no mesmo dia", "alvo": 10, "item": "bandeirinhas"},
    {"id": "sequencia", "nome": "Expecto Patronum", "como": "Concluir tarefas em 5 dias diferentes", "alvo": 5, "item": "av_raposa"},
    {"id": "cem", "nome": "Taça das Casas", "como": "Concluir 100 tarefas", "alvo": 100, "item": "trofeu"},
    {"id": "quinhentas", "nome": "Herdeiro de Gryffindor", "como": "Concluir 500 tarefas", "alvo": 500, "item": "av_rei"},
    {"id": "atento", "nome": "Correio-coruja", "como": "Responder 25 pedidos em até 2 minutos", "alvo": 25, "bits": 0, "graos": 5},
    {"id": "projetos", "nome": "Vira-Tempo", "como": "Concluir tarefas em 5 projetos", "alvo": 5, "bits": 0, "graos": 5},
    {"id": "colecao", "nome": "Compras no Beco Diagonal", "como": "Ter 15 itens comprados na loja", "alvo": 15, "bits": 0, "graos": 8},
]
# A fama do cafe cresce com as tarefas concluidas: tarefas, nome, bits, graos.
NIVEIS = [
    (0, "Plataforma 9¾", 0, 0), (10, "Lago Negro", 60, 1), (30, "Seleção das Casas", 100, 2), (70, "Salão Comunal", 150, 3),
    (130, "Clube de Duelos", 220, 4), (220, "Copa de Quadribol", 300, 5), (350, "Armada de Dumbledore", 400, 7),
    (550, "Torneio Tribruxo", 550, 10), (800, "Ordem da Fênix", 800, 15),
]
RAPIDA = 120
TROCADOS = {"poledance": "chapeu_seletor"}  # peça que mudou de nome entre temas: a de cada jogo salvo continua no lugar
DIAS_GUARDADOS = 90
MAX_CONVIDADAS = 59  # um lugar para cada, com todos os andares
# Clima sorteado: chance de cada um e quantos minutos dura. Nunca repete em seguida.
CLIMAS = {"limpo": 34, "nublado": 20, "chuva": 22, "tempestade": 8, "neblina": 10, "neve": 6}
CLIMA_MINUTOS = (8, 45)
AJUSTES = {"avisos": True, "aprovar": True, "cidade": "", "lat": None, "lon": None, "escolher": False}

CATEGORIAS_UNICAS = {"piso", "parede", "mesa"}
CENAS = ("salao", "mezanino", "terraco")
MAX_MOVEIS = 200  # peças no total, para o castelo continuar leve


class ErroJogo(Exception):
    pass


class Agente:
    def __init__(self, id_, sessao, sub, nome, avatar, agora):
        self.id, self.sessao, self.sub = id_, sessao, sub
        self.nome, self.avatar = nome, avatar
        self.projeto, self.app = nome, "claude"
        self.espera_desde = agora
        self.estado = "idle"
        self.pronto = False
        self.ferramenta = self.detalhe = ""
        self.esperas = {}
        self.uteis = 0  # ferramentas concluidas na tarefa atual
        self.visto = self.desde = self.ultimo_bit = agora

    def mudar(self, estado, agora):
        if estado != self.estado:
            self.estado, self.desde, self.ultimo_bit = estado, agora, agora

    def publico(self):
        espera = next(iter(self.esperas.values()), None)
        return {
            "id": self.id, "session": self.sessao, "sub": self.sub, "nome": self.nome,
            "avatar": self.avatar, "estado": self.estado, "pronto": self.pronto,
            "ferramenta": espera["tool"] if espera else self.ferramenta,
            "detalhe": espera["detail"] if espera else self.detalhe,
            "desde": int(self.desde * 1000), "visto": int(self.visto * 1000), "projeto": self.projeto, "app": self.app,
            "pedido": next((v["pedido"] for v in self.esperas.values() if v.get("pedido")), None),
        }


def gravar(arquivo, dados):
    """Escreve ao lado e troca. O Windows recusa a troca enquanto outro programa le o arquivo: espera e insiste."""
    tmp = arquivo + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dados, f, indent=1, ensure_ascii=False)
    for espera in (.02, .05, .1, .2, .4, None):
        try:
            return os.replace(tmp, arquivo)
        except PermissionError:
            if espera is None:
                raise
            time.sleep(espera)


class Cafe:
    def __init__(self, catalogo, arquivo, relogio=time.time, publicar=None):
        self.itens = {i["id"]: i for i in catalogo}
        self.arquivo, self.relogio = arquivo, relogio
        self.publicar = publicar or (lambda tipo, dados: None)
        self.trava = threading.RLock()
        self.agentes = {}
        self.lapides = {}
        self.sujo = False
        self.clima_real, self.clima, self.clima_ate = None, None, 0
        self._sortear_clima()
        self.ao_soltar = lambda pedido: None  # pedido de permissao que deixou de valer
        self.liberados = {}  # sessao -> tipos que voce mandou sempre permitir; so na memoria, nunca no arquivo
        self._carregar()
        for id_ in self.convidadas:
            self._sentar(id_)

    # ---------- progresso salvo ----------
    def _carregar(self):
        gratis = [i for i in self.itens.values() if not i["bits"] and not i["graos"] and not i.get("conquista")]
        self.bits = self.graos = self.tarefas = 0
        self.comprados = {i["id"] for i in gratis}
        self.em_uso = {i["id"] for i in gratis}
        self.moveis, self.proximo = [], 1  # cada peça comprada, com o lugar dela
        self.nivel, leu = 1, False
        self.com_hook, self.sem_hook = set(), set()  # como cada sessao do Claude Code chega ate aqui
        self.convidadas = {}  # conversas que voce escolheu: ficam no castelo ate voce tirar
        self.dias, self.conquistas, self.projetos, self.ajustes = {}, [], {}, dict(AJUSTES)
        try:
            with open(self.arquivo, encoding="utf-8") as f:
                s = json.load(f)
            self.bits, self.graos = int(s["bits"]), int(s["graos"])
            self.tarefas = int(s.get("tarefas", 0))
            self.comprados |= {i for i in s["comprados"] if i in self.itens}
            self.em_uso = {i for i in s["em_uso"] if i in self.comprados}
            # personagem que passou a ser gratuito depois deste jogo salvo ja entra em cena
            self.em_uso |= {i["id"] for i in gratis if i["cat"] == "avatar" and i["id"] not in s["comprados"]}
            self._ler_moveis(s.get("moveis"), s.get("versao", 1))
            self.nivel, leu = int(s.get("nivel", 1)), True
            self.dias = dict(s.get("dias", {}))
            self.conquistas = [c for c in s.get("conquistas", []) if isinstance(c, str)]
            self.projetos = {p: a for p, a in s.get("projetos", {}).items() if a in self.comprados}
            self.ajustes.update({k: v for k, v in s.get("ajustes", {}).items() if k in AJUSTES})
            self.convidadas = {str(i): {"projeto": str(c["projeto"]), "app": str(c["app"])} for i, c in s.get("convidadas", {}).items()}
        except FileNotFoundError:
            pass
        except (ValueError, KeyError, TypeError):
            # Preserva o arquivo ruim em vez de sobrescrever o progresso.
            os.replace(self.arquivo, "%s.corrompido-%d" % (self.arquivo, time.time()))
        if not leu:
            self.moveis, self.proximo = [], 1
            self._mesas()

    def _mesas(self):
        """As mesas de fábrica, que agora também são peças: movem, guardam e podem ser compradas."""
        for i in self.itens.values():
            if i.get("inicial"):
                self._entregar(i, True)
            if i["id"] in self.comprados:
                for id_, x, y in i.get("mobilia", ()):
                    if self.itens[id_].get("inicial"):
                        self._peca(id_, i["id"], x, y)

    def _ler_moveis(self, salvos, versao):
        if salvos is None:  # antes cada compra valia pelo conjunto: entrega todas as peças
            usados = set(self.em_uso)  # _entregar recalcula em_uso a cada item
            for id_ in sorted(self.comprados):
                self._entregar(self.itens[id_], id_ in usados)
            for i in self.itens.values():
                if i.get("inicial") and i["id"] not in self.comprados:
                    self._entregar(i, True)
            return
        for m in salvos:
            m = {**m, "id": TROCADOS.get(m["id"], m["id"])}
            if self.itens.get(m["id"], {}).get("unidade"):
                self.moveis.append({"uid": int(m["uid"]), "id": m["id"], "cena": m["cena"] if m["cena"] in CENAS else "",
                                    "x": int(m["x"]), "y": int(m["y"]), "virado": bool(m["virado"])})
        self.proximo = max((m["uid"] for m in self.moveis), default=0) + 1
        if versao < 3:  # a porta do fundo ocupou o lugar da estante de troféus
            for m in self.moveis:
                if m["id"] == "trofeu" and m["cena"] == "salao" and abs(m["x"] - 796) < 50 and m["y"] < 176:
                    m["x"], m["y"] = 916, 150
        if versao < 2:
            self._mesas()
        elif versao < 3 and "chapeu_seletor" in self.itens:  # chegou depois das mesas
            self._entregar(self.itens["chapeu_seletor"], True)
        self._sincronizar()

    def _entregar(self, item, colocar):
        """Conjunto completo, nos lugares de fábrica (conquistas e compras antigas)."""
        for x, y in item["lugares"] if item.get("unidade") else ():
            self._peca(item["id"], "salao" if colocar else "", x, y)
        for id_, x, y in item.get("mobilia", ()):  # andar novo ja vem mobiliado
            self._peca(id_, item["id"], x, y)
        self._sincronizar()

    def _peca(self, id_, cena="", x=0, y=0):
        self.moveis.append({"uid": self.proximo, "id": id_, "cena": cena, "x": x, "y": y, "virado": False})
        self.proximo += 1
        return self.proximo - 1

    def _sincronizar(self):
        """Movel esta em uso quando pelo menos uma peça esta colocada."""
        self.em_uso = {i for i in self.em_uso if not self.itens[i].get("unidade")} | {m["id"] for m in self.moveis if m["cena"]}

    def salvar(self):
        with self.trava:
            os.makedirs(os.path.dirname(self.arquivo), exist_ok=True)
            gravar(self.arquivo, {
                "bits": self.bits, "graos": self.graos, "tarefas": self.tarefas,
                "comprados": sorted(self.comprados), "em_uso": sorted(self.em_uso),
                "dias": dict(sorted(self.dias.items())[-DIAS_GUARDADOS:]), "conquistas": self.conquistas,
                "projetos": self.projetos, "ajustes": self.ajustes, "moveis": self.moveis,
                "nivel": self.nivel, "versao": 3, "convidadas": self.convidadas,
            })
            self.sujo = False

    # ---------- visao ----------
    def retrato(self):
        with self.trava:
            return {
                "agentes": [a.publico() for a in self.agentes.values()],
                "bits": self.bits, "graos": self.graos, "tarefas": self.tarefas,
                "comprados": sorted(self.comprados), "em_uso": sorted(self.em_uso),
                "moveis": [dict(m) for m in self.moveis],
                "metas": [{**m, "tem": min(m["alvo"], self._hoje()[m["campo"]])} for m in METAS],
                "conquistas": [{**c, "tem": min(c["alvo"], self._progresso(c["id"])), "feita": c["id"] in self.conquistas} for c in CONQUISTAS],
                "projetos": self.projetos, "ajustes": {k: self.ajustes[k] for k in ("avisos", "aprovar", "cidade", "escolher")}, "convidadas": sorted(self.convidadas),
                "clima": self.clima_real or self.clima, "nivel": self._fama(),
                "liberados": {s: sorted(t) for s, t in self.liberados.items()},
            }

    # ---------- dias, metas e conquistas ----------
    def _hoje(self):
        chave = time.strftime("%Y-%m-%d", time.localtime(self.relogio()))
        return self.dias.setdefault(chave, {"tarefas": 0, "bits": 0, "graos": 0, "rapidas": 0, "metas": [], "projetos": {}})

    def _fama(self):
        n = sum(self.tarefas >= t for t, *_ in NIVEIS)
        return {"n": n, "nome": NIVEIS[n - 1][1], "tem": self.tarefas, "de": NIVEIS[n - 1][0], "ate": NIVEIS[n][0] if n < len(NIVEIS) else None,
                "depois": NIVEIS[n][1] if n < len(NIVEIS) else ""}

    def _projeto(self, nome):
        return self._hoje()["projetos"].setdefault(nome, {"tarefas": 0, "espera": 0, "pedidos": 0})

    def _progresso(self, id_):
        dias = self.dias.values()
        if id_ == "dia10":
            return max((d["tarefas"] for d in dias), default=0)
        if id_ == "sequencia":
            return sum(d["tarefas"] > 0 for d in dias)
        if id_ == "atento":
            return sum(d["rapidas"] for d in dias)
        if id_ == "projetos":
            return len({p for d in dias for p, v in d["projetos"].items() if v["tarefas"]})
        if id_ == "colecao":
            return sum(bool(self.itens[i]["bits"]) for i in self.comprados)
        return self.tarefas

    def _tarefa(self, a, bits):
        self.tarefas += 1
        self._hoje()["tarefas"] += 1
        self._projeto(a.projeto)["tarefas"] += 1
        self._ganhar(a, bits, GRAOS_TAREFA)
        self._premiar()

    def _espera_acabou(self, a, agora, respondida):
        p, durou = self._projeto(a.projeto), agora - a.espera_desde
        p["espera"] += round(durou)
        p["pedidos"] += 1
        if respondida and durou <= RAPIDA:
            self._hoje()["rapidas"] += 1
        self.sujo = True
        self._premiar()

    def _premiar(self):
        hoje = self._hoje()
        for m in METAS:
            if m["id"] not in hoje["metas"] and hoje[m["campo"]] >= m["alvo"]:
                hoje["metas"].append(m["id"])
                self._creditar(m["bits"], m["graos"])
                self.publicar("premio", {"titulo": "Meta do dia", "nome": m["nome"], "bits": m["bits"], "graos": m["graos"]})
        for c in CONQUISTAS:
            if c["id"] in self.conquistas or self._progresso(c["id"]) < c["alvo"]:
                continue
            self.conquistas.append(c["id"])
            item = self.itens.get(c.get("item"))
            if item:
                self.comprados.add(item["id"])
                self._entregar(item, True) if item.get("unidade") else self.em_uso.add(item["id"])
            self._creditar(c.get("bits", 0), c.get("graos", 0))
            self.publicar("premio", {"titulo": "Conquista", "nome": c["nome"], "bits": c.get("bits", 0),
                                     "graos": c.get("graos", 0), "item": item["nome"] if item else ""})

        fama = self._fama()
        if fama["n"] > self.nivel:
            ganhos = NIVEIS[self.nivel:fama["n"]]
            bits, graos = sum(g[2] for g in ganhos), sum(g[3] for g in ganhos)
            self.nivel = fama["n"]
            self._creditar(bits, graos)
            self.publicar("premio", {"titulo": "O castelo subiu de nível", "nome": fama["nome"], "bits": bits, "graos": graos})

    def _creditar(self, bits, graos):
        self.bits += bits
        self.graos += graos
        self._hoje()["bits"] += bits
        self._hoje()["graos"] += graos
        self.sujo = True

    def resumo(self):
        with self.trava:
            self._hoje()
            return [{"dia": k, **v} for k, v in sorted(self.dias.items(), reverse=True)[:14]]

    def ajustar(self, **k):
        with self.trava:
            self.ajustes.update({c: v for c, v in k.items() if c in AJUSTES})
            if not self.ajustes["aprovar"]:
                self.liberados.clear()
            for a in list(self.agentes.values()):
                if a.id in self.agentes and not self.aceita(a.sessao):
                    self._remover(a.id, self.relogio(), False)  # sem lapide: volta se voce mudar de ideia
            self.salvar()
            self._avisar()

    def fixar_avatar(self, projeto, avatar):
        with self.trava:
            if projeto not in self.projetos:
                raise ErroJogo("projeto desconhecido")
            if avatar not in self.comprados or self.itens[avatar]["cat"] != "avatar":
                raise ErroJogo("você ainda não tem este avatar")
            self.projetos[projeto] = avatar
            for a in self.agentes.values():
                if not a.sub and a.projeto == projeto:
                    a.avatar = avatar
            self.salvar()
            self._avisar()

    def _avisar(self):
        self.publicar("estado", self.retrato())

    def _ganhar(self, agente, bits, graos=0):
        self._creditar(bits, graos)
        self.publicar("ganho", {"id": agente.id, "bits": bits, "graos": graos})

    # ---------- agentes ----------
    def _avatar(self):
        ativos = sorted(i for i in self.em_uso if self.itens[i]["cat"] == "avatar")
        usados = [a.avatar for a in self.agentes.values()]
        menor = min(usados.count(i) for i in ativos)
        return random.choice([i for i in ativos if usados.count(i) == menor])

    def _obter(self, ev, agora):
        """Devolve o agente do evento; cria se o cafe abriu depois dele."""
        s, sub = ev["session"], ev["agent"]
        id_ = "%s/%s" % (s, sub) if sub else s
        abre = ev["type"] in ("session.start", "agent.start", "turn.start")
        if abre:
            self.lapides.pop(id_, None)
        elif self.lapides.get(id_, 0) > agora or self.lapides.get(s, 0) > agora:
            return None  # evento atrasado de quem ja saiu
        a = self.agentes.get(id_)
        if a is None:
            nome = (ev["kind"] or "subagente") if sub else (ev["project"] or "sessão")
            a = self.agentes[id_] = Agente(id_, s, bool(sub), nome, self._avatar(), agora)
            if sub:  # conta para o projeto de quem o criou
                a.projeto = self.agentes[s].projeto if s in self.agentes else (ev["project"] or nome)
            else:  # cada projeto tem sempre a mesma cara
                if nome not in self.projetos and len(self.projetos) < 300:
                    self.projetos[nome] = a.avatar
                    self.sujo = True
                a.avatar = self.projetos.get(nome, a.avatar)
        a.visto = agora
        if sub and s in self.agentes:
            self.agentes[s].visto = agora
        return a

    # ---------- quem entra ----------
    def aceita(self, sessao):
        """Com "só as que eu escolher", o resto trabalha fora do castelo, sem aparecer nem render."""
        with self.trava:
            return not self.ajustes["escolher"] or sessao in self.convidadas

    def _sentar(self, id_):
        c = self.convidadas[id_]
        a = self._obter({"type": "session.start", "session": id_, "agent": "", "kind": "", "project": c["projeto"]}, self.relogio())
        a.app = c["app"]

    def convidar(self, id_, projeto, app="claude"):
        with self.trava:
            if id_ not in self.convidadas and len(self.convidadas) >= MAX_CONVIDADAS:
                raise ErroJogo("o castelo já está cheio. Tire uma conversa antes")
            self.convidadas[id_] = {"projeto": projeto, "app": app}
            self._sentar(id_)
            self.salvar()
            self._avisar()

    def desconvidar(self, id_):
        with self.trava:
            if self.convidadas.pop(id_, None):
                self._remover(id_, self.relogio(), False)
                self.salvar()
                self._avisar()

    def atividade(self, id_, projeto, app, trabalha, usos):
        """Sinal de um aplicativo sem hook, lido do arquivo da conversa."""
        with self.trava:
            a = self.agentes.get(id_)
            if not self.aceita(id_) or not (trabalha or usos or a and a.estado == "working"):
                return
            ev = {"session": id_, "project": projeto}
            if not a or a.estado != "working":
                self.evento({**ev, "type": "turn.start"})
                a = self.agentes.get(id_)
                if not a:
                    return  # voce acabou de tirar do castelo
                a.app = app
            a.visto = self.relogio()
            for _ in range(min(usos, 20)):
                self.evento({**ev, "type": "tool.end"})
            if not trabalha:
                self.evento({**ev, "type": "turn.end"})
            self._avisar()

    def sessoes_sem_hook(self, sessoes):
        """Sem os hooks instalados, o estado vem do registro que o Claude Code mantem de cada sessao viva."""
        with self.trava:
            agora = self.relogio()
            vivas = {s["session"]: s for s in sessoes if s["session"] not in self.com_hook}
            for id_ in self.sem_hook - set(vivas) - self.com_hook:  # terminal fechado
                if id_ in self.agentes:
                    self.evento({"type": "session.end", "session": id_})
            for id_, s in vivas.items():
                if not self.aceita(id_) or self.lapides.get(id_, 0) > agora:
                    continue
                novo = "working" if s["status"] == "busy" else "waiting" if "wait" in s["status"] else "idle"
                a = self.agentes.get(id_)
                if not a:
                    if novo != "idle" or agora - s["visto"] <= SEM_SINAL_OCIOSO:
                        self.reencontrar([s])
                elif novo == "working":
                    if a.estado != novo:
                        self.evento({"type": "turn.start", "session": id_, "project": s["project"]})
                    a.visto = agora
                elif a.estado != novo:
                    if novo == "idle":
                        self.evento({"type": "turn.end", "session": id_, "project": s["project"]})
                    else:
                        self.evento({"type": "wait.start", "session": id_, "project": s["project"], "key": "aviso", "detail": "Responda na janela da conversa"})
            self.sem_hook = set(vivas)

    def reencontrar(self, sessoes):
        """Ao abrir, senta quem ja estava com uma sessao aberta, sem esperar o proximo evento."""
        with self.trava:
            agora = self.relogio()
            for s in sessoes:
                trabalha, espera = s["status"] == "busy", "wait" in s["status"]
                convidada = s["session"] in self.convidadas
                if not self.aceita(s["session"]) or (s["session"] in self.agentes and not convidada) or (not convidada and not trabalha and agora - s["visto"] > SEM_SINAL_OCIOSO):
                    continue
                a = self._obter({"type": "session.start", "session": s["session"], "agent": "", "kind": "", "project": s["project"]}, agora)
                if espera:
                    a.esperas["aviso"] = {"tool": "", "detail": "Responda na janela da conversa", "em": agora, "pedido": None}
                    a.espera_desde = min(agora, s["desde"])
                a.mudar("working" if trabalha else "waiting" if espera else "idle", agora)
                a.desde = min(agora, s["desde"])
                a.visto = agora if trabalha else s["visto"]
            self._avisar()

    def _remover(self, id_, agora, lapide=True):
        a = self.agentes.pop(id_, None)
        if a is None:
            return
        if lapide:
            self.lapides[id_] = agora + LAPIDE
        self._soltar(a, list(a.esperas))
        if not a.sub:
            for outro in [x.id for x in self.agentes.values() if x.sessao == a.sessao]:
                self._remover(outro, agora, lapide)

    def evento(self, bruto):
        ev = {c: str(bruto.get(c) or "")[:200] for c in
              ("type", "session", "agent", "kind", "project", "tool", "key", "detail")}
        if ev["type"] not in TIPOS or not ev["session"]:
            raise ErroJogo("evento inválido")
        with self.trava:
            if not self.aceita(ev["session"]):
                return
            agora = self.relogio()
            tipo = ev["type"]
            id_ = "%s/%s" % (ev["session"], ev["agent"]) if ev["agent"] else ev["session"]
            if tipo == "session.end" and id_ in self.convidadas and id_ in self.agentes:
                self._remover(id_, agora, False)  # leva os subagentes; quem voce escolheu volta a sentar
                self._sentar(id_)
                return self._avisar()
            if tipo in ("session.end", "agent.end"):
                a = self.agentes.get(id_)
                if a and a.sub and a.uteis:
                    self._tarefa(a, BITS_SUBAGENTE)
                if a:
                    self._remover(id_, agora)
                    self._avisar()
                return
            a = self._obter(ev, agora)
            if a:
                self._aplicar(a, ev, agora)
                self._avisar()

    def _soltar(self, a, chaves):
        for k in chaves:
            e = a.esperas.pop(k, None)
            if e and e.get("pedido"):
                self.ao_soltar(e["pedido"])

    def ligar_pedido(self, sessao, agente, chave, tool, detalhe, pedido):
        """Associa a janela de decisao a mao levantada (cria a espera se chegou antes)."""
        with self.trava:
            ev = {"type": "wait.start", "session": sessao, "agent": agente, "key": chave, "tool": tool, "detail": detalhe}
            self.evento(ev)
            a = self.agentes.get("%s/%s" % (sessao, agente) if agente else sessao)
            if not a or chave not in a.esperas:
                return None
            a.esperas[chave]["pedido"] = pedido
            self._avisar()
            return a.nome

    def liberar(self, sessao, tipo):
        """So chamado depois do clique na janela de decisao. Nenhuma rota chega aqui."""
        with self.trava:
            self.liberados.setdefault(sessao, set()).add(tipo)
            self._avisar()

    def esta_livre(self, sessao, tipo):
        with self.trava:
            return self.ajustes["aprovar"] and tipo in self.liberados.get(sessao, ())

    def voltar_a_perguntar(self, sessao):
        with self.trava:
            if self.liberados.pop(sessao, None):
                self._avisar()

    def soltar_pedido(self, pedido, decidido=False):
        with self.trava:
            for a in self.agentes.values():
                for k, e in list(a.esperas.items()):
                    if e.get("pedido") == pedido:
                        if decidido:
                            self.evento({"type": "wait.end", "session": a.sessao, "agent": a.id[len(a.sessao) + 1:], "key": k})
                        else:
                            e["pedido"] = None
                            self._avisar()
                        return

    def _aplicar(self, a, ev, agora):
        tipo, chave, esperava = ev["type"], ev["key"], bool(a.esperas)
        self._mudar(a, ev, tipo, chave, agora)
        if a.esperas and not esperava:
            a.espera_desde = agora
        elif esperava and not a.esperas:
            self._espera_acabou(a, agora, tipo != "turn.abort")

    def _mudar(self, a, ev, tipo, chave, agora):
        if tipo == "session.start":
            return  # tambem dispara ao compactar: nao muda quem ja trabalha
        if tipo in ("turn.start", "agent.start"):
            self._soltar(a, list(a.esperas))
            a.uteis, a.pronto = 0, False
            a.ferramenta = a.detalhe = ""
            a.mudar("working", agora)
            return
        if tipo in ("turn.end", "turn.abort"):
            self._soltar(a, list(a.esperas))
            if tipo == "turn.end" and a.uteis:
                self._tarefa(a, BITS_TAREFA)
            a.pronto = tipo == "turn.end"
            a.uteis = 0
            a.ferramenta = a.detalhe = ""
            a.mudar("idle", agora)
            return
        if tipo == "wait.start":
            antes = a.esperas.get(chave, {})  # evento e pedido chegam por caminhos diferentes
            a.esperas[chave] = {"tool": ev["tool"], "detail": ev["detail"], "em": antes.get("em", agora), "pedido": antes.get("pedido")}
        elif tipo == "tool.start":
            a.ferramenta, a.detalhe = ev["tool"], ev["detail"]
            # Uma ferramenta nova bem depois do pedido indica que ele foi
            # respondido (negar uma permissao nao gera evento proprio).
            self._soltar(a, [k for k, v in a.esperas.items() if agora - v["em"] > CORRIDA])
        else:
            self._soltar(a, [chave] if chave in a.esperas else [])
            if tipo == "tool.end":
                a.uteis += 1
                self._ganhar(a, BITS_FERRAMENTA)
        a.pronto = False
        a.mudar("waiting" if a.esperas else "working", agora)

    def dispensar(self, id_):
        with self.trava:
            if id_ not in self.agentes:
                raise ErroJogo("agente não está no castelo")
            if self.convidadas.pop(id_, None):
                self.sujo = True
            self._remover(id_, self.relogio())
            self._avisar()

    def pulso(self):
        """Chamado a cada segundo: renda por tempo e limpeza de quem sumiu."""
        with self.trava:
            agora, mudou = self.relogio(), False
            if agora >= self.clima_ate:
                self._sortear_clima()
                mudou = True
            for a in list(self.agentes.values()):
                if a.id not in self.agentes:
                    continue  # saiu junto com a sessao nesta mesma volta
                parado = agora - a.visto
                if a.estado == "working":
                    if parado > SEM_SINAL_TRABALHANDO:
                        if a.sub:
                            self._remover(a.id, agora)
                        else:
                            a.mudar("idle", agora)
                        mudou = True
                    elif parado > SEM_SINAL_RENDER:
                        a.ultimo_bit = agora
                    elif agora - a.ultimo_bit >= SEGUNDOS_POR_BIT:
                        a.ultimo_bit = agora
                        self._ganhar(a, 1)
                        mudou = True
                elif parado > (SEM_SINAL_ESPERANDO if a.estado == "waiting" else SEM_SINAL_OCIOSO):
                    if a.id in self.convidadas:
                        if a.estado == "waiting":
                            self._soltar(a, list(a.esperas))
                            a.mudar("idle", agora)
                            mudou = True
                        continue
                    self._remover(a.id, agora)
                    mudou = True
            self.lapides = {k: v for k, v in self.lapides.items() if v > agora}
            if mudou:
                self._avisar()

    def _sortear_clima(self):
        """Todas as abas recebem o mesmo sorteio."""
        opcoes = {c: p for c, p in CLIMAS.items() if c != self.clima}
        self.clima = random.choices(list(opcoes), list(opcoes.values()))[0]
        self.clima_ate = self.relogio() + random.uniform(*CLIMA_MINUTOS) * 60

    # ---------- loja ----------
    def comprar(self, id_):
        with self.trava:
            item = self.itens.get(id_)
            if not item:
                raise ErroJogo("item não existe")
            if item.get("conquista"):
                raise ErroJogo("este item só vem com uma conquista")
            if item.get("nivel", 1) > self._fama()["n"]:
                raise ErroJogo("este item chega no nível %d do castelo" % item["nivel"])
            if id_ in self.comprados and not item.get("unidade"):
                raise ErroJogo("você já tem este item")
            if item.get("unidade") and len(self.moveis) >= MAX_MOVEIS:
                raise ErroJogo("o castelo já tem %d peças, o máximo" % MAX_MOVEIS)
            if self.bits < item["bits"] or self.graos < item["graos"]:
                raise ErroJogo("recursos insuficientes")
            self.bits -= item["bits"]
            self.graos -= item["graos"]
            self.comprados.add(id_)
            self._premiar()
            if not item.get("unidade"):
                self._entregar(item, True)
                return self.usar(id_, True)
            uid = self._peca(id_)  # chega guardada; a pagina escolhe um lugar livre
            self.salvar()
            self._avisar()
            return uid

    def mover(self, uid, cena, x=0, y=0, virado=False):
        """Coloca a peça num lugar do andar; sem andar, guarda."""
        with self.trava:
            m = next((m for m in self.moveis if m["uid"] == uid), None)
            if not m:
                raise ErroJogo("esta peça não existe")
            if cena and (cena not in CENAS or cena != "salao" and cena not in self.comprados):
                raise ErroJogo("este andar não está aberto")
            if not (0 <= x <= 960 and 0 <= y <= 600):
                raise ErroJogo("lugar fora do castelo")
            m["cena"] = cena
            if cena:
                m.update(x=x, y=y, virado=virado)
            self._sincronizar()
            self.salvar()
            self._avisar()

    def usar(self, id_, ligado):
        with self.trava:
            if id_ not in self.comprados:
                raise ErroJogo("você ainda não tem este item")
            if self.itens[id_].get("unidade"):
                raise ErroJogo("mova cada peça pelo castelo")
            cat = self.itens[id_]["cat"]
            iguais = {i for i in self.em_uso if self.itens[i]["cat"] == cat}
            if ligado:
                if cat in CATEGORIAS_UNICAS:
                    self.em_uso -= iguais
                self.em_uso.add(id_)
            elif cat in CATEGORIAS_UNICAS:
                raise ErroJogo("escolha outro item para substituir este")
            elif cat == "avatar" and iguais == {id_}:
                raise ErroJogo("deixe pelo menos um avatar em uso")
            else:
                self.em_uso.discard(id_)
            self.salvar()
            self._avisar()
