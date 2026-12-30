# BitHogwarts

Hogwarts em 8-bit, que mostra seus agentes do Claude Code, do GPT (Codex) e do Gemini (Antigravity) trabalhando no Salão Principal. Cada sessão ou
subagente entra pela porta, escolhe uma mesa, abre o notebook e levanta a mão quando
precisa de você.

Precisa só de Python 3.9 ou mais novo. Não há nada para instalar com `pip` ou `npm`.

## Usar

```
python servidor.py --demo      # 14 agentes simulados, para conhecer
python instalar.py --global    # liga os hooks em todas as suas sessões
python servidor.py             # abre o castelo em http://127.0.0.1:4747
```

Para acompanhar mudanças no código, use `python servidor.py --demo --ao-vivo`: a página
recarrega sozinha a cada alteração.

`python instalar.py` sem `--global` liga só as sessões abertas nesta pasta.
`python instalar.py --global --remover` desfaz. O instalador preserva seus outros hooks e
guarda uma cópia do arquivo antes de mexer. Se mover a pasta do projeto, instale de novo.

## O que cada coisa significa

| Na tela | No Claude Code |
|---|---|
| Entra pela porta | Sessão aberta ou subagente criado |
| Mesa individual ou balcão de poções | Sessão sozinha |
| Mesa de grupo | Sessão junto com seus subagentes |
| `...` sobre a cabeça ou código na tela | Trabalhando |
| Mão levantada e `!` | Pede permissão, faz uma pergunta ou tem um plano para revisar |
| Comemora, e o elfo doméstico leva uma cerveja amanteigada | Terminou a tarefa |
| Cochila | Parado há mais de 4 minutos |
| `Sem novidade há…` no painel | Trabalhando sem nenhum evento há mais de 8 minutos |

A etiqueta mostra o personagem em cima e, embaixo, o projeto (nos subagentes, o tipo), ou o que você deu à conversa ao renomeá-la. Clique num
agente para abrir a conversa dele ao lado do castelo.

O salão tem velas flutuantes, o Chapéu Seletor, que manda um aluno por vez para uma das quatro casas, e a porta da Sala Precisa, que é só cenário.
O Chapéu Seletor é uma peça como as outras. Mesas, móveis, plantas, tapetes e quadros são comprados por unidade, quantas você quiser. Em **Arrumar**
(`A`) você arrasta cada peça, vira (`V`), guarda (`Delete`) ou move com as setas. O castelo só aceita
lugares que não fecham o caminho até uma mesa. Quem está sentado vai junto com a mesa. Peças compradas antes da mudança continuam suas.

Atalhos: `1` `2` `3` trocam de andar, `L` loja, `G` progresso, `P` painel, `N` nova conversa,
`Ctrl+K` busca, `Esc` fecha a conversa.

O salão começa com 33 lugares, e cada mesa a mais aumenta a conta. A Biblioteca (14) e a Torre de Astronomia
(12) são compradas na loja e ganham abas no topo, com `!` quando alguém lá precisa de você. A torre enche com tempo bom, e
todos entram quando chove. Quem não encontra vaga espera em pé até alguém sair.

A arte é desenhada por código, sem arquivos de imagem: materiais e objetos em `web/arte.js`,
salão e luz em `web/mapa.js`, mezanino e terraço em `web/andares.js`, avatares em `web/sprites.js`, datas especiais em
`web/festas.js`.

## Escolher quem entra

Na aba **Agora**, **Quem entra** tem duas opções:

- **Todas as sessões abertas**: qualquer sessão do Claude Code entra sozinha. GPT e Gemini entram quando começam a trabalhar.
- **Só as que eu escolher**: o castelo mostra apenas as conversas em que você clicou em **Levar**, na aba
  **Conversas**. As outras continuam funcionando, mas não aparecem, não avisam e não rendem moedas.

Quem você leva fica no castelo mesmo com a conversa fechada, até você tirar. Cabem 59. Com a segunda
opção ligada, abrir ou escrever numa conversa pelo castelo também a coloca lá dentro.

## Mostrar o castelo no painel de outro projeto

`/castelo.html?projeto=nome-da-pasta` mostra o castelo só com os agentes que rodam naquela pasta ou dentro
dela. Aceita vários nomes, separados por vírgula. É só para olhar, e pode entrar num `iframe` de outra página
aberta nesta máquina:

```html
<iframe src="http://127.0.0.1:4747/castelo.html?projeto=meu-projeto"></iframe>
```

## Sem instalar os hooks

Sem `instalar.py`, as sessões do Claude Code entram mesmo assim, em até 5 segundos, pelo registro que o próprio Claude
Code mantém. Dá para ver se estão trabalhando, esperando você ou paradas. Os hooks acrescentam o que
cada uma faz, os subagentes, as moedas e o botão de permitir ou negar.

## GPT e Gemini

O castelo lê o que os dois guardam nesta máquina: o Codex em `~/.codex/sessions` e o Antigravity em
`~/.gemini/antigravity` e `~/.gemini/antigravity-cli`. Dá para ler, buscar, organizar, exportar, levar ao castelo e abrir no
terminal (`codex resume` e `agy --conversation`). Não precisa instalar hooks para eles.

O que não dá:

- Os chats dos sites chatgpt.com e gemini.google.com ficam nos servidores deles e não aparecem aqui.
- Escrever para eles pelo castelo. Para responder, use **Abrir no terminal**.
- Ver quando pedem permissão: eles aparecem trabalhando ou parados, sem levantar a mão.
- Ler sessões antigas que o Codex compactou em `.zst`.

O formato desses arquivos não é documentado e pode mudar. Foi conferido com o Codex 0.175.

## Conversas

A aba **Conversas** organiza as sessões desta máquina (as conversas do
claude.ai ficam nos servidores da Anthropic e não aparecem aqui): busca no texto (Ctrl+K),
fixar, renomear, pastas, etiquetas, arquivar, ações em várias de uma vez, ler, exportar em
Markdown, continuar num terminal novo e começar outra num projeto conhecido.

Você também escreve para o Claude por ali e acompanha a resposta. O castelo roda o comando
`claude -p` na pasta da conversa, com sua conta e suas permissões: gasta tokens como no
terminal, e o que precisar de aprovação levanta a mão. Conversas abertas em outra janela só
aceitam mensagem numa cópia, para as duas não se atrapalharem. A cópia entra no castelo como outro
agente, com o nome `Cópia: …`, e sai quando termina de responder. Na lista, ela fica embaixo da
original e pode ser arquivada com um clique. O Claude não consegue fazer
perguntas de múltipla escolha por esse caminho. Fechar o castelo pode interromper a resposta em curso.

O BitHogwarts só lê os arquivos do Claude Code, do Codex e do Antigravity. Nomes, pastas e etiquetas ficam em
`data/organizacao.json` e valem só no castelo. Não há botão de apagar: use arquivar.

## Permitir ou negar pelo castelo

Quando um agente pede permissão, **Ver e decidir** abre uma janela do Windows com o pedido
completo. O botão Permitir só libera depois que você rola até o fim. O terminal continua
mostrando o mesmo pedido, e vale a resposta que chegar primeiro. A decisão só pode ser
tomada na janela: a página e a API não conseguem aprovar nada. Perguntas e planos
continuam sendo respondidos no terminal. Dá para desligar em Ajustes.

**Sempre permitir**, no chat ou na janela, libera de uma vez um tipo de pedido naquela conversa e
nos subagentes dela: execução de código (Bash e PowerShell), edição de arquivos ou uma outra
ferramenta. Você confirma na janela uma vez e os próximos passam direto, sem você ver o comando
antes. Pedidos com caracteres invisíveis continuam perguntando. A liberação fica só na memória: vale
até o castelo fechar ou reiniciar, e **Voltar a perguntar**, no chat, desfaz na hora.

## Avisos e início com o Windows

```
python servidor.py --bandeja                       # ícone perto do relógio, com avisos
python instalar.py --iniciar-com-windows           # abre sozinho ao entrar no Windows
python instalar.py --iniciar-com-windows --remover # desfaz
```

## Hora e clima

O castelo segue o relógio do computador (amanhecer, dia, entardecer e noite). O clima é
aleatório: cada um dura entre 8 e 45 minutos e nunca se repete em seguida. As chances
ficam no começo de `jogo.py`. Em Ajustes dá para fixar os dois ou usar o clima real de uma
cidade; nesse caso, o nome e a posição aproximada dela vão para o Open-Meteo.

O castelo se enfeita sozinho para o Réveillon (30/12 a 1/1, com fogos), em junho (bandeirinhas) e em
outubro (abóboras). Em Ajustes dá para escolher uma data ou desligar.

## Recursos

| Trabalho | Ganho |
|---|---|
| Ferramenta concluída | 2 sicles |
| 10 segundos de trabalho | 1 sicle |
| Tarefa concluída com uso de ferramenta | 15 sicles e 1 galeão |
| Subagente concluído com uso de ferramenta | 10 sicles e 1 galeão |

Metas do dia, conquistas e o resumo por projeto ficam em **Progresso**, com o custo
estimado que o Claude Code grava em cada conversa. Elas premiam
tarefas concluídas e respostas rápidas suas, não volume de uso, para não incentivar gasto
de tokens. Alguns itens só vêm com conquistas.

Tarefas concluídas também sobem o nível do castelo, que traz visitas especiais e libera itens
exclusivos na loja.

Preços ficam em `web/catalogo.json` e ganhos no começo de `jogo.py`. O progresso fica em
`data/progresso.json`.

## Tokens e privacidade

- Só as mensagens que você envia pelo castelo gastam tokens.
- Os hooks são scripts locais que não acrescentam nada à conversa: gasto de tokens zero. A
  exceção é negar um pedido pela janela, que envia uma frase curta ao Claude.
- Vão para o castelo: nome da pasta, tipo do agente, ferramenta e um resumo curto (a descrição
  do comando, o nome do arquivo ou a pergunta).
- O pedido de permissão completo vai para o servidor local para ser mostrado na janela. Fica
  só na memória, some quando é respondido e não aparece na página.
- A aba Conversas lê o texto das suas sessões e o mantém na memória do servidor local.
- O servidor só aceita conexões desta máquina.

## Limites conhecidos

- O Claude Code não avisa quando uma permissão é respondida. A mão baixa quando a
  ferramenta termina ou, se você negar, na ação seguinte do agente.
- Ao reabrir, o castelo reencontra as sessões abertas com atividade recente. Subagentes só voltam
  a aparecer na próxima atividade.

## Sobre o tema

Projeto de fã, sem fins lucrativos e sem ligação com os donos da marca Harry Potter. Toda a arte é desenhada por código neste projeto.
Por dentro, os nomes `cafe` e `bitcafe` foram mantidos: hooks, variáveis e progresso continuam valendo.

## Testes

`python -m unittest discover -s tests` e, com o servidor aberto, `/teste.html`.
