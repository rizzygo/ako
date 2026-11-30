# Spec: Kubernetes na colmeia

## Problema

O tópico "Kubernetes: o essencial" só tinha texto e links. Quem está começando lê "o controller reconcilia o estado desejado" e não forma a imagem do que acontece no cluster. O projeto aberto [Kubernetes Visual](https://github.com/andrentfs/kubernetes-visual) mostra que diagramas animados ajudam, mas o Ako precisa de uma versão com a cara dele, em português e ligada às trilhas.

## Resultado esperado

Uma lição visual em `materiais/kubernetes-na-colmeia.html`, com a arte isométrica do Kubernetes Visual (blocos que caem no lugar, tráfego andando nas setas, câmera que acompanha a cena): 11 cenas guiadas e um laboratório livre onde a pessoa apaga Pods, derruba nodes, escala e troca de versão.

## Fora do escopo

- Terminal `kubectl` simulado, simulados de prova (KCNA, CKA) e versão em inglês.
- Copiar textos ou cenas do Kubernetes Visual. Do projeto vem só a arte do palco: o motor de desenho foi adaptado do código dele (MIT), com o aviso de copyright no topo do `colmeia.js` e o crédito na lição.
- Guardar o progresso na conta. As cenas vistas ficam só no navegador (`rizzygo-colmeia-vistas`).

## Critérios de aceite

- As 11 cenas avançam pelos botões e pelas setas do teclado, e `#cena/<id>/<passo>` abre direto num passo.
- No laboratório, Pod apagado volta, node fora do ar tira os Pods dele depois de uma espera, e o rolling update troca um Pod por vez sem deixar o Service vazio.
- Sem rolagem lateral da página em 360 px. O palco acompanha o tema claro ou escuro; o resto segue o `ds/`.
- Com "reduzir movimento" ligado, nada desliza nem pisca.
- A lição aparece no tópico `kubernetes` da Platform Engineering, no tópico `cloud-containers` da Cloud, no nó `kubernetes` do mapa de infraestrutura e na lista de materiais.

## Como conferir

```sh
scripts/validar
scripts/previa   # abra /trilhas/materiais/kubernetes-na-colmeia.html
```

Confira no computador e no celular, claro e escuro. No laboratório: derrube o node-1, peça a v2 e veja Pods novos surgirem nos outros nodes.

## Como funciona

- `colmeia/colmeia.js`: desenha um estado em blocos isométricos e anima a troca entre estados. Cada peça tem um `id`: peça que continua desliza, peça nova cai no lugar, peça que sai some. A câmera enquadra o que está na cena. Setas com `fluxo` levam pacotes de tráfego.
- `colmeia/cenas.js`: as cenas. Cada passo tem `t` (texto), `cod` (YAML ou terminal, opcional) e `e` (estado). O estado aceita `cp` (control plane, com `hi` nos componentes em destaque), `nos`, `pods` (`no: null` deixa o Pod na fila de Pending), `kubectl`, `usuarios`, `ingress`, `svc`, `objs` (ConfigMap, Secret, HPA, PVC), `pv` e `setas` (`[de, para, {fluxo|fraca}]`).
- `colmeia/guia.js`: navegação das cenas. `colmeia/laboratorio.js`: a simulação, um passo a cada 700 ms, só com o laboratório na tela.
- Sem biblioteca e sem build, como o resto do Ako.

## Decisões ligadas

Nenhuma ADR nova: segue o padrão de lição própria em `materiais/`.
