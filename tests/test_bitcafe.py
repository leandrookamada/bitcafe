import contextlib
import http.client
import io
import json
import queue
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
import hook  # noqa: E402
import instalar  # noqa: E402
import jogo  # noqa: E402
import servidor  # noqa: E402
import conversas  # noqa: E402
import mensagens  # noqa: E402
import decidir  # noqa: E402
import meteo  # noqa: E402

CATALOGO = json.loads((RAIZ / "web/catalogo.json").read_text(encoding="utf-8"))


class Base(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        self.agora = 1000.0
        self.arquivo = os.path.join(self.pasta.name, "p.json")
        self.cafe = self.novo()

    def novo(self):
        return jogo.Cafe(CATALOGO, self.arquivo, relogio=lambda: self.agora)

    def claude(self, nome, **k):
        ev = hook.traduzir({"hook_event_name": nome, "session_id": "s1", "cwd": "C:\\x\\proj", **k})
        if ev:
            self.cafe.evento(ev)

    def estado(self, id_="s1"):
        return self.cafe.agentes[id_].estado


class Fluxo(Base):
    def bash(self, nome, cmd="ls", **k):
        self.claude(nome, tool_name="Bash", tool_input={"command": cmd}, **k)

    def test_ciclo_e_recompensa(self):
        self.claude("SessionStart", source="startup")
        self.assertEqual(self.cafe.agentes["s1"].nome, "proj")
        self.assertEqual(self.estado(), "idle")
        self.claude("UserPromptSubmit", prompt="oi")
        self.assertEqual(self.estado(), "working")
        self.bash("PreToolUse")
        self.bash("PostToolUse")
        self.claude("Stop")
        self.assertEqual((self.cafe.bits, self.cafe.graos), (17 + 50, 1))  # 50 da primeira conquista
        self.assertTrue(self.cafe.agentes["s1"].pronto)
        self.claude("SessionEnd", reason="other")
        self.assertEqual(self.cafe.agentes, {})

    def test_conversa_sem_ferramenta_e_falha_nao_rendem(self):
        self.claude("UserPromptSubmit")
        self.bash("PostToolUseFailure")
        self.claude("Stop")
        self.assertEqual((self.cafe.bits, self.cafe.graos), (0, 0))

    def test_permissao_levanta_a_mao_ate_a_ferramenta_certa(self):
        self.claude("UserPromptSubmit")
        self.bash("PermissionRequest", "rm x")
        self.assertEqual(self.estado(), "waiting")
        self.bash("PreToolUse", "rm x")  # hook assincrono atrasado
        self.bash("PostToolUse", "ls")   # outra ferramenta em paralelo
        self.assertEqual(self.estado(), "waiting")
        self.bash("PostToolUse", "rm x")
        self.assertEqual(self.estado(), "working")

    def test_permissao_negada_baixa_a_mao_na_proxima_ferramenta(self):
        self.bash("PermissionRequest", "rm x")
        self.agora += 10
        self.bash("PreToolUse", "ls")
        self.assertEqual(self.estado(), "working")

    def test_pergunta_ao_analista(self):
        q = {"questions": [{"question": "Qual banco?"}]}
        self.claude("PreToolUse", tool_name="AskUserQuestion", tool_input=q)
        self.assertEqual(self.estado(), "waiting")
        self.assertEqual(self.cafe.retrato()["agentes"][0]["detalhe"], "Qual banco?")
        self.claude("PostToolUse", tool_name="AskUserQuestion", tool_input={**q, "answers": {"a": "b"}})
        self.assertEqual(self.estado(), "working")

    def test_interrupcao_baixa_a_mao(self):
        self.bash("PermissionRequest")
        self.claude("Interrupt")
        self.assertEqual(self.estado(), "idle")

    def test_subagente_entra_trabalha_e_sai(self):
        self.claude("UserPromptSubmit")
        self.claude("SubagentStart", agent_id="a1", agent_type="Explore")
        self.bash("PermissionRequest", agent_id="a1", agent_type="Explore")
        self.assertEqual(self.estado("s1/a1"), "waiting")
        self.assertEqual(self.estado(), "working")
        self.bash("PostToolUse", agent_id="a1")
        self.claude("SubagentStop", agent_id="a1")
        self.bash("PostToolUse", agent_id="a1")  # atrasado: nao vira fantasma
        self.assertEqual(list(self.cafe.agentes), ["s1"])
        self.assertEqual((self.cafe.bits, self.cafe.graos), (12 + 50, 1))

    def test_fim_da_sessao_leva_subagentes_e_retomada_volta(self):
        self.claude("SubagentStart", agent_id="a1")
        self.claude("SessionStart")
        self.claude("SessionEnd")
        self.bash("PostToolUse")
        self.assertEqual(self.cafe.agentes, {})
        self.claude("SessionStart", source="resume")
        self.assertIn("s1", self.cafe.agentes)

    def test_compactar_nao_interrompe(self):
        self.claude("UserPromptSubmit")
        self.claude("SessionStart", source="compact")
        self.assertEqual(self.estado(), "working")

    def test_renda_por_tempo_para_sem_sinal(self):
        self.claude("UserPromptSubmit")
        for _ in range(2 * 3600):
            self.agora += 1
            self.cafe.pulso()
        self.assertEqual(self.cafe.bits, 30)
        self.assertEqual(self.estado(), "idle")
        self.agora += 3 * 3600
        self.cafe.pulso()
        self.assertEqual(self.cafe.agentes, {})

    def test_hook_nao_vaza_comando_nem_prompt(self):
        for h in ({"hook_event_name": "PreToolUse", "tool_name": "Bash",
                   "tool_input": {"command": "x --token=SEGREDO"}},
                  {"hook_event_name": "UserPromptSubmit", "prompt": "SEGREDO"},
                  {"hook_event_name": "PostToolUse", "tool_name": "Read", "tool_response": "SEGREDO"}):
            self.assertNotIn("SEGREDO", json.dumps(hook.traduzir({"session_id": "s", **h})))


class Gravacao(Base):
    def test_insiste_quando_o_arquivo_esta_ocupado(self):
        trocar, vezes = os.replace, []

        def ocupado(a, b):
            vezes.append(1)
            if len(vezes) < 3:
                raise PermissionError(5, "Acesso negado")
            return trocar(a, b)
        with mock.patch("jogo.time.sleep"), mock.patch("jogo.os.replace", ocupado):
            self.cafe.salvar()
        self.assertEqual(len(vezes), 3)
        self.assertEqual(self.novo().bits, self.cafe.bits)

    def test_desiste_sem_estragar_o_que_ja_havia(self):
        self.cafe.salvar()
        self.cafe.bits = 999
        with mock.patch("jogo.time.sleep"), mock.patch("jogo.os.replace", side_effect=PermissionError):
            self.assertRaises(PermissionError, self.cafe.salvar)
        self.assertNotEqual(self.novo().bits, 999)


class Progresso(Base):
    def tarefa(self, sessao="s1", cwd="/x/proj"):
        for n, k in (("UserPromptSubmit", {}), ("PostToolUse", {"tool_name": "Read"}), ("Stop", {})):
            self.claude(n, session_id=sessao, cwd=cwd, **k)

    def test_metas_pagam_uma_vez_por_dia(self):
        self.cafe.nivel = 9  # sem prêmio de nível no meio da conta
        for _ in range(12):
            self.tarefa()
        self.assertEqual(self.cafe.graos, 12 + 2)
        self.assertEqual(self.cafe.bits, 12 * 17 + 50 + 60 + 100)
        self.assertIn("bandeirinhas", self.cafe.em_uso)
        self.agora += 86400
        for _ in range(5):
            self.tarefa()
        self.assertEqual(self.cafe.bits, 17 * 17 + 50 + 60 + 100 + 60)
        self.assertEqual([d["tarefas"] for d in self.cafe.resumo()], [5, 12])

    def test_item_de_conquista_nao_se_compra(self):
        self.assertNotIn("trofeu", self.cafe.comprados)
        self.cafe.bits = self.cafe.graos = 9999
        with self.assertRaises(jogo.ErroJogo):
            self.cafe.comprar("trofeu")

    def test_espera_entra_no_resumo(self):
        for espera in (30, 300):
            self.claude("PermissionRequest", tool_name="Bash", tool_input={"command": "x"})
            self.agora += espera
            self.claude("PostToolUse", tool_name="Bash", tool_input={"command": "x"})
        d = self.cafe.resumo()[0]
        self.assertEqual(d["projetos"]["proj"], {"tarefas": 0, "espera": 330, "pedidos": 2})
        self.assertEqual(d["rapidas"], 1)

    def test_avatar_do_projeto_e_estavel(self):
        self.claude("SessionStart")
        meu = self.cafe.agentes["s1"].avatar
        outro = next(a for a in ("av_ana", "av_leo") if a != meu)
        self.cafe.fixar_avatar("proj", outro)
        self.assertEqual(self.cafe.agentes["s1"].avatar, outro)
        cafe = self.novo()
        cafe.evento({"type": "session.start", "session": "z", "project": "proj"})
        self.assertEqual(cafe.agentes["z"].avatar, outro)
        with self.assertRaises(jogo.ErroJogo):
            cafe.fixar_avatar("proj", "av_rei")

    def test_progresso_antigo_continua_valendo(self):
        Path(self.arquivo).write_text('{"bits": 342, "graos": 6, "tarefas": 6, "comprados": ["av_ana"], "em_uso": ["av_ana", "piso_madeira"]}', encoding="utf-8")
        c = self.novo()
        self.assertEqual((c.bits, c.graos, c.tarefas, c.dias), (342, 6, 6, {}))


class ClimaSorteado(Base):
    def test_muda_ao_acaso_sem_repetir(self):
        vistos, duracoes = [self.cafe.clima], []
        for _ in range(400):
            antes = self.agora
            self.agora = self.cafe.clima_ate - 1
            self.cafe.pulso()
            self.assertEqual(self.cafe.clima, vistos[-1])
            self.agora += 1
            self.cafe.pulso()
            vistos.append(self.cafe.clima)
            duracoes.append(self.agora - antes)
        self.assertEqual(set(vistos), set(jogo.CLIMAS))
        self.assertTrue(all(a != b for a, b in zip(vistos, vistos[1:])))
        self.assertTrue(8 * 60 <= min(duracoes) < 15 * 60 and 38 * 60 < max(duracoes) <= 45 * 60 + 1)

    def test_clima_da_cidade_tem_prioridade(self):
        self.cafe.clima_real = "neve"
        self.assertEqual(self.cafe.retrato()["clima"], "neve")


class Papo(unittest.TestCase):
    ID = "0" * 8 + "-1111-2222-3333-" + "4" * 12

    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.org, raiz = os.path.join(t.name, "o.json"), Path(t.name) / "projects"
        self.arq = raiz / "-x-proj" / (self.ID + ".jsonl")
        self.arq.parent.mkdir(parents=True)
        self.raiz = raiz
        self.somar({"type": "user", "cwd": "/x/proj", "timestamp": "2026-12-30T10:00:00Z", "message": {"content": "<system-reminder>SEGREDO</system-reminder>arrume o Botão azul"}},
                   {"type": "user", "isMeta": True, "message": {"content": "interno"}},
                   {"type": "assistant", "cwd": "/x/proj/sub", "timestamp": "2026-12-30T10:01:00Z", "message": {"content": [{"type": "thinking", "thinking": "hum"}, {"type": "text", "text": "feito"}, {"type": "tool_use"}]}})
        self.c = self.novo()

    def somar(self, *linhas):
        with open(self.arq, "a", encoding="utf-8") as f:
            for x in linhas:
                f.write(json.dumps(x, separators=(",", ":"), ensure_ascii=False) + "\n")

    def novo(self):
        c = conversas.Conversas(self.org, self.raiz)
        c.abertas_em = "/nao/existe"
        c.varrer()
        return c

    def um(self, c=None):
        return (c or self.c).listar()["conversas"][0]

    def test_indice_titulo_e_leitura(self):
        x = self.um()
        self.assertEqual((x["titulo"], x["projeto"], x["caminho"], x["mensagens"]), ("arrume o Botão azul", "proj", "/x/proj", 2))
        self.somar({"type": "ai-title", "aiTitle": "Botão"}, {"type": "custom-title", "customTitle": "Meu título"}, {"type": "cost-state", "totalCostUSD": 1.239})
        self.c.varrer()
        self.assertEqual((self.um()["titulo"], self.um()["custo"], self.um()["mensagens"]), ("Meu título", 1.24, 2))
        falas = self.c.ler(self.ID)["falas"]
        self.assertEqual([(f["de"], f["texto"]) for f in falas], [("user", "arrume o Botão azul"), ("assistant", "feito")])
        self.assertNotIn("SEGREDO", self.c.markdown(self.ID))

    def test_copia_tem_nome_proprio(self):
        self.somar({"type": "custom-title", "customTitle": "SOC"})
        self.c.varrer()
        self.c.marcar_copia("n1", self.ID)
        self.c.marcar_copia("n2", self.ID)
        self.assertEqual([self.c.nome(x) for x in (self.ID, "n1", "n2")], ["SOC", "Cópia: SOC", "Cópia 2: SOC"])
        self.assertEqual(self.c.org["conversas"]["n2"]["copia_de"], self.ID)
        self.c.esquecer("n2")
        self.assertEqual(self.c.nome("n2"), "")

    def test_reconhece_copia_feita_por_fora(self):
        self.somar({"type": "user", "uuid": "u1", "cwd": "/x/p", "timestamp": "2026-12-30T10:00:00Z", "message": {"content": "oi"}},
                   {"type": "user", "uuid": "u2", "cwd": "/x/p", "timestamp": "2026-12-30T10:01:00Z", "message": {"content": "mais"}}, {"type": "custom-title", "customTitle": "SOC"})
        self.c.varrer()
        orig = Path(self.c.itens[self.ID].arquivo)
        time.sleep(0.05)
        copia, outra = "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"
        base = {"type": "user", "cwd": self.c.itens[self.ID].cwd, "timestamp": "2026-12-30T10:01:00Z", "message": {"content": "mais"}}
        for id_, u in ((copia, "u2"), (outra, "zz")):
            (orig.parent / (id_ + ".jsonl")).write_text("".join(json.dumps(x, separators=(",", ":")) + "\n" for x in ({**base, "uuid": u}, {"type": "custom-title", "customTitle": "SOC"})), encoding="utf-8")
        self.c.varrer()
        self.assertEqual(self.c.copias, {copia: self.ID})
        self.assertEqual((self.c.nome(copia), self.c.nome(outra)), ("Cópia: SOC", "SOC"))

    def test_nome_dado_pela_pessoa(self):
        self.assertEqual(self.c.nome(self.ID), "")  # titulo automatico nao vira nome do avatar
        self.somar({"type": "ai-title", "aiTitle": "Auto"}, {"type": "custom-title", "customTitle": "Pelo Claude"})
        self.c.varrer()
        self.assertEqual(self.c.nome(self.ID), "Pelo Claude")
        self.c.organizar([self.ID], {"titulo": "Pelo café"})
        self.assertEqual((self.c.nome(self.ID), self.um()["nome"], self.c.nome("outra")), ("Pelo café", "Pelo café", ""))

    def test_custo_por_dia_e_projeto(self):
        self.somar({"type": "cost-state", "totalCostUSD": 1.0}, {"type": "user", "timestamp": "2026-12-31T15:00:00Z", "message": {"content": "mais"}}, {"type": "cost-state", "totalCostUSD": 1.5})
        self.c.varrer()
        self.assertEqual(self.c.custos(), {"2026-12-30": {"proj": 1.0}, "2026-12-31": {"proj": 0.5}})

    def test_busca(self):
        self.assertEqual(self.c.buscar("BOTÃO arrume")[0]["id"], self.ID)
        self.assertEqual(self.c.buscar("inexistente"), [])
        self.assertEqual(self.c.buscar("hum"), [])

    def test_organizar_persiste_sem_tocar_no_original(self):
        antes = self.arq.read_bytes()
        self.c.organizar([self.ID], {"titulo": "Novo", "fixada": True, "pasta": "Clientes", "etiquetas": ["b", "a", "a", ""], "invalido": 1})
        x = self.um(self.novo())
        self.assertEqual((x["titulo"], x["fixada"], x["pasta"], x["etiquetas"]), ("Novo", True, "Clientes", ["a", "b"]))
        c = self.novo()
        c.pasta("Clientes", "Trabalho")
        self.assertEqual((self.um(c)["pasta"], c.org["pastas"]), ("Trabalho", ["Trabalho"]))
        c.pasta("Trabalho", "")
        self.assertEqual((self.um(c)["pasta"], c.org["pastas"]), ("", []))
        self.assertEqual(self.arq.read_bytes(), antes)
        with self.assertRaises(LookupError):
            c.organizar(["nada"], {"fixada": True})

    def test_abrir_so_o_que_existe(self):
        with mock.patch.object(conversas, "terminal") as t:
            self.c.abrir(self.ID)
            t.assert_called_once_with(["--resume", self.ID], "/x/proj")
            with self.assertRaises(LookupError):
                self.c.abrir("--dangerously-skip-permissions")
            with self.assertRaises(LookupError):
                self.c.nova("/outra")
            with mock.patch.object(self.c, "abertas", return_value={self.ID: ""}), self.assertRaises(ValueError):
                self.c.abrir(self.ID)


class Aplicativos(Base):
    """GPT (Codex) e Gemini (Antigravity), com arquivos no formato deles."""
    G, A = "0199aaaa-1111-7222-8333-" + "4" * 12, "aaaaaaaa-1111-2222-3333-" + "5" * 12

    def setUp(self):
        super().setUp()
        t = Path(self.pasta.name)
        self.gpt = t / "codex/sessions/2026/12/30" / ("rollout-2026-12-30T10-00-00-%s.jsonl" % self.G)
        self.gem = t / "gemini/antigravity-cli/brain" / self.A / ".system_generated/logs/transcript_full.jsonl"
        for a in (self.gpt, self.gem, t / "claude/x"):
            a.parent.mkdir(parents=True)
        (t / "codex/session_index.jsonl").write_text(json.dumps({"id": self.G, "thread_name": "Título do GPT"}) + "\n", encoding="utf-8")
        b = conversas.sqlite3.connect(t / "gemini/antigravity-cli/conversation_summaries.db")
        b.execute("create table conversation_summaries (conversation_id text, title text, workspace_uris text)")
        b.execute("insert into conversation_summaries values (?, '', ?)", (self.A, '["file:///x/meu%20app"]'))
        b.commit()
        b.close()
        self.somar(self.gpt, {"timestamp": "2026-12-30T10:00:00Z", "type": "session_meta", "payload": {"cwd": "/x/site", "originator": "codex-tui"}}, self.vez("task_started"),
                   self.item("UserMessage", content=[{"type": "text", "text": "arrume o rodapé"}]), self.item("CommandExecution", command=["segredo"]),
                   self.item("AgentMessage", content=[{"type": "Text", "text": "pronto"}]), self.vez("task_complete"))
        self.somar(self.gem, {"type": "USER_INPUT", "status": "DONE", "created_at": "2026-12-30T11:00:00Z", "content": "<USER_REQUEST>\nrevise o código\n</USER_REQUEST><ADDITIONAL_METADATA>INTERNO</ADDITIONAL_METADATA>"},
                   {"type": "PLANNER_RESPONSE", "status": "DONE", "created_at": "2026-12-30T11:00:05Z", "thinking": "hum", "tool_calls": [{"name": "a"}, {"name": "b"}]},
                   {"type": "PLANNER_RESPONSE", "status": "DONE", "created_at": "2026-12-30T11:00:09Z", "content": "revisado"})
        self.c = conversas.Conversas(str(t / "o.json"), t / "claude", t / "codex", t / "gemini")
        self.c.abertas_em = "/nao/existe"
        self.c.varrer()

    def vez(self, tipo):
        return {"timestamp": "2026-12-30T10:00:01Z", "type": "event_msg", "payload": {"type": tipo}}

    def item(self, tipo, **k):
        return {"timestamp": "2026-12-30T10:00:02Z", "type": "event_msg", "payload": {"type": "item_completed", "item": {"type": tipo, **k}}}

    def somar(self, arq, *linhas):
        with open(arq, "a", encoding="utf-8") as f:
            for x in linhas:
                f.write(json.dumps(x, separators=(",", ":"), ensure_ascii=False) + "\n")

    def test_lista_e_le_os_dois(self):
        l = {x["app"]: x for x in self.c.listar()["conversas"]}
        self.assertEqual([(l[a]["titulo"], l[a]["projeto"], l[a]["mensagens"], l[a]["aberta"]) for a in ("gpt", "gemini")],
                         [("Título do GPT", "site", 2, False), ("revise o código", "meu app", 2, False)])
        for id_, falas in ((self.G, [("user", "arrume o rodapé", 0), ("assistant", "", 1), ("assistant", "pronto", 0)]), (self.A, [("user", "revise o código", 0), ("assistant", "", 2), ("assistant", "revisado", 0)])):
            self.assertEqual([(f["de"], f["texto"], f["ferramentas"]) for f in self.c.ler(id_)["falas"]], falas)
        self.assertIn("## GPT", self.c.markdown(self.G))
        self.assertEqual([x["id"] for x in self.c.buscar("revisado")], [self.A])
        self.assertEqual(self.c.buscar("interno") + self.c.buscar("segredo"), [])

    def test_abre_no_programa_certo_e_nao_escreve_pelo_castelo(self):
        with mock.patch.object(conversas, "terminal") as t:
            self.c.abrir(self.G)
            self.c.abrir(self.A)
        self.assertEqual([x.args for x in t.call_args_list], [(["resume", self.G], "/x/site", "codex"), (["--conversation", self.A], "/x/meu app", "agy")])
        with self.assertRaises(ValueError):
            self.c.pasta_de(self.G)

    def test_atividade_vem_do_arquivo_e_o_passado_nao_rende(self):
        vistos = {}
        servidor.levar_atividade(self.cafe, self.c, vistos)
        self.assertEqual((self.cafe.agentes, self.cafe.bits), ({}, 0))
        self.somar(self.gpt, self.vez("task_started"), self.item("CommandExecution"))
        self.c.varrer()
        servidor.levar_atividade(self.cafe, self.c, vistos)
        a = self.cafe.agentes[self.G]
        self.assertEqual((a.estado, a.app, a.nome, self.cafe.bits), ("working", "gpt", "site", jogo.BITS_FERRAMENTA))
        self.somar(self.gpt, self.vez("task_complete"))
        self.c.varrer()
        servidor.levar_atividade(self.cafe, self.c, vistos)
        self.assertEqual((a.estado, a.pronto, self.cafe.tarefas), ("idle", True, 1))
        os.utime(self.gem, (1, 1))
        self.somar(self.gem, {"type": "USER_INPUT", "status": "DONE", "content": "mais"})
        self.c.varrer()
        self.assertTrue(self.c.itens[self.A].trabalhando())
        os.utime(self.gem, (1, 1))
        self.c.varrer()
        self.assertFalse(self.c.itens[self.A].trabalhando())  # caiu no meio, ha muito tempo

    def test_so_entra_quem_voce_escolheu(self):
        self.claude("SessionStart")
        self.cafe.ajustar(escolher=True)
        self.claude("UserPromptSubmit")
        self.assertEqual(self.cafe.agentes, {})
        self.cafe.convidar("s1", "proj")
        self.cafe.convidar(self.G, "site", "gpt")
        self.claude("UserPromptSubmit")
        self.claude("SubagentStart", agent_id="a1", agent_type="Explore")
        self.assertEqual(self.estado(), "working")
        self.assertEqual(len(self.cafe.agentes), 3)
        self.claude("SessionEnd")  # fechou o terminal: a escolhida fica, os subagentes saem
        self.assertEqual((set(self.cafe.agentes), self.estado()), ({"s1", self.G}, "idle"))
        self.agora += jogo.SEM_SINAL_ESPERANDO * 3
        self.cafe.pulso()
        self.assertEqual(set(self.cafe.agentes), {"s1", self.G})
        outro = self.novo()  # reabrir o castelo nao perde a escolha
        self.assertEqual({(a.id, a.app) for a in outro.agentes.values()}, {("s1", "claude"), (self.G, "gpt")})
        self.cafe.desconvidar(self.G)
        self.cafe.dispensar("s1")
        self.assertEqual((self.cafe.agentes, self.cafe.convidadas), ({}, {}))
        self.cafe.ajustar(escolher=False)
        self.claude("UserPromptSubmit", session_id="s2")
        self.assertEqual(set(self.cafe.agentes), {"s2"})

    def test_filtro_do_projeto_olha_o_caminho_inteiro(self):
        self.assertEqual(self.c.do_projeto(["Meu App"]), [self.A])
        self.assertEqual(set(self.c.do_projeto(["x"])), {self.G, self.A})  # vale para quem roda em subpasta
        self.assertEqual(self.c.do_projeto(["app", "", " "]), [])

    def test_sessao_do_claude_sem_hook(self):
        def viva(status, **k):
            return {"session": "z", "status": status, "project": "lab", "visto": self.agora, "desde": self.agora, **k}
        for status, estado in (("busy", "working"), ("waiting", "waiting"), ("busy", "working"), ("idle", "idle")):
            self.agora += 5
            self.cafe.sessoes_sem_hook([viva(status)])
            self.assertEqual(self.estado("z"), estado)
        self.assertEqual(self.cafe.bits, 0)
        self.cafe.com_hook.add("s1")
        self.claude("UserPromptSubmit")
        self.cafe.sessoes_sem_hook([viva("idle"), viva("idle", session="s1")])
        self.assertEqual(self.estado(), "working")  # quem tem hook ja conta melhor o que acontece
        self.cafe.dispensar("z")
        self.cafe.sessoes_sem_hook([viva("busy")])
        self.assertNotIn("z", self.cafe.agentes)  # voce acabou de tirar
        self.cafe.sessoes_sem_hook([viva("busy", session="y")])
        self.cafe.sessoes_sem_hook([])
        self.assertEqual(set(self.cafe.agentes), {"s1"})  # terminal fechado

    def test_rota_do_castelo(self):
        srv = servidor.Servidor(0, self.cafe, servidor.Transmissao(), self.c)
        self.addCleanup(srv.server_close)
        r = servidor.Rotas.__new__(servidor.Rotas)
        r.server = srv
        r._agir("/api/castelo", {"ids": [self.G, self.A], "dentro": True})
        self.assertEqual({a.app for a in self.cafe.agentes.values()}, {"gpt", "gemini"})
        r._agir("/api/castelo", {"ids": [self.G], "dentro": False})
        self.assertEqual(set(self.cafe.agentes), {self.A})
        with self.assertRaises(LookupError):
            r._agir("/api/castelo", {"ids": ["nada"], "dentro": True})
        self.cafe.ajustar(escolher=True)
        self.assertIsNone(srv.pedidos.receber({"input": {}, "session": "fora", "tool": "Bash"}, lambda: False))
        with mock.patch.object(conversas, "terminal"):
            r._agir("/api/abrir", {"id": self.G})
        self.assertIn(self.G, self.cafe.agentes)  # abrir pelo castelo ja e escolher


CLAUDE_FALSO = """
import json, sys, time
q = sys.stdin.buffer.read().decode("utf-8")
def ev(**e): print(json.dumps({"type": "stream_event", "event": e}), flush=True)
ev(type="content_block_start", content_block={"type": "tool_use", "name": "Bash"})
print(json.dumps({"type": "stream_event", "parent_tool_use_id": "x", "event": {"type": "content_block_delta", "delta": {"type": "text_delta", "text": "INTERNO"}}}), flush=True)
ev(type="content_block_start", content_block={"type": "text"})
ev(type="content_block_delta", delta={"type": "text_delta", "text": "eco: " + q})
if q == "demora": time.sleep(30)
if q == "falha": sys.stderr.write("sem login"); sys.exit(1)
print(json.dumps({"type": "result", "is_error": False, "result": q}), flush=True)
"""


class Recados(unittest.TestCase):
    """Mensagens enviadas pelo cafe, com um comando claude de mentira."""

    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.saiu, self.args = queue.Queue(), []
        self.c = mock.Mock()
        self.c.pasta_de.return_value, self.c.abertas.return_value = t.name, {}
        real = subprocess.Popen

        def abrir(args, **k):
            if args[0] != "claude-falso":
                return real(args, **k)
            self.args.append((args, k["env"]))
            return real([sys.executable, "-c", CLAUDE_FALSO], **k)
        for alvo, valor in (("shutil.which", lambda _: "claude-falso"), ("subprocess.Popen", abrir)):
            m = mock.patch("mensagens." + alvo, valor)
            m.start()
            self.addCleanup(m.stop)
        self.m = mensagens.Mensagens(self.c, lambda tipo, d: self.saiu.put(d))

    def fim(self):
        while True:
            d = self.saiu.get(timeout=15)
            if d["estado"] in ("pronta", "erro", "parada"):
                return d

    def test_envia_pela_entrada_e_nao_pela_linha_de_comando(self):
        self.assertEqual(self.m.enviar("abc", " olá \n--dangerously-skip-permissions"), "abc")
        d = self.fim()
        self.assertEqual((d["estado"], d["texto"]), ("pronta", "eco: olá \n--dangerously-skip-permissions"))
        args, env = self.args[0]
        self.assertEqual(args[1:4], ["-p", "--resume", "abc"])
        self.assertFalse([x for x in args if "skip" in x or "olá" in x])
        self.assertFalse([k for k in env if k.startswith("CLAUDE")])
        self.assertEqual(self.m.retrato(), [])

    def test_aberta_em_outra_janela_so_por_copia(self):
        self.c.abertas.return_value = {"abc": "idle"}
        with self.assertRaises(ValueError):
            self.m.enviar("abc", "oi")
        novo = self.m.enviar("abc", "oi", copia=True)
        self.assertNotEqual(novo, "abc")
        self.assertIn("--fork-session", self.args[0][0])
        self.c.marcar_copia.assert_called_once_with(novo, "abc")
        self.assertEqual(self.fim()["id"], novo)

    def test_uma_por_vez_parar_e_erro(self):
        self.m.enviar("abc", "demora")
        with self.assertRaises(ValueError):
            self.m.enviar("abc", "outra")
        self.m.parar("abc")
        self.assertEqual(self.fim()["estado"], "parada")
        with self.assertRaises(LookupError):
            self.m.parar("abc")
        self.m.enviar("abc", "falha")
        d = self.fim()
        self.assertEqual((d["estado"], d["erro"]), ("erro", "sem login"))
        for ruim in ("  ", "x" * 40001):
            with self.assertRaises(ValueError):
                self.m.enviar("abc", ruim)


class Janela(unittest.TestCase):
    def test_mostra_caracteres_escondidos(self):
        self.assertEqual(decidir.visivel("ls\u202e\x1b"), ("ls⟦U+202E⟧⟦U+001B⟧", True))
        self.assertEqual(decidir.visivel("olá\n\tção 🙂"), ("olá\n\tção 🙂", False))

    def abrir(self, comando):
        j = decidir.janela({"nome": "proj", "tool": "Bash", "input": {"command": comando}})
        # Janela de verdade, mas transparente, fora da tela e sem roubar o foco de quem esta usando o computador.
        j.attributes("-topmost", False, "-alpha", 0)
        j.geometry("+-5000+-5000")
        j.overrideredirect(True)
        decidir.mostrar(j)
        self.addCleanup(lambda: j.winfo_exists() and j.destroy() if j.children else None)
        j.update()
        return j

    def esperar(self, j, s):
        fim = time.time() + s
        while time.time() < fim:
            j.update()
            time.sleep(.02)

    def test_so_permite_depois_de_ler_tudo(self):
        j = self.abrir("\n".join("linha %d" % i for i in range(200)))
        self.esperar(j, 1.2)
        self.assertEqual(str(j.permitir["state"]), "disabled")
        caixa = next(w for w in j.winfo_children()[2].winfo_children() if w.winfo_class() == "Text")
        caixa.see("end")
        self.esperar(j, .2)
        self.assertEqual(str(j.permitir["state"]), "normal")
        j.permitir.invoke()
        self.assertEqual(j.resultado, decidir.PERMITIR)

    def test_pedido_curto(self):
        j = self.abrir("ls")
        self.assertEqual(str(j.permitir["state"]), "disabled")
        self.esperar(j, 1.2)
        self.assertEqual(str(j.permitir["state"]), "normal")
        j.negar.invoke()
        self.assertEqual(j.resultado, decidir.NEGAR)

    def test_sempre_permitir(self):
        j = self.abrir("ls")
        self.assertEqual(str(j.sempre["state"]), "disabled")
        self.esperar(j, 1.2)
        j.sempre.invoke()
        self.assertEqual(j.resultado, decidir.SEMPRE)
        self.assertIsNone(self.abrir("ls\u202e").sempre)  # texto disfarcado: so uma vez
        self.assertEqual(decidir.tipo("Bash"), decidir.tipo("PowerShell"))
        self.assertNotEqual(decidir.tipo("Bash"), decidir.tipo("Write"))


class Clima(unittest.TestCase):
    def test_codigos(self):
        self.assertEqual([meteo.clima(c) for c in (0, 3, 45, 61, 73, 81, 86, 95)],
                         ["limpo", "nublado", "neblina", "chuva", "neve", "chuva", "neve", "tempestade"])


class Loja(Base):
    def test_compra_salva_e_troca(self):
        with self.assertRaises(jogo.ErroJogo):
            self.cafe.comprar("piso_xadrez")
        self.cafe.bits = 130
        self.cafe.comprar("piso_xadrez")
        outro = self.novo()
        self.assertEqual(outro.bits, 10)
        self.assertIn("piso_xadrez", outro.em_uso)
        self.assertNotIn("piso_madeira", outro.em_uso)
        with self.assertRaises(jogo.ErroJogo):
            outro.comprar("piso_xadrez")
        with self.assertRaises(jogo.ErroJogo):
            outro.usar("av_dino", True)

    def test_moveis_por_unidade_com_lugar_proprio(self):
        self.cafe.bits = 45
        a, b = self.cafe.comprar("plantas"), self.cafe.comprar("plantas")
        with self.assertRaises(jogo.ErroJogo):
            self.cafe.comprar("plantas")  # sem saldo
        self.assertNotIn("plantas", self.cafe.em_uso)  # chega guardada
        self.cafe.mover(a, "salao", 100, 300, True)
        outro = self.novo()
        self.assertEqual((outro.bits, len(outro.moveis)), (5, 2 + 14))
        self.assertEqual(outro.moveis[14], {"uid": a, "id": "plantas", "cena": "salao", "x": 100, "y": 300, "virado": True})
        self.assertIn("plantas", outro.em_uso)
        outro.mover(a, "")
        self.assertNotIn("plantas", outro.em_uso)
        outro.bits = 20
        self.assertNotIn(outro.comprar("plantas"), (a, b))
        for ruim in ((999, "salao", 1, 1), (b, "terraco", 1, 1), (b, "lua", 1, 1), (b, "salao", -5, 1)):
            with self.assertRaises(jogo.ErroJogo):
                outro.mover(*ruim)
        with self.assertRaises(jogo.ErroJogo):
            outro.usar("plantas", True)

    def test_compra_antiga_vira_pecas_sem_custo(self):
        Path(self.arquivo).write_text(json.dumps({"bits": 7, "graos": 1, "comprados": ["sofas", "tapetes", "piso_xadrez"], "em_uso": ["tapetes", "piso_xadrez"]}), encoding="utf-8")
        c = self.novo()
        self.assertEqual(c.bits, 7)
        self.assertEqual(sorted((m["id"], m["cena"]) for m in c.moveis if not m["id"].startswith("mesa_")), [("chapeu_seletor", "salao")] + [("sofas", "")] * 2 + [("tapetes", "salao")] * 3)
        c.salvar()
        self.assertEqual(self.novo().moveis, c.moveis)

    def test_personagem_liberado_entra_em_jogo_salvo(self):
        livres = {"av_ana", "av_leo", "av_bia", "av_rui", "av_hacker", "av_chef", "av_astro", "av_punk"}
        do_elenco = lambda c: {i for i in c.em_uso if i.startswith("av_")}
        self.assertEqual(do_elenco(self.cafe), livres)
        antigo = {"bits": 5, "graos": 0, "comprados": ["av_ana", "av_leo", "av_bia", "av_rui"], "em_uso": ["av_ana"]}
        Path(self.arquivo).write_text(json.dumps(antigo), encoding="utf-8")
        c = self.novo()
        self.assertEqual(do_elenco(c), livres - {"av_leo", "av_bia", "av_rui"})  # quem estava guardado continua guardado
        c.usar("av_punk", False)
        c.salvar()
        self.assertNotIn("av_punk", self.novo().em_uso)  # guardar vale depois de reabrir

    def test_mesas_viram_pecas_uma_vez_so(self):
        antigo = {"bits": 0, "graos": 0, "comprados": ["terraco", "plantas"], "em_uso": ["terraco"], "moveis": [{"uid": 4, "id": "plantas", "cena": "salao", "x": 9, "y": 200, "virado": False}]}
        Path(self.arquivo).write_text(json.dumps(antigo), encoding="utf-8")
        c = self.novo()
        conta = lambda c, id_, cena: sum(m["id"] == id_ and m["cena"] == cena for m in c.moveis)
        self.assertEqual([conta(c, "mesa_solo", "salao"), conta(c, "mesa_grupo", "salao"), conta(c, "mesa_solo", "terraco"), conta(c, "mesa_grupo", "terraco")], [10, 3, 6, 1])
        self.assertEqual(len({m["uid"] for m in c.moveis}), len(c.moveis))
        c.mover(next(m["uid"] for m in c.moveis if m["id"] == "mesa_solo"), "")
        self.assertEqual(self.novo().moveis, c.moveis)  # guardar uma mesa vale depois de reabrir

    def test_nivel_do_cafe(self):
        self.cafe.bits = self.cafe.graos = 1000
        with self.assertRaises(jogo.ErroJogo):
            self.cafe.comprar("gaiola")
        self.cafe.tarefas = 9
        self.eventos.clear() if hasattr(self, "eventos") else None
        self.cafe.evento({"type": "turn.start", "session": "s", "project": "p"})
        self.cafe.evento({"type": "tool.end", "session": "s", "project": "p", "tool": "Bash", "key": "k"})
        antes = self.cafe.graos
        self.cafe.evento({"type": "turn.end", "session": "s", "project": "p"})
        self.assertEqual((self.cafe.nivel, self.cafe.retrato()["nivel"]["nome"]), (2, "Lago Negro"))
        self.assertEqual(self.cafe.graos, antes + 1 + 1)  # tarefa + nivel
        self.cafe.comprar("gaiola")
        self.cafe.salvar()
        self.assertEqual(self.novo().nivel, 2)

    def test_reencontra_quem_ja_estava_aberto(self):
        agora = self.cafe.relogio()
        s = lambda id_, status, ha: {"session": id_, "project": "p", "status": status, "visto": agora - ha, "desde": agora - ha}
        self.cafe.reencontrar([s("a", "busy", 9999), s("b", "idle", 600), s("c", "idle", 4 * 3600), s("d", "waiting", 60)])
        self.assertEqual({i: a.estado for i, a in self.cafe.agentes.items()}, {"a": "working", "b": "idle", "d": "waiting"})
        self.cafe.pulso()
        self.assertEqual(set(self.cafe.agentes), {"a", "b", "d"})
        self.cafe.evento({"type": "turn.start", "session": "d", "project": "p"})
        self.assertEqual(self.cafe.agentes["d"].estado, "working")

    def test_sempre_sobra_um_avatar(self):
        gratis = [i["id"] for i in CATALOGO if i["cat"] == "avatar" and not i["bits"] and not i.get("conquista")]
        for i in gratis[1:]:
            self.cafe.usar(i, False)
        with self.assertRaises(jogo.ErroJogo):
            self.cafe.usar(gratis[0], False)

    def test_arquivo_corrompido_e_preservado(self):
        Path(self.arquivo).write_text("{ruim", encoding="utf-8")
        self.assertEqual(self.novo().bits, 0)
        self.assertEqual(len(list(Path(self.pasta.name).glob("*.corrompido-*"))), 1)


class Instalador(unittest.TestCase):
    def test_preserva_o_que_ja_existe(self):
        meu = {"hooks": [{"type": "command", "command": "meu"}]}
        cfg = {"model": "opus", "hooks": {"Stop": [meu]}}
        duas = instalar.com_bitcafe(instalar.com_bitcafe(cfg))
        self.assertEqual(len(duas["hooks"]["Stop"]), 2)
        self.assertEqual(len(duas["hooks"]["PermissionRequest"]), 2)
        self.assertEqual(instalar.sem_bitcafe(duas), cfg)

    def rodar(self, casa, *args):
        with mock.patch.object(instalar, "HOOK", casa / "bitcafe/hook.py"), \
                mock.patch.object(Path, "home", return_value=casa), \
                mock.patch.object(sys, "argv", ["instalar.py", *args]), \
                contextlib.redirect_stdout(io.StringIO()):
            instalar.main()

    def test_nunca_instala_em_dobro_e_desfaz(self):
        with tempfile.TemporaryDirectory() as t:
            casa = Path(t)
            geral, local = casa / ".claude/settings.json", casa / "bitcafe/.claude/settings.local.json"
            geral.parent.mkdir()
            geral.write_text('{"model": "opus"}', encoding="utf-8")
            self.rodar(casa)
            self.assertTrue(instalar.tem_bitcafe(local))
            self.rodar(casa, "--global")
            self.assertTrue(instalar.tem_bitcafe(geral))
            self.assertFalse(instalar.tem_bitcafe(local))
            with self.assertRaises(SystemExit):
                self.rodar(casa)
            self.rodar(casa, "--global", "--remover")
            self.assertEqual(json.loads(geral.read_text(encoding="utf-8")), {"model": "opus"})


class Http(Base):
    def setUp(self):
        super().setUp()
        t = servidor.Transmissao()
        self.cafe.publicar = t.publicar
        self.srv = servidor.Servidor(0, self.cafe, t)
        self.porta = self.srv.server_address[1]
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.addCleanup(self.srv.server_close)
        self.addCleanup(self.srv.shutdown)

    def pedir(self, metodo, caminho, corpo=None, **cab):
        c = http.client.HTTPConnection("127.0.0.1", self.porta, timeout=5)
        cab = {k.replace("_", "-"): v for k, v in cab.items()}
        if corpo is not None:
            cab.setdefault("Content-Type", "application/json")
        c.request(metodo, caminho, corpo, cab)
        r = c.getresponse()
        r.read()
        c.close()
        return r.status

    def test_rotas_e_barreiras(self):
        self.assertEqual(self.pedir("GET", "/catalogo.json"), 200)
        self.assertEqual(self.pedir("GET", "/../jogo.py"), 404)
        self.assertEqual(self.pedir("GET", "/", Host="mau.com"), 403)
        self.assertEqual(self.pedir("POST", "/api/evento", "{}", Origin="http://mau.com"), 403)
        self.assertEqual(self.pedir("POST", "/api/evento", "{}", Content_Type="text/plain"), 415)
        self.assertEqual(self.pedir("POST", "/api/evento", "[]"), 400)

    def test_so_a_vista_de_leitura_pode_ser_embutida(self):
        def quadro(caminho):
            c = http.client.HTTPConnection("127.0.0.1", self.porta, timeout=5)
            c.request("GET", caminho)
            r = c.getresponse()
            r.read()
            c.close()
            return r.getheader("Content-Security-Policy").split("frame-ancestors ")[1]
        self.assertEqual(quadro("/castelo.html?projeto=x"), "http://127.0.0.1:* http://localhost:*")
        self.assertEqual({quadro(c) for c in ("/", "/index.html", "/api/nada")}, {"'none'"})

    def test_leva_de_conexoes_ao_mesmo_tempo(self):
        """Muitos hooks chegam juntos: ninguem pode ser recusado enquanto o servidor esta ocupado."""
        srv = servidor.Servidor(0, self.cafe, servidor.Transmissao())  # sem atender: tudo fica na fila
        self.addCleanup(srv.server_close)
        for _ in range(60):
            self.addCleanup(socket.create_connection(("127.0.0.1", srv.server_address[1]), timeout=2).close)

    def rodar_hook(self, porta):
        return subprocess.run(
            [sys.executable, "-I", "-S", str(RAIZ / "hook.py")], capture_output=True, timeout=10,
            input=json.dumps({"hook_event_name": "SessionStart", "session_id": "real", "cwd": "/a/b"}).encode(),
            env={**os.environ, "BITCAFE_PORT": str(porta)})

    def test_hook_de_verdade(self):
        r = self.rodar_hook(self.porta)
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, b"", b""))
        self.assertIn("real", self.cafe.agentes)

    def decidir(self, **extra):
        """Hook real de decisao rodando em paralelo; devolve o processo."""
        h = {"hook_event_name": "PermissionRequest", "session_id": "real", "cwd": "/a/b", "tool_name": "Bash", "tool_input": {"command": "x"}, **extra}
        p = subprocess.Popen([sys.executable, "-I", "-S", str(RAIZ / "hook.py"), "decidir"], stdin=subprocess.PIPE,
                             stdout=subprocess.PIPE, env={**os.environ, "BITCAFE_PORT": str(self.porta)})
        p.stdin.write(json.dumps(h).encode())
        p.stdin.close()
        self.addCleanup(p.stdout.close)
        self.addCleanup(p.wait)
        self.addCleanup(p.kill)
        return p

    def ate(self, f):
        fim = time.time() + 8
        while time.time() < fim:
            r = f()
            if r:
                return r
            time.sleep(.05)
        self.fail("tempo esgotado")

    def pedido(self):
        return self.ate(lambda: next((a["pedido"] for a in self.cafe.retrato()["agentes"] if a["pedido"]), None))

    def com_janela(self, codigo):
        falsa = [sys.executable, "-c", "import sys; sys.stdin.read(); sys.exit(%d)" % codigo]
        real = subprocess.Popen
        return mock.patch.object(servidor.subprocess, "Popen", lambda args, **k: real(falsa, **k))

    def test_decisao_da_janela_chega_ao_claude(self):
        for codigo, esperado in ((decidir.PERMITIR, "allow"), (decidir.NEGAR, "deny")):
            p = self.decidir()
            id_ = self.pedido()
            with self.com_janela(codigo):
                self.assertEqual(self.pedir("POST", "/api/responder", json.dumps({"id": id_})), 200)
                saida = json.loads(self.ate(p.stdout.read))
            self.assertEqual(saida["hookSpecificOutput"]["decision"]["behavior"], esperado)
            self.ate(lambda: self.cafe.agentes["real"].estado == "working")

    def test_pagina_nao_consegue_aprovar(self):
        p = self.decidir()
        id_ = self.pedido()
        with self.com_janela(decidir.TERMINAL):
            for corpo in ({"id": id_, "decisao": "allow"}, {"id": id_, "ligado": True}, {"id": id_, "sempre": True}):
                self.pedir("POST", "/api/responder", json.dumps(corpo))
            time.sleep(1)
        self.assertIsNone(p.poll())
        self.assertEqual(self.cafe.agentes["real"].estado, "waiting")
        self.assertNotIn('"command"', json.dumps(self.cafe.retrato()))
        for corpo in ({"aprovar": True, "liberados": {"real": ["execução de código"]}},):
            self.pedir("POST", "/api/ajustes", json.dumps(corpo))
        self.assertEqual(self.cafe.retrato()["liberados"], {})

    def sempre(self, **extra):
        p = self.decidir(**extra)
        with self.com_janela(decidir.SEMPRE):
            self.pedir("POST", "/api/responder", json.dumps({"id": self.pedido(), "sempre": True}))
            return self.ate(p.stdout.read)

    def test_sempre_permitir_nesta_conversa(self):
        self.cafe.evento({"type": "turn.start", "session": "real", "project": "b"})
        irmao = self.decidir(agent_id="sub", tool_name="PowerShell")  # ja esperava: o mesmo clique resolve
        self.pedido()
        self.assertIn(b'"allow"', self.sempre())
        self.assertIn(b'"allow"', self.ate(irmao.stdout.read))
        self.assertEqual(self.cafe.retrato()["liberados"], {"real": ["execução de código"]})
        for extra in ({}, {"tool_input": {"command": "outro"}}, {"agent_id": "sub", "tool_name": "PowerShell"}):
            self.assertIn(b'"allow"', self.ate(self.decidir(**extra).stdout.read))
        self.pedir("POST", "/api/evento", json.dumps(hook.traduzir({"hook_event_name": "PermissionRequest", "session_id": "real", "tool_name": "Bash", "tool_input": {"command": "z"}})))
        self.assertNotEqual(self.cafe.agentes["real"].estado, "waiting")  # nem levanta a mao
        self.cafe.salvar()
        with open(self.cafe.arquivo, encoding="utf-8") as f:
            self.assertNotIn("liberados", f.read())

    def test_sempre_permitir_nao_vaza(self):
        self.sempre()
        for extra in ({"tool_name": "Write"}, {"session_id": "outra"}, {"tool_input": {"command": "ls\u202e"}}):
            p = self.decidir(**extra)
            id_ = self.pedido()
            self.assertIsNone(p.poll())
            self.srv.pedidos.encerrar(id_)
            self.assertEqual(self.ate(lambda: p.poll() is not None and [p.stdout.read()]), [b""])

    def test_voltar_a_perguntar(self):
        for desfazer in (lambda: self.pedir("POST", "/api/voltar-a-perguntar", '{"session": "real"}'), lambda: self.cafe.ajustar(aprovar=False)):
            self.sempre()
            desfazer()
            self.assertEqual(self.cafe.retrato()["liberados"], {})
            self.cafe.ajustar(aprovar=True)
            p = self.decidir()
            id_ = self.pedido()
            self.srv.pedidos.encerrar(id_)
            p.wait(5)

    def test_resposta_no_terminal_libera_o_hook(self):
        p = self.decidir()
        self.pedido()
        self.cafe.evento(hook.traduzir({"hook_event_name": "PostToolUse", "session_id": "real", "tool_name": "Bash", "tool_input": {"command": "x"}}))
        self.assertEqual(p.wait(5), 0)
        self.assertEqual(p.stdout.read(), b"")
        self.assertEqual(self.srv.pedidos.abertos, {})

    def test_aprovacao_desligada(self):
        self.cafe.ajustes["aprovar"] = False
        p = self.decidir()
        self.assertEqual(p.wait(5), 0)
        self.assertEqual(p.stdout.read(), b"")

    def test_avisa_uma_vez(self):
        vistos = []
        av = servidor.Avisos(self.cafe, lambda *a: vistos.append(a))
        self.claude("PermissionRequest", tool_name="Bash", tool_input={"description": "Instalar"})
        self.cafe.agentes["s1"].desde = time.time()
        av.pulso()
        self.assertEqual(vistos, [])
        self.cafe.agentes["s1"].desde = time.time() - 10
        av.pulso()
        av.pulso()
        self.assertEqual(vistos, [("proj precisa de você", "Instalar")])

    def test_hook_calado_com_cafe_fechado(self):
        r = self.rodar_hook(1)
        self.assertEqual((r.returncode, r.stdout, r.stderr), (0, b"", b""))


if __name__ == "__main__":
    unittest.main()
