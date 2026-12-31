# 347 — FEAT-60 — T-322 — Aviso de veneno

2026-12-30 · SPEC-BACKEND 1.185 · CONTRATO 1.219 · ROADMAP 1.191

O veneno reduzia a vida sem informar a transição da FEAT-50. Agora, em combate individual e em grupo, o início do turno precede combatHealthChanged. O saldo considera a vida restante e usa autor nulo para o efeito periódico. Não há segundo aviso pelo golpe.

O teste de renovação falhou antes da correção. Depois passaram 111 unitários do contexto e os testes isolados de saúde e de veneno, inclusive em grupo e com 2 de vida. Tipos, build e ESLint do código alterado sem erros.

Na API local 1.219, a campanha de conferência 06b393ef-5ccd-4a95-b097-57b9f45ca5dd mostrou 495 → 492. No ataque seguinte, o decodificador do frontend aceitou 487 → 484 com um aviso de −3. Nenhuma campanha anterior foi alterada.

Para T-444, abrir cd95e7b0-36a0-493c-944b-7fe672131f0f e atacar uma vez. Conferir a perda de 3 após o golpe e o início do turno inimigo. Dois avisos pelo veneno ou nenhum aviso indicam regressão. A conferência visual e o fechamento de T-444 continuam pendentes.
