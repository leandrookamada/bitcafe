"""Janela que mostra um pedido de permissao por inteiro e devolve a decisao.

Roda fora da pagina de proposito: quem decide e o clique da pessoa nesta janela. Um
agente com acesso ao terminal consegue no maximo faze-la aparecer.
Entrada: JSON no stdin. Saida: codigo 10 permite, 11 permite sempre este tipo de pedido
nesta conversa, 20 nega, outro deixa para o terminal.
"""
import json
import sys
import unicodedata

PERMITIR, SEMPRE, NEGAR, TERMINAL = 10, 11, 20, 0
TIPOS = {"Bash": "execução de código", "PowerShell": "execução de código",
         **dict.fromkeys(("Edit", "Write", "MultiEdit", "NotebookEdit"), "edição de arquivos")}


def tipo(tool):
    """O que "sempre permitir" libera quando o pedido e desta ferramenta."""
    return TIPOS.get(tool) or "uso de " + tool


def visivel(texto):
    """Mostra caracteres invisiveis ou que invertem o texto, usados para disfarcar comandos."""
    saida, suspeito = [], False
    for c in texto.replace("\r\n", "\n"):
        if c in "\n\t" or unicodedata.category(c) not in ("Cc", "Cf", "Co", "Cs", "Zl", "Zp"):
            saida.append(c)
        else:
            saida.append("⟦U+%04X⟧" % ord(c))
            suspeito = True
    return "".join(saida), suspeito


def descrever(tool, entrada):
    partes = []
    ordem = ["command", "file_path", "notebook_path", "url", "old_string", "new_string", "content"]
    for k in sorted(entrada, key=lambda k: (ordem.index(k) if k in ordem else 99, k)):
        v = entrada[k]
        partes.append("%s:\n%s" % (k, v if isinstance(v, str) else json.dumps(v, ensure_ascii=False, indent=2)))
    return "\n\n".join(partes) or "(sem parâmetros)"


def janela(p):
    import tkinter as tk
    papel, tinta, fraca, vinho, creme = "#f4ead2", "#3a2519", "#725a42", "#7d3431", "#fff3d9"
    raiz = tk.Tk()
    raiz.withdraw()  # so aparece pronta, em mostrar()
    raiz.title("BitHogwarts: pedido de permissão")
    raiz.configure(bg=papel, padx=18, pady=14)
    raiz.attributes("-topmost", True)
    raiz.resultado = TERMINAL
    fonte = ("Segoe UI", 11)
    tk.Label(raiz, text="%s quer usar %s" % (p["nome"], p["tool"]), bg=papel, fg="#85521a",
             font=("Georgia", 15, "bold italic")).pack(anchor="w")
    texto, suspeito = visivel(descrever(p["tool"], p["input"]))
    nota = "Leia tudo antes de permitir."
    if suspeito:
        nota = "Atenção: há caracteres invisíveis neste pedido, marcados com ⟦ ⟧."
    tk.Label(raiz, text=nota, bg=papel, fg="#a63a22" if suspeito else fraca, font=fonte).pack(anchor="w", pady=(2, 8))
    quadro = tk.Frame(raiz)
    quadro.pack(fill="both", expand=True)
    caixa = tk.Text(quadro, width=92, height=min(24, max(6, texto.count("\n") + 3)), wrap="char", font=("Consolas", 11),
                    bg="#fffaf0", fg=tinta, padx=10, pady=8, relief="flat")
    barra = tk.Scrollbar(quadro, command=caixa.yview)
    barra.pack(side="right", fill="y")
    caixa.pack(side="left", fill="both", expand=True)
    caixa.insert("1.0", texto)
    caixa.configure(state="disabled")
    botoes = tk.Frame(raiz, bg=papel)
    botoes.pack(fill="x", pady=(12, 0))

    def sair(r):
        raiz.resultado = r
        raiz.destroy()
    def botao(texto, r, forte=False, **k):
        return tk.Button(botoes, text=texto, font=fonte, bg=vinho if forte else "#fbf5e4", fg=creme if forte else tinta,
                         disabledforeground="#c9a596" if forte else "#a8977c", relief="groove", padx=10, command=lambda: sair(r), **k)
    realce = bool(p.get("realce")) and not suspeito  # a pessoa ja veio pelo "Sempre permitir" do chat
    raiz.permitir = botao("Permitir esta vez", PERMITIR, not realce, state="disabled")
    raiz.sempre = None if suspeito else botao("Sempre permitir nesta conversa", SEMPRE, realce, state="disabled")
    raiz.negar = botao("Negar", NEGAR)
    raiz.depois = botao("Decidir no terminal", TERMINAL)
    raiz.permitir.pack(side="left")
    if raiz.sempre:
        raiz.sempre.pack(side="left", padx=(8, 0))
        tk.Label(raiz, text="Sempre permitir libera %s nesta conversa e nos subagentes dela, sem mostrar cada pedido antes. "
                 "Vale até o castelo fechar, e você pode desfazer na própria conversa." % tipo(p["tool"]),
                 bg=papel, fg=fraca, font=("Segoe UI", 10), justify="left", wraplength=720).pack(anchor="w", pady=(10, 0))
    raiz.negar.pack(side="left", padx=8)
    raiz.depois.pack(side="right")
    fim = {"tempo": False, "lido": False}

    def liberar():
        if fim["tempo"] and fim["lido"]:
            for b in filter(None, (raiz.permitir, raiz.sempre)):
                b.configure(state="normal")

    def rolou(a, b):
        barra.set(a, b)
        if float(b) >= .999:  # so libera depois de chegar ao fim do texto
            fim["lido"] = True
            liberar()
    caixa.configure(yscrollcommand=rolou)

    def passou():
        fim["tempo"] = True
        liberar()
    raiz.after(900, passou)  # evita clique sem querer
    raiz.bind("<Escape>", lambda _: sair(TERMINAL))
    return raiz


def mostrar(raiz):
    raiz.update_idletasks()  # ja no tamanho final
    raiz.deiconify()
    raiz.lift()
    raiz.depois.focus_set()


if __name__ == "__main__":
    pedido = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    j = janela(pedido)
    mostrar(j)
    j.mainloop()
    sys.exit(j.resultado)
