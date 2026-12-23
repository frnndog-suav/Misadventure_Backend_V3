type TStep = { use?: string; end?: true; escape?: true }
type TScenario = {
  key: string
  scene: number
  event: string
  helper?: true
  steps: TStep[]
}
// Respostas HTTP cruas, como o `body` do Supertest.
/* eslint-disable @typescript-eslint/no-explicit-any */
export const scenarios: TScenario[]
export function writeContent(root: string): Promise<void>
export function seed(state: object, scenario: TScenario): void
export function openCombat(act: (body: object) => Promise<any>): Promise<any>
export function actionOf(step: TStep, combat: any): object
