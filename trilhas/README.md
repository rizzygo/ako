# Rizzygo Ako

As trilhas de estudo do Ako, projeto da Rizzygo All, a parte aberta e gratuita da Rizzygo.

Um site para montar seu roteiro de estudos em TI, em português e de graça. Ele mostra por onde começar, indica materiais gratuitos, traz desafios com problemas do dia a dia e dá XP e conquistas conforme você pratica.

Acesse em **https://ako.rizzygo.com.br/trilhas/**

A primeira trilha é **Primeiros passos em TI**: 16 tópicos em 6 etapas, do "como estudar" até um primeiro projeto publicado no GitHub. No fim, a trilha se divide em seis caminhos: infraestrutura e cloud, desenvolvimento, dados, QA, segurança e produto.

A segunda trilha é **Platform Engineering**: 15 tópicos em 6 etapas, para quem já tem a base de infraestrutura. Ela mostra onde DevOps e SRE se encontram e termina com uma mini plataforma publicada no GitHub. Acesse em **https://ako.rizzygo.com.br/trilhas/?trilha=platform-engineering**

A terceira é **Desenvolvimento**: 11 tópicos em 6 etapas, para quem escolheu programar. Começa entendendo o pedido, passa por HTML, CSS, JavaScript, HTTP, SQL, testes e arquitetura, e termina no projeto "Qual é o B.O.?". Acesse em **https://ako.rizzygo.com.br/trilhas/?trilha=desenvolvimento**

A quarta é **Habilidades humanas**: 10 tópicos em 5 etapas, sobre entender o problema, comunicar, feedback, emoção sob pressão, prioridade e ensino. Ela cruza todas as outras: a Primeiros passos, a Platform Engineering, a Desenvolvimento e os mapas de Produto e Desenvolvimento apontam para ela. Cada tópico traz a seção "Na sua altura", com uma pergunta para cada cargo. Acesse em **https://ako.rizzygo.com.br/trilhas/?trilha=habilidades-humanas**

A spec das trilhas que se cruzam está em [`specs/trilhas-que-se-cruzam.md`](specs/trilhas-que-se-cruzam.md).

## Mais de uma trilha

Cada trilha tem um arquivo em `dados/` e abre pelo parâmetro `?trilha=` no endereço. Sem o parâmetro, abre a Primeiros passos. O progresso de cada trilha fica numa chave própria do navegador (`rizzygo-trilhas-v1` para a Primeiros passos e `rizzygo-trilha-<id>-v1` para as outras) e é exportado em arquivo próprio.

Para criar uma trilha nova:

1. Crie `dados/<id>.json` com os mesmos campos da Primeiros passos e `"areas": []`. Só a Primeiros passos tem áreas.
2. campos opcionais da trilha: `mapa_fim` (a frase no pé do mapa), `inicio` (título, texto, rótulos do mini mapa e a lista "Para quem é"), `momentos` e `ja_sei` (as perguntas de Montar meu roteiro), `cor` e `mapa_antes` (os nós da primeira seção do mapa, que podem apontar para tópicos da Primeiros passos, para o tópico de outra trilha com `"trilha"` e `"topico"`, ou para um mapa com `"mapa"`). No tópico, o campo opcional `alturas` traz uma pergunta para cada cargo (Júnior, Pleno, Sênior, Especialista, Tech lead e Gestão, nessa ordem) e aparece como "Na sua altura". Um recurso pode apontar para outra trilha com `./?trilha=<id>#/t/<tópico>`.
3. Registre a trilha na lista `TRILHAS` de `app.js`, de `mapas/mapas.js` e de `/conta.js` (para o progresso ir para a conta), e em `OUTRAS_TRILHAS` do `validar.py`. O mapa da trilha sai sozinho das etapas e tópicos.
4. Se a trilha continua uma área, ponha `"trilha"` e `"trilha_nome"` na área da Primeiros passos. O tópico Escolha seu próximo caminho passa a mostrar o link.

## Como o site funciona

- **Sem cadastro:** o progresso fica salvo só no navegador de quem usa. Na página de conquistas dá para exportar e importar o progresso por arquivo.
- **Compartilhamento e busca:** toda página tem og:image (gerada por `node icones/og/gerar.js`), link canônico e, nas lições e na trilha, dados estruturados do schema.org. O `sitemap.xml` e o `robots.txt` ficam na raiz. Página nova entra no sitemap.
- **Mapas ligados às trilhas:** um nó de mapa com `topico` e `trilha` aponta para o tópico daquela trilha. No mapa de infraestrutura, Docker, Kubernetes, Terraform, CI/CD, GitOps, observabilidade e SRE levam ao tópico da Platform Engineering, que aprofunda o assunto.
- **Contagem de visitas sem cookie:** toda página HTML do site (trilhas, materiais, mapas e Favos) carrega o script do Cloudflare Web Analytics antes do `</body>`. Ele conta visitas sem cookie e sem dado pessoal. Página nova copia o mesmo trecho.
- **Sem build:** HTML, CSS e JavaScript puros. Todo o conteúdo fica num arquivo só, o `dados/primeiros-passos.json`.
- **Estudar com IA:** cada tópico tem o botão Copiar prompt, que junta o método da skill [estudar-junto](https://github.com/rizzygo/favos/tree/main/plugins/favo-estudo/skills/estudar-junto) com o resumo, o essencial e o checklist do tópico. A pessoa cola no ChatGPT, no Claude, no Gemini ou na IA que usa. O método vem de `prompts/estudar-junto.txt` dos Favos, baixado ao abrir o tópico. Sem rede, o site usa um resumo do método. O prompt não leva nada do progresso.
- **Desafios sorteados:** cada tópico tem um banco de 6 perguntas, e cada tentativa sorteia 3. Quem refaz o desafio não decora as respostas.
- **Revisão rápida:** depois de começar dois tópicos, a pessoa pode fazer revisões com 5 perguntas sorteadas do que já estudou. A revisão não vale XP, mas três revisões com pelo menos 4 acertos dão a conquista Memória afiada.
- **XP por prática:** cada tópico vale até 90 XP. São 20 pelo checklist completo, 30 pelo desafio (2 de 3 acertos), 10 por acertar tudo de primeira, 10 por responder à pergunta Ako e 20 por explicar o assunto para outra pessoa.

## Mapas das áreas

Em [mapas](https://ako.rizzygo.com.br/trilhas/mapas/) ficam os mapas em grafo de cada caminho do fim da trilha: infraestrutura e cloud, desenvolvimento, dados, QA, segurança e produto. Há também um mapa da própria trilha Primeiros passos. Cada mapa vai do que a trilha já ensina até o nível de quem procura a primeira vaga na área, sem descer para assuntos avançados.

Clicando num tópico, a pessoa vê um resumo, um exercício, os links para o tópico e para a lição do Ako, e materiais gratuitos. Ela pode marcar o tópico como "Estudando" ou "Já estudei". O painel também tem o botão Copiar prompt, de Estudar com IA, com o resumo e o exercício do nó. Nos tópicos que já existem na trilha, o progresso vem da própria trilha.

O conteúdo fica em `dados/mapas.json`, um mapa por área, dividido em seções:

```json
{ "id": "shell-script", "titulo": "Shell script", "nivel": "essencial", "topico": "terminal", "licao": "linha-de-comando.html",
  "resumo": "Uma ou duas frases.", "pratica": "Um exercício curto.",
  "recursos": [{ "titulo": "...", "fonte": "...", "url": "https://...", "idioma": "en" }] }
```

- `nivel` é `essencial` (padrão) ou `opcional`. Opcional aparece com borda tracejada.
- `topico` liga ao tópico da trilha, e `licao`, a um arquivo de `materiais/`. Os dois são opcionais.
- Só entram materiais gratuitos, e todo link é aberto e conferido antes de entrar no arquivo.

## Materiais em português

O Ako escreve lições próprias em português, na pasta [materiais](materiais), para os tópicos em que o melhor material gratuito só existia em inglês ou era um texto solto de blog. Elas são textos originais, não traduções, e dão crédito aos materiais que serviram de base.

| Lição | Tópico |
|---|---|
| [Como estudar tecnologia](materiais/como-estudar.html) | Como estudar tecnologia |
| [As áreas da TI e o que cada pessoa faz](materiais/areas-da-ti.html) | As áreas da TI e as carreiras |
| [Inglês para ler documentação](materiais/ingles-para-ti.html) | Inglês para ler documentação |
| [Linha de comando para iniciantes](materiais/linha-de-comando.html) | Terminal |
| [Linux básico, na prática](materiais/linux-basico.html) | Linux básico |
| [Redes na prática: IP, DNS e portas](materiais/redes-na-pratica.html) | Redes |
| [Como a web funciona, do clique à página](materiais/como-a-web-funciona.html) | Como a web funciona |
| [Primeiros passos no GitHub](materiais/primeiros-passos-github.html) | Git e GitHub |
| [IA com responsabilidade, no estudo e no trabalho](materiais/ia-com-responsabilidade.html) | Usar IA com responsabilidade |
| [Segurança digital no dia a dia](materiais/seguranca-digital.html) | Segurança digital básica |
| [Comunicação no trabalho de tecnologia](materiais/comunicacao-no-trabalho.html) | Comunicação e trabalho em equipe |
| [Seu primeiro projeto no GitHub, do zero ao link](materiais/primeiro-projeto.html) | Seu primeiro projeto no GitHub |
| [Platform Engineering: onde DevOps e SRE se encontram](materiais/platform-engineering.html) | DevOps, SRE e Platform Engineering |
| [Plataforma como produto: clientes, golden paths e portal](materiais/plataforma-como-produto.html) | Plataforma como produto interno e Golden paths |
| [Kubernetes na colmeia](materiais/kubernetes-na-colmeia.html) | Kubernetes: o essencial (e Funções e contêineres gerenciados, na Cloud) |
| [SLI, SLO e error budget, com contas](materiais/slo-e-error-budget.html) | SLI, SLO e error budget |
| [Incidentes e postmortem sem culpa](materiais/incidentes-e-postmortem.html) | Incidentes e postmortem sem culpa |
| [Qual é o B.O.? Entender o problema antes do código](materiais/qual-e-o-bo.html) | Qual é o B.O.?, Perguntar e escutar, Do pedido à spec e o projeto final da Desenvolvimento |
| [Arquitetura para crescer: fatias, decisões e IA](materiais/arquitetura-para-crescer.html) | Arquitetura para crescer, com IA junto |

## Materiais pagos, sempre opcionais

Todo tópico dá para concluir só com materiais gratuitos. Quando existe um curso, livro ou certificação paga que vale o investimento, ele aparece numa seção separada do tópico, "Para ir além, se quiser investir". Só entram opções acessíveis e bem avaliadas, com a nota e o número de avaliações conferidos na fonte.

## Três jeitos de contribuir com o conteúdo

1. **Sugerir um material gratuito:** abra uma [issue](https://github.com/rizzygo/ako/issues) com o link, o tópico e uma frase sobre o que a pessoa encontra ali.
2. **Corrigir ou melhorar um tópico:** edite o `dados/primeiros-passos.json` pelo navegador (ícone de lápis) e mande um pull request. O passo a passo está no [CONTRIBUTING.md](../CONTRIBUTING.md).
3. **Propor uma trilha nova**, por exemplo Cloud e DevOps ou Dados: abra uma issue com as etapas e os tópicos que você imagina.

## O que cada tópico tem no arquivo

```json
{
 "id": "terminal",
 "etapa": "maquina",
 "titulo": "Terminal: a linha de comando",
 "horas": 4,
 "areas": ["infra", "seguranca", "dev"],
 "resumo": "Um parágrafo curto explicando o assunto.",
 "essencial": ["De três a cinco pontos que a pessoa precisa saber."],
 "checklist": ["Quatro ações práticas, escritas no passado: Abri o terminal e rodei pwd"],
 "recursos": [{ "titulo": "...", "fonte": "...", "url": "https://...", "tipo": "curso", "idioma": "pt-BR", "gratuito": "sim", "nota": "O que a pessoa encontra ali." }],
 "quiz": [{ "pergunta": "Um problema do dia a dia", "opcoes": ["A", "B", "C", "D"], "correta": 1, "explicacao": "Por que a resposta certa é a certa." }],
 "pergunta_ako": "Uma pergunta para a pessoa questionar o próprio jeito de aprender."
}
```

- `areas` liga o tópico aos caminhos do fim da trilha (`infra`, `dev`, `dados`, `qa`, `seguranca`, `produto`). Esses tópicos ganham a etiqueta "Para o seu caminho".
- `correta` é a posição da resposta certa, contando a partir de zero.
- Texto entre crases, como `` `git status` ``, aparece formatado como comando.

## Combinados para o conteúdo

- **Escreva para quem está começando:** frases curtas e todo termo técnico explicado na primeira vez.
- **Materiais gratuitos primeiro, sempre conferidos:** abra o link antes de sugerir. Se estiver em inglês, use `"idioma": "en"`. Se só o certificado for pago, escreva `"gratuito": "sim, certificado pago"`. Material pago começa com `não`, como `"gratuito": "não, livro impresso ou e-book"`, e vai para a seção de opções pagas. Diga na `nota` a avaliação e onde ela foi conferida.
- **Desafios com problemas reais:** cada tópico precisa de pelo menos 3 perguntas, e o ideal são 6, para o sorteio variar. Cada uma traz uma situação do dia a dia, quatro alternativas plausíveis, uma certa e uma explicação que ensina. Varie a posição da resposta certa.
- **Rode o verificador antes de mandar:** `python3 trilhas/validar.py` aponta erros de formato.

## Testar no seu computador

O navegador bloqueia a leitura do JSON quando o arquivo é aberto direto do disco. Suba um servidor local na pasta `trilhas`:

```bash
cd trilhas
python3 -m http.server 8000
```

**Antes de rodar**

1. **O que muda:** nada no projeto. O comando só serve os arquivos da pasta em http://localhost:8000 enquanto estiver aberto.
2. **Como desfazer:** aperte Ctrl+C no terminal.
3. **Como saber que deu certo:** abra http://localhost:8000 e a página inicial da trilha aparece.

---

**Danilo Rizzo · Rizzygo**

*Sou Zy: domino o ofício, questiono o jeito, caminho junto.*
