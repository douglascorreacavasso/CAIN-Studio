# CAIN R24 — adaptador de rede neural por receptor

**Estado: prova candidata**, ainda não incorporada às instalações/receptores. Usa a rede neural real existente em `R17/motores/laboratory.js` do pacote R24 (topologia 8→8→1, treino cumulativo protegido, funções neuralNew, neuralForward, guardedFunctionalTrain, functionalBCELoss, restore). Não é nova rede nem transferência de pesos de descritores físicos 3D.

O receptor fornece oito descritores normalizados do seu domínio, nomeados e versionados, e um verificador independente dos recibos de candidatos (resultado objetivo de validade/utilidade; não registrar rótulos fictícios ou preferências como verdade). A identidade receptor/projeto e schema são ligados ao estado. Base inicial determinística igual, cópias isoladas, ciclo ordenado, desduplicação e recusa de recibos cruzados. A memória inicial da sala 3D não deve ser aplicada a descritores com outro significado.

Partida a frio: sem propor pontuação neural até haver pelo menos 20 candidatos em cinco ciclos e ambas as classes no treino/validação. Guarda original congela ciclos reservados, rejeita pesos piores e valida a restauração. Pontuação apenas consultiva; a aceitação operacional requer avaliação prospectiva independente de domínio. No caso de retenção de dados, proteger recibos e ciclo reservado. Não há fusão de rede, banco, experiência ou pesos do programa receptor.

## Resultados reproduzíveis da fixture sintética

- 240 exemplos de treino, 60 em ciclos fixos de validação (8 e 9), 200 exemplos adicionais independentes. Perda binária cruzada no teste independente: 0,693584 → 0,137847.
- Primeiro treino: perda validação 0,693727 → 0,112377, candidato aceito pela guarda original.
- Acrescentaram-se 60 exemplos contraditórios ao treino (controle adversarial rotulado de propósito, não dados do usuário); candidato 0,471817, rejeitado. Peso aceito e validação permanecem byte-equivalentes.
- Perfil B, inicialização idêntica, permaneceu sem exemplos; estado cruzado e recibos falsos rejeitados. Reabertura, deduplicação e snapshot corrompido testados. Repetição com validação nativa restore obteve números idênticos.

Testar: `node test-receiver-neural.cjs CAMINHO/laboratory.js DIRETORIO_QA_EXISTENTE` usando o pacote oficial R24 verificado. Nenhum dado real do receptor é necessário para essa prova. Essa melhora em classificação sintética não comprova que os 66 receptores aprenderam, nem garante criatividade, utilidade ou vantagem universal. O passo seguinte é conectar a cada domínio os descritores e resultados verdadeiros, preservar os perfis próprios e testar de forma independente, sem promover automaticamente.

## Snapshot portátil v2

`receiver-neural-v2.cjs` conserva identidade, modelo, esquema e guardas de v1, porém assina a serialização canônica recursivamente ordenada do snapshot. O teste `test-receiver-neural-v2.cjs` refaz a classificação sintética, confirma reabertura após reordenação de propriedades como em Python, e migra um snapshot legado v1 íntegro sem modificar o estado aceito; snapshot adulterado/misturado continuam recusados. Não alterar os receptores já homologados apenas por substituir bytes: faça a migração em candidato isolado, preserve o backup e valide o entrypoint. A canonicalização do recibo do domínio continua responsabilidade do verificador específico.
