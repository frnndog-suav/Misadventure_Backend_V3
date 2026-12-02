import type { NestExpressApplication } from '@nestjs/platform-express'
import { IMPORT_PATH } from './errors/all-exceptions-filter'

/** Limite do corpo do `POST /lab/content/import` (CONTRATO FEAT-35, D-178 e). */
export const IMPORT_BODY_LIMIT = '50mb'

/**
 * Parser de JSON de 50 MB só para a rota do import; as demais rotas ficam no
 * limite padrão. O parser do import vai primeiro e o padrão logo depois
 * (o `body-parser` pula o corpo já lido). Os dois precisam ser registrados
 * aqui: o Nest só liga o parser padrão se não houver nenhum `jsonParser`.
 */
export function useImportBodyLimit(app: NestExpressApplication): void {
  app.useBodyParser('json', {
    limit: IMPORT_BODY_LIMIT,
    type: (request) =>
      (request.url ?? '').split('?')[0] === IMPORT_PATH &&
      /json/i.test(request.headers['content-type'] ?? ''),
  })
  app.useBodyParser('json')
}
