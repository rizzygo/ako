/* Kubernetes na colmeia: as cenas guiadas. Cada cena tem passos; cada passo tem o texto,
   um trecho opcional de YAML ou de terminal e o estado que o palco desenha. */
(function () {
  'use strict';

  // Atalhos para montar o estado.
  function nos(st, quantos) {
    st = st || {};
    return ['n1', 'n2', 'n3'].slice(0, quantos || 3).map(function (id, i) {
      var s = st[id] || 'ok';
      return { id: id, nome: 'node-' + (i + 1), st: s === 'hi' ? 'ok' : s, hi: s === 'hi' };
    });
  }
  function pod(id, no, slot, o) {
    o = o || {};
    return { id: id, no: no, slot: slot, v: o.v || 1, st: o.st || 'ok', r: o.r, hi: o.hi };
  }
  function cp(hi) { return { hi: hi || [] }; }
  function tres(o) {
    o = o || {};
    return [pod('a', 'n1', 2, o.a), pod('b', 'n2', 4, o.b), pod('c', 'n3', 1, o.c)];
  }
  function para(de, ids, extra) { return ids.map(function (id) { return [de, id, extra]; }); }
  var FLUXO = { fluxo: true };

  var CENAS = [
    {
      id: 'porque', titulo: 'Por que um servidor só não basta',
      passos: [
        {
          t: 'Sua loja roda em contêineres num servidor só. Funciona bem, até o dia em que esse servidor cai.',
          e: { nos: nos({}, 1), pods: [pod('a', 'n1', 2), pod('b', 'n1', 5)], usuarios: 2, setas: para('usuarios', ['a', 'b'], FLUXO) }
        },
        {
          t: 'Servidor fora, loja fora. E alguém precisa acordar de madrugada para subir tudo de novo, na mão.',
          e: { nos: nos({ n1: 'caido' }, 1), pods: [pod('a', 'n1', 2, { st: 'erro' }), pod('b', 'n1', 5, { st: 'erro' })], usuarios: 2 }
        },
        {
          t: 'Com três servidores, dá para espalhar cópias da loja. Só que agora alguém precisa decidir onde cada contêiner roda, subir de novo o que cair e dividir o tráfego.',
          e: { nos: nos(), pods: tres(), usuarios: 2 }
        },
        {
          t: 'Esse alguém é o Kubernetes. Você descreve o que quer e ele cuida do resto, o tempo todo. Aqui, o cluster é uma colmeia: cada node é um favo e cada Pod é uma célula.',
          e: { cp: cp(['api', 'etcd', 'sched', 'ctrl']), nos: nos(), pods: tres(), usuarios: 2 }
        }
      ]
    },
    {
      id: 'anatomia', titulo: 'As partes do cluster',
      passos: [
        {
          t: 'Um cluster tem duas partes. O control plane decide. Os nodes trabalham: é neles que os contêineres rodam.',
          e: { cp: cp(['api', 'etcd', 'sched', 'ctrl']), nos: nos() }
        },
        {
          t: 'Tudo passa pelo API server. O kubectl, os painéis e os próprios componentes do cluster conversam com ele, e só com ele.',
          cod: 'kubectl get nodes',
          e: { cp: cp(['api']), nos: nos(), kubectl: { hi: true }, setas: [['kubectl', 'api', FLUXO]] }
        },
        {
          t: 'O etcd guarda o estado do cluster: o que existe e o que foi pedido. Perdeu o etcd sem backup, perdeu o cluster.',
          e: { cp: cp(['etcd']), nos: nos(), kubectl: {}, setas: [['api', 'etcd', FLUXO]] }
        },
        {
          t: 'O scheduler escolhe o node de cada Pod novo. Ele compara a CPU e a memória que o Pod pede com o espaço que sobra em cada node, e respeita as regras que você definiu.',
          e: { cp: cp(['sched']), nos: nos({ n2: 'hi' }), pods: [pod('a', 'n2', 1, { st: 'novo' })], setas: [['sched', 'a']] }
        },
        {
          t: 'Os controllers comparam o que foi pedido com o que está rodando e corrigem a diferença. Esse vai e volta sem fim se chama loop de reconciliação.',
          e: { cp: cp(['ctrl']), nos: nos(), pods: tres(), setas: [['ctrl', 'api'], ['api', 'etcd', { fraca: true }]] }
        },
        {
          t: 'Em cada node, o kubelet recebe as ordens e sobe os contêineres pelo container runtime, como o containerd. O kube-proxy cuida da rede dos Services.',
          e: { cp: cp(), nos: nos({ n1: 'hi', n2: 'hi', n3: 'hi' }), pods: tres(), setas: para('api', ['n1', 'n2'], { fraca: true }) }
        }
      ]
    },
    {
      id: 'deploy', titulo: 'Pod e Deployment',
      passos: [
        {
          t: 'Você quase nunca cria um Pod na mão. Você escreve um Deployment pedindo três cópias e manda para o cluster com kubectl apply.',
          cod: 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: loja\nspec:\n  replicas: 3\n  selector:\n    matchLabels: { app: loja }\n  template:\n    metadata:\n      labels: { app: loja }\n    spec:\n      containers:\n        - name: loja\n          image: loja:1.0',
          e: { cp: cp(['api']), nos: nos(), kubectl: { hi: true, sub: 'apply' }, setas: [['kubectl', 'api', FLUXO]] }
        },
        {
          t: 'O API server confere o pedido, vê se você tem permissão e grava no etcd.',
          e: { cp: cp(['api', 'etcd']), nos: nos(), kubectl: {}, setas: [['api', 'etcd', FLUXO]] }
        },
        {
          t: 'O controller do Deployment cria um ReplicaSet, e o ReplicaSet cria três Pods. Eles nascem Pending: ainda não têm node.',
          e: { cp: cp(['ctrl']), nos: nos(), kubectl: {}, pods: [pod('a', null, 0, { st: 'pendente' }), pod('b', null, 1, { st: 'pendente' }), pod('c', null, 2, { st: 'pendente' })] }
        },
        {
          t: 'O scheduler escolhe um node para cada Pod. Repare que ele tenta espalhar as cópias: se um node cair, sobram duas.',
          e: { cp: cp(['sched']), nos: nos(), kubectl: {}, pods: tres({ a: { st: 'novo' }, b: { st: 'novo' }, c: { st: 'novo' } }), setas: para('sched', ['a', 'b', 'c']) }
        },
        {
          t: 'O kubelet de cada node baixa a imagem e sobe o contêiner. Três Pods em Running.',
          cod: 'kubectl get pods\nNAME                    READY   STATUS    RESTARTS\nloja-7d9f5c6b8d-2xk4p   1/1     Running   0\nloja-7d9f5c6b8d-8hq2m   1/1     Running   0\nloja-7d9f5c6b8d-tz7wn   1/1     Running   0',
          e: { cp: cp(), nos: nos(), kubectl: {}, pods: tres() }
        }
      ]
    },
    {
      id: 'reconciliar', titulo: 'Apagou, voltou',
      passos: [
        {
          t: 'Pedido: 3 réplicas. Rodando: 3. Tudo em paz.',
          e: { cp: cp(), nos: nos(), pods: tres() }
        },
        {
          t: 'Agora você apaga um Pod de propósito.',
          cod: 'kubectl delete pod loja-7d9f5c6b8d-8hq2m',
          e: { cp: cp(['api']), nos: nos(), kubectl: { hi: true, sub: 'delete' }, pods: tres({ b: { st: 'saindo' } }), setas: [['kubectl', 'api', FLUXO]] }
        },
        {
          t: 'O controller do ReplicaSet percebe: pedido 3, rodando 2. Faltou um.',
          e: { cp: cp(['ctrl']), nos: nos(), kubectl: {}, pods: [pod('a', 'n1', 2), pod('c', 'n3', 1)] }
        },
        {
          t: 'E cria outro Pod, com outro nome e outro IP. Ninguém precisou acordar.',
          e: { cp: cp(['ctrl', 'sched']), nos: nos(), kubectl: {}, pods: [pod('a', 'n1', 2), pod('d', 'n2', 0, { st: 'novo', hi: true }), pod('c', 'n3', 1)], setas: [['sched', 'd']] }
        },
        {
          t: 'Quase tudo no Kubernetes funciona assim: você declara o estado que quer e os controllers correm atrás dele. É o coração do sistema.',
          e: { cp: cp(), nos: nos(), pods: [pod('a', 'n1', 2), pod('d', 'n2', 0), pod('c', 'n3', 1)] }
        }
      ]
    },
    {
      id: 'service', titulo: 'Service e Ingress',
      passos: [
        {
          t: 'Cada Pod ganha um IP, mas esse IP muda quando o Pod é recriado. Apontar direto para o IP de um Pod é pedir para quebrar.',
          cod: 'kubectl get pods -o wide\nNAME          IP\nloja-...2xk4p 10.244.1.7\nloja-...8hq2m 10.244.2.4\nloja-...tz7wn 10.244.3.9',
          e: { nos: nos(), pods: tres() }
        },
        {
          t: 'O Service dá um nome e um IP fixos. Ele encontra os Pods pelo label (app: loja) e divide o tráfego entre eles.',
          cod: 'apiVersion: v1\nkind: Service\nmetadata:\n  name: loja\nspec:\n  selector: { app: loja }\n  ports:\n    - port: 80\n      targetPort: 8080',
          e: { nos: nos(), pods: tres(), svc: { hi: true }, setas: para('svc', ['a', 'b', 'c'], FLUXO) }
        },
        {
          t: 'Pod novo com o mesmo label entra na lista sozinho. Pod que saiu, sai da lista. Quem chama o Service nem fica sabendo.',
          e: { nos: nos(), pods: [pod('a', 'n1', 2), pod('d', 'n2', 0, { st: 'novo', hi: true }), pod('c', 'n3', 1)], svc: {}, setas: para('svc', ['a', 'd', 'c'], FLUXO) }
        },
        {
          t: 'Para o tráfego de fora do cluster, o Ingress recebe o HTTP, olha o domínio e o caminho e manda para o Service certo. Projetos novos também usam a Gateway API, a evolução do Ingress.',
          cod: 'rules:\n  - host: loja.com.br\n    http:\n      paths:\n        - path: /\n          pathType: Prefix\n          backend:\n            service: { name: loja, port: { number: 80 } }',
          e: { nos: nos(), pods: [pod('a', 'n1', 2), pod('d', 'n2', 0), pod('c', 'n3', 1)], usuarios: 3, ingress: { hi: true }, svc: {}, setas: [['usuarios', 'ingress', FLUXO], ['ingress', 'svc', FLUXO]].concat(para('svc', ['a', 'd', 'c'], FLUXO)) }
        }
      ]
    },
    {
      id: 'rollout', titulo: 'Versão nova sem derrubar a loja',
      passos: [
        {
          t: 'Saiu a versão 2 da loja. Você troca a imagem no Deployment e ele começa a troca dos Pods aos poucos. Isso se chama rolling update.',
          cod: 'kubectl set image deployment/loja loja=loja:2.0',
          e: { nos: nos(), pods: tres(), svc: {}, usuarios: 2, kubectl: { hi: true, sub: 'set image' }, setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b', 'c'], FLUXO)) }
        },
        {
          t: 'Primeiro sobe um Pod da versão 2. Por padrão, durante a troca o Deployment pode passar do número pedido em até 25% (maxSurge).',
          e: { nos: nos(), pods: tres().concat([pod('n', 'n1', 4, { v: 2, st: 'novo', hi: true })]), svc: {}, usuarios: 2, kubectl: {}, setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b', 'c'], FLUXO)) }
        },
        {
          t: 'Quando o Pod novo fica pronto, ele entra no Service e um Pod da versão 1 sai. O Service só manda tráfego para quem está pronto.',
          e: { nos: nos(), pods: [pod('a', 'n1', 2, { st: 'saindo' }), pod('b', 'n2', 4), pod('c', 'n3', 1), pod('n', 'n1', 4, { v: 2 })], svc: {}, usuarios: 2, kubectl: {}, setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['b', 'c', 'n'], FLUXO)) }
        },
        {
          t: 'E assim segue, um de cada vez, até não sobrar nenhum Pod da versão 1. A loja respondeu o tempo todo.',
          e: { nos: nos(), pods: [pod('n', 'n1', 4, { v: 2 }), pod('o', 'n2', 1, { v: 2 }), pod('q', 'n3', 3, { v: 2, st: 'novo' }), pod('c', 'n3', 1, { st: 'saindo' })], svc: {}, usuarios: 2, kubectl: {}, setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['n', 'o'], FLUXO)) }
        },
        {
          t: 'Deu problema na versão 2? Um comando volta para a anterior, com a mesma troca gradual.',
          cod: 'kubectl rollout undo deployment/loja',
          e: { nos: nos(), pods: [pod('n', 'n1', 4, { v: 2 }), pod('o', 'n2', 1, { v: 2 }), pod('q', 'n3', 3, { v: 2 })], svc: {}, usuarios: 2, kubectl: { sub: 'rollout undo' }, setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['n', 'o', 'q'], FLUXO)) }
        }
      ]
    },
    {
      id: 'probes', titulo: 'Pods saudáveis: probes',
      passos: [
        {
          t: 'Contêiner de pé não quer dizer aplicação respondendo. Para saber a diferença, o Kubernetes usa as probes: perguntas que o kubelet faz ao contêiner de tempos em tempos.',
          e: { nos: nos(), pods: tres(), svc: {}, setas: para('svc', ['a', 'b', 'c'], FLUXO) }
        },
        {
          t: 'A readiness probe pergunta: está pronto para receber tráfego? Se a resposta for não, o Pod sai do Service, mas continua vivo.',
          cod: 'readinessProbe:\n  httpGet: { path: /pronto, port: 8080 }\n  periodSeconds: 5\nlivenessProbe:\n  httpGet: { path: /vivo, port: 8080 }\n  failureThreshold: 3',
          e: { nos: nos(), pods: tres({ b: { st: 'nao-pronto' } }), svc: {}, setas: para('svc', ['a', 'c'], FLUXO) }
        },
        {
          t: 'A liveness probe pergunta: ainda está vivo? Se falhar algumas vezes seguidas, o kubelet reinicia o contêiner.',
          e: { nos: nos(), pods: tres({ b: { st: 'nao-pronto' }, c: { st: 'erro' } }), svc: {}, setas: para('svc', ['a'], FLUXO) }
        },
        {
          t: 'O contêiner volta e o contador de restarts sobe. Muitos restarts seguidos viram CrashLoopBackOff, um aviso de que algo precisa de investigação.',
          cod: 'kubectl get pods\nNAME          READY   STATUS    RESTARTS\nloja-...tz7wn 1/1     Running   1',
          e: { nos: nos(), pods: tres({ c: { st: 'novo' } }), svc: {}, setas: para('svc', ['a', 'b'], FLUXO) }
        },
        {
          t: 'Aplicação que demora para subir? A startup probe segura as outras duas até a inicialização terminar. Assim o kubelet não mata quem só estava lento.',
          e: { nos: nos(), pods: tres(), svc: {}, setas: para('svc', ['a', 'b', 'c'], FLUXO) }
        }
      ]
    },
    {
      id: 'hpa', titulo: 'Escala automática',
      passos: [
        {
          t: 'O HorizontalPodAutoscaler (HPA) observa uma métrica, como o uso de CPU, e muda o número de réplicas do Deployment.',
          cod: 'apiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nmetadata:\n  name: loja\nspec:\n  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: loja }\n  minReplicas: 2\n  maxReplicas: 8\n  metrics:\n    - type: Resource\n      resource:\n        name: cpu\n        target: { type: Utilization, averageUtilization: 70 }',
          e: { nos: nos(), pods: [pod('a', 'n1', 2), pod('b', 'n2', 4)], svc: {}, usuarios: 2, objs: [{ id: 'hpa', nome: 'HPA', sub: 'CPU 35%' }], setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b'], FLUXO)) }
        },
        {
          t: 'Chegou a Black Friday. A CPU média dos Pods passa da meta de 70%.',
          e: { nos: nos(), pods: [pod('a', 'n1', 2, { hi: true }), pod('b', 'n2', 4, { hi: true })], svc: {}, usuarios: 9, objs: [{ id: 'hpa', nome: 'HPA', sub: 'CPU 92%', hi: true, alerta: true }], setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b'], FLUXO)) }
        },
        {
          t: 'O HPA aumenta as réplicas. Os Pods novos entram no Service assim que ficam prontos.',
          e: { nos: nos(), pods: [pod('a', 'n1', 2), pod('b', 'n2', 4), pod('c', 'n3', 1, { st: 'novo' }), pod('d', 'n1', 5, { st: 'novo' }), pod('f', 'n3', 3, { st: 'novo' })], svc: {}, usuarios: 9, objs: [{ id: 'hpa', nome: 'HPA', sub: '2 → 5 réplicas', hi: true }], setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b'], FLUXO)) }
        },
        {
          t: 'Se os nodes lotarem, os Pods novos ficam Pending, sem lugar. Um autoscaler de nodes, como o Cluster Autoscaler ou o Karpenter, pede máquinas novas à nuvem.',
          e: { nos: nos({ n1: 'hi', n2: 'hi', n3: 'hi' }), pods: [pod('a', 'n1', 2), pod('b', 'n2', 4), pod('c', 'n3', 1), pod('d', 'n1', 5), pod('f', 'n3', 3), pod('g', null, 0, { st: 'pendente' }), pod('h', null, 1, { st: 'pendente' })], svc: {}, usuarios: 9, objs: [{ id: 'hpa', nome: 'HPA', sub: '5 → 7 réplicas', hi: true }], setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b', 'c', 'd', 'f'], FLUXO)) }
        },
        {
          t: 'Passou o pico, o HPA reduz as réplicas devagar. A espera evita que o número fique subindo e descendo a cada minuto.',
          e: { nos: nos(), pods: [pod('a', 'n1', 2), pod('b', 'n2', 4)], svc: {}, usuarios: 2, objs: [{ id: 'hpa', nome: 'HPA', sub: 'CPU 30%' }], setas: [['usuarios', 'svc', FLUXO]].concat(para('svc', ['a', 'b'], FLUXO)) }
        }
      ]
    },
    {
      id: 'config', titulo: 'ConfigMap e Secret',
      passos: [
        {
          t: 'Endereço do banco, nível de log, feature flag: nada disso vai dentro da imagem. Vai num ConfigMap, e a mesma imagem roda em teste e em produção.',
          cod: 'apiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: loja-config\ndata:\n  LOG_LEVEL: info\n  BANCO_HOST: banco.dados.svc',
          e: { nos: nos(), pods: tres(), objs: [{ id: 'cm', nome: 'ConfigMap', sub: 'loja-config', hi: true }], setas: para('cm', ['a', 'b'], { fraca: true }) }
        },
        {
          t: 'Senha e token vão num Secret. O Pod recebe o valor como variável de ambiente ou como arquivo montado.',
          cod: 'env:\n  - name: BANCO_SENHA\n    valueFrom:\n      secretKeyRef: { name: loja-secret, key: senha }',
          e: { nos: nos(), pods: tres(), objs: [{ id: 'cm', nome: 'ConfigMap', sub: 'loja-config' }, { id: 'secret', nome: 'Secret', sub: 'loja-secret', hi: true }], setas: para('secret', ['b', 'c'], { fraca: true }) }
        },
        {
          t: 'Cuidado: o valor do Secret vem só em base64, e base64 não é criptografia. Por padrão, ele também fica sem criptografia no etcd. Ative a criptografia do etcd, limite quem lê com RBAC ou use um cofre externo.',
          cod: 'echo "c2VuaGExMjM=" | base64 -d\nsenha123',
          e: { nos: nos(), pods: tres(), cp: cp(['etcd']), objs: [{ id: 'cm', nome: 'ConfigMap', sub: 'loja-config' }, { id: 'secret', nome: 'Secret', sub: 'sem criptografia', hi: true, alerta: true }], setas: [['secret', 'etcd']] }
        },
        {
          t: 'Mudou o ConfigMap? Variável de ambiente só muda quando o Pod reinicia. Um rollout restart troca os Pods aos poucos, sem derrubar a loja.',
          cod: 'kubectl rollout restart deployment/loja',
          e: { nos: nos(), pods: tres({ a: { st: 'novo' } }), kubectl: { sub: 'rollout restart' }, objs: [{ id: 'cm', nome: 'ConfigMap', sub: 'loja-config', hi: true }, { id: 'secret', nome: 'Secret', sub: 'loja-secret' }], setas: para('cm', ['a'], { fraca: true }) }
        }
      ]
    },
    {
      id: 'volume', titulo: 'Dados que ficam',
      passos: [
        {
          t: 'O disco de um contêiner some junto com ele. Para a loja, tudo bem. Para o banco de dados, seria um desastre.',
          e: { nos: nos(), pods: [pod('db', 'n2', 4, { r: 'db' }), pod('a', 'n1', 2), pod('c', 'n3', 1)] }
        },
        {
          t: 'O Pod pede espaço com um PersistentVolumeClaim (PVC): "quero 10 GiB". O cluster liga esse pedido a um PersistentVolume (PV), o disco de verdade.',
          cod: 'apiVersion: v1\nkind: PersistentVolumeClaim\nmetadata:\n  name: dados-banco\nspec:\n  accessModes: [ReadWriteOnce]\n  resources:\n    requests: { storage: 10Gi }',
          e: { nos: nos(), pods: [pod('db', 'n2', 4, { r: 'db', hi: true }), pod('a', 'n1', 2), pod('c', 'n3', 1)], objs: [{ id: 'pvc', nome: 'PVC', sub: '10 GiB', hi: true }], pv: {}, setas: [['db', 'pvc'], ['pvc', 'pv']] }
        },
        {
          t: 'Com uma StorageClass, o PV é criado sozinho na nuvem quando o PVC precisa dele. Ninguém cria disco na mão.',
          e: { nos: nos(), pods: [pod('db', 'n2', 4, { r: 'db' }), pod('a', 'n1', 2), pod('c', 'n3', 1)], objs: [{ id: 'pvc', nome: 'PVC', sub: 'Bound' }], pv: { hi: true, sub: 'criado sozinho' }, setas: [['db', 'pvc'], ['pvc', 'pv', FLUXO]] }
        },
        {
          t: 'Se o Pod do banco for recriado, o novo Pod monta o mesmo PVC e os dados continuam lá. Para bancos, use um StatefulSet: cada réplica ganha nome fixo e disco próprio.',
          e: { nos: nos(), pods: [pod('db2', 'n2', 1, { r: 'db', st: 'novo', hi: true }), pod('a', 'n1', 2), pod('c', 'n3', 1)], objs: [{ id: 'pvc', nome: 'PVC', sub: 'Bound' }], pv: {}, setas: [['db2', 'pvc'], ['pvc', 'pv']] }
        }
      ]
    },
    {
      id: 'node', titulo: 'Quando um node cai',
      passos: [
        {
          t: 'Três nodes e seis Pods da loja, dois em cada node.',
          e: { cp: cp(), nos: nos(), pods: [pod('a', 'n1', 2), pod('b', 'n1', 4), pod('c', 'n2', 0), pod('d', 'n2', 3), pod('f', 'n3', 1), pod('g', 'n3', 5)], svc: {}, setas: para('svc', ['a', 'b', 'c', 'd', 'f', 'g'], FLUXO) }
        },
        {
          t: 'O node-2 parou de responder. O kubelet dele não manda mais sinal de vida e o node fica NotReady. Os Pods de lá saem do Service.',
          e: { cp: cp(['ctrl']), nos: nos({ n2: 'caido' }), pods: [pod('a', 'n1', 2), pod('b', 'n1', 4), pod('c', 'n2', 0, { st: 'perdido' }), pod('d', 'n2', 3, { st: 'perdido' }), pod('f', 'n3', 1), pod('g', 'n3', 5)], svc: {}, setas: para('svc', ['a', 'b', 'f', 'g'], FLUXO) }
        },
        {
          t: 'O Kubernetes espera um pouco antes de agir, para não reagir a um soluço da rede. Por padrão, são uns 5 minutos até tirar os Pods daquele node.',
          e: { cp: cp(['ctrl']), nos: nos({ n2: 'caido' }), pods: [pod('a', 'n1', 2), pod('b', 'n1', 4), pod('c', 'n2', 0, { st: 'saindo' }), pod('d', 'n2', 3, { st: 'saindo' }), pod('f', 'n3', 1), pod('g', 'n3', 5)], svc: {}, setas: para('svc', ['a', 'b', 'f', 'g'], FLUXO) }
        },
        {
          t: 'O ReplicaSet vê que faltam duas réplicas e cria Pods novos. O scheduler coloca os dois nos nodes que sobraram.',
          e: { cp: cp(['ctrl', 'sched']), nos: nos({ n2: 'caido' }), pods: [pod('a', 'n1', 2), pod('b', 'n1', 4), pod('h', 'n1', 0, { st: 'novo', hi: true }), pod('f', 'n3', 1), pod('g', 'n3', 5), pod('i', 'n3', 3, { st: 'novo', hi: true })], svc: {}, setas: para('sched', ['h', 'i']) }
        },
        {
          t: 'Rode mais de uma réplica, espalhe as réplicas entre nodes e deixe folga de CPU e memória. Assim um node a menos não derruba o serviço.',
          e: { cp: cp(), nos: nos({ n2: 'caido' }), pods: [pod('a', 'n1', 2), pod('b', 'n1', 4), pod('h', 'n1', 0), pod('f', 'n3', 1), pod('g', 'n3', 5), pod('i', 'n3', 3)], svc: {}, setas: para('svc', ['a', 'b', 'h', 'f', 'g', 'i'], FLUXO) }
        }
      ]
    }
  ];

  window.COLMEIA_CENAS = CENAS;
})();
