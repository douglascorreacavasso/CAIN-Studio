# CAIN Studio R24 — planejamento criativo tipado (canal paralelo)

R24 é uma modalidade adicional de planejamento finito, **não uma substituição da base R19**.
O Ateliê R19, contratos v2 e demais visões estão disponíveis no mesmo novo aplicativo,
sem modificar a instalação, os dados, o perfil ou os ícones R19. A instalação R24 usa seu
próprio AppId, diretório e perfil; desinstalar R24 não afeta R19.

## Uso
- Abra Planejamento R24 pelo acesso no cabeçalho do Ateliê. Edite/importa um contrato JSON
  v3 de até 64 KiB (estado inicial, limites, alvo por intervalos, ações abstratas tipadas,
  pré-condições, efeitos, horizonte e orçamento). Use o exemplo sintético ou um contrato local.
- Escolha **R24 adaptativo** ou **R22 base**. R24 tenta uma macro de papéis somente se um
  perfil estrutural calibrado possuir pelo menos três recibos válidos, zero falhas e redução
  média de custo de pelo menos 15%; se não houver evidência, usa R22. Mais de uma alternativa
  solicitada usa R22. Falha da macro retorna ao R22 com orçamento restante ou abstém.
- Propostas são reexecutadas pelo recebedor Python independente, com caminho, estado e
  recibo SHA-256. Exportação JSON contém contrato e recibo. Útil/não útil é preferência
  local, **não altera automaticamente calibração, pesos, grafo ou homologação**.
- As ações são abstrações finitas, não executam programas externos. Nenhum áudio protegido
  é reconstruído, nenhum palpite é calculado, nenhum motor é registrado automaticamente.
- Node.js 22.15+ é dependência do modo R24; contratos R19 continuam disponíveis se faltar.
  Guarda local: 10,5 GiB RAM livre, CPU <55%. Sem treinamento contínuo em segundo plano.

## Evidência (desafios sintéticos independentes)
### R22
6 famílias de holdout, 72 casos por orçamento (60 alcançáveis, 12 impossíveis). Cada
alternativa foi reavaliada por recebedor independente; BFS estabelece alcance e comprimento
ótimo dentro do horizonte. Em 120 transições: 60/60 alcançáveis vs A* 45/60, 124 alternativas
válidas vs 91. Ganho concentrado em layout (12) e roteamento (3). Em 450: ambos 60/60,
166 vs 160 alternativas. Não é evidência de ganho generalizado ou rede neural.

### R23 — resultado negativo, não promovido
A primeira reserva de macros piorou a validação sob orçamento baixo. Após revisão
conservadora, holdout com R23 memória vs ablação (mesmo orçamento e busca residual):
utilidade idêntica, em 450 transições 180 alternativas vs 194 sem memória, custo médio
333,53 vs 283,99. Houve 17 caminhos transferidos, mas a memória não demonstrou ganho.
Código de leitura de estruturas é dependência interna de R24; não é modo R23 promovido.

### R24 — novo holdout congelado
6 famílias novas, 72 casos por orçamento, 144 avaliações pareadas; 60 alcançáveis e 12
impossíveis em cada. Treino simbólico: 24 recibos R23, 19 padrões; 3.024 comparações de
calibração R24, 4 perfis+macros elegíveis de 168 avaliados. Validação distinta, arquivo de
congelamento antes de gerar seed; sem ajuste posterior ao holdout.

| Orçamento | A* | R22 / R24 vazio | R24 calibrado | Custo R22 → R24 |
|---|---:|---:|---:|---:|
| 120 | 58/60 | 58/60 | 60/60 | 3975 → 2448 (-38,4%) |
| 450 | 60/60 | 60/60 | 60/60 | 4004 → 2448 (-38,9%) |

Em cada orçamento: 24 macros resolvidas, 12 tentativas com fallback seguro, 36 sem
macro. Todas as 12 impossíveis foram abstidas; zero alternativas inválidas. Custos são
contagens de transições tentadas + um replay interno, não tempo de execução. Um replay
redundante adicional no wrapper de pesquisa não foi debitado; retirado no release sem
mudar busca ou resultado. O receptor externo do benchmark é medição separada.

Por família (trabalho médio R22 → R24): checksum 68,67→14; painel 101,79→20 (inclui
duas soluções adicionais); roteamento dual 68→76 (regressão de custo, fallback); carrinho
30→30, transformação 39→39, terminal impossível 25→25. Ganhos concentrados em duas
famílias estruturalmente próximas à calibração. Não confundir redução de custo sintético
com aumento geral de criatividade.

### Piloto MOTRIZ real
Planejou ECO → LIMIAR → compor → verificar; executou duas fontes auditadas em cópias
isoladas pelo executável MOTRIZ 0.4.1 e verificou média ECO 1,75 (n=6), LIMIAR alto (n=6).
Catálogo/grafo/provas intactos. R24 escolheu fallback por ausência de evidência compatível:
24 transições, igual à ablação. Interoperabilidade comprovada; nenhum ganho demonstrado
nesse caso real. Novas integrações exigem piloto por programa/contrato, baseline e recibo.

## Migração
1. Manter R19 v2 e bridges/integrações existentes (MRC, MOTRIZ, design).
2. Habilitar v3 somente em operação finita, schema validado, autorização explícita,
   receptor independente e orçamento. Política/calibração imutável e perfis separados.
3. Validar por domínio com dados autorizados e holdout novo; comparação R22/A*/ablação.
4. Nenhuma promoção automática. Em caso de regressão, usar R22/R19 ou abster.
5. GitHub: branch candidata com código e provas sintéticas saneadas; não publicar release
   binária ou substituir main automaticamente. Instalador side-by-side, rollback por
   desinstalação apenas do canal R24.

Arquivos de evidência em proofs; a SHA do holdout R22/R23 é
b3d695a40de95d031c577a2edb5a3bf649d0f86a5fc6055b2669bd2324cfb477 e do R24 é
c587ab9773cbc55e6d1d1e117c218543096cb1f5e32eec8b2991b53811b9422c.

## Homologação local do canal paralelo
Fonte HTTP/Playwright: importação, recibos, exportação, feedback, abstenção e rejeições aprovados. O wrapper release reproduziu 288 respostas idênticas ao frozen (remoção do replay redundante). Smoke executa 576 saídas reproduzíveis do holdout. EXE nativo e WebView2 oculto R24/R19, instalação/reinstalação/desinstalação isoladas e verificação de arquivos passaram. Instalação side-by-side confirmada sem abrir perfil R24; janela física ainda não inspecionada. R19 e perfil anteriores preservados. Consulte proofs.
