# 307 — T-257 — Comando de calibragem dos inimigos

2026-12-29 · concluída · SPEC-BACKEND 1.144 · CONTRATO 1.179 · Horas ___

## Objetivo e decisões

FEAT-54, REQ-324 a REQ-326, D-241. Calibrar só os blocos de combatEvent e o chefe final de dimension em 123-123-123. O comando valida os JSON em pasta temporária antes e depois do cálculo. Preserva os campos opcionais e registra data, carta, índice do bloco e valores anteriores e novos em enemy-calibration.json. A criação exclusiva do registro impede reaplicação. O carregador aceita o novo arquivo. O combate guarda a carta com que começou.

## Arquivos

Criados em src/infra/content os arquivos calibrate-enemies.ts, calibrate-enemies.cli.ts e calibrate-enemies.test.ts. Alterados load-content.ts, package.json e o índice do devlog. Nenhuma gravação em content/.

## TDD e verificação

Na raiz do backend em Git Bash, com o conteúdo anterior à aplicação, reproduzir em pasta nova (o exemplo pressupõe que t257-copia não exista).

```bash
npm test -- src/infra/content/calibrate-enemies.test.ts src/infra/content/load-content.test.ts src/domain/campaign/enterprise/combat/combat.test.ts
npx tsc --noEmit
npx eslint "src/infra/content/calibrate-enemies*.ts"
mkdir t257-copia
cp -R content/. t257-copia/
npm run calibrate:enemies -- ./t257-copia
node dist/infra/content/calibrate-enemies.cli.js ./t257-copia
```

O sandbox bloqueou o cache nativo do SWC. Fora dele, os quatro testes falharam com o comando vazio. Após implementar, 43/43 passaram nas três suítes. Corrigido o campo memberId excedente no jogador do teste. TypeScript e ESLint passaram.

Na cópia temporária t257-Cj30cJ, sem as imagens, o build e o comando passaram. Conferência independente dos JSON confirmou 128 blocos de combate e um chefe final, mudanças apenas em Precisão, Esquiva, Defesa e Vida conforme a categoria, além do registro novo. A repetição informou 2026-12-29T04:53:55.332Z. Cópia removida.

Os testes cobrem Defesa 0 → 1, 2 → 1 e 7 → 3, Vida 24 → 19, ataque das classes no Pico 10 sem equipamento, carta inválida sem gravação e retomada de turno com valores originais enquanto o combate novo usa os ajustados.

## Retomada

Sem mudança de contrato ou aviso ao frontend. T-258 aguarda autorização do autor e backend parado. A aplicação real e a validação integrada ficam para essa etapa.

Commit sugerido `feat/add enemy calibration command (feat-54 t-257)`
