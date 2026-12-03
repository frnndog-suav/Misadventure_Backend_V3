import type { IncomingMessage, ServerResponse } from 'node:http'
import type { NestExpressApplication } from '@nestjs/platform-express'
import {
  isBatchImportPath,
  isImportPath,
  NOT_FOUND,
} from './errors/all-exceptions-filter'

/** Limite de 50 MiB para o import avulso e o lote (D-178 e, REQ-216). */
const IMPORT_BODY_LIMIT = '50mb'

/**
 * Parser de JSON de 50 MiB para as rotas do import; as demais ficam no
 * limite padrão. O parser do import vai primeiro e o padrão logo depois
 * (o `body-parser` pula o corpo já lido). Os dois precisam ser registrados
 * aqui: o Nest só liga o parser padrão se não houver nenhum `jsonParser`.
 */
export function useImportBodyLimit(
  app: NestExpressApplication,
  labEnabled: boolean
): void {
  if (!labEnabled) {
    const adapter = app.getHttpAdapter()
    // Responde antes do parser, inclusive se o lote estiver malformado.
    app.use(
      (
        request: IncomingMessage,
        response: ServerResponse,
        next: () => void
      ) => {
        if (request.method === 'POST' && isBatchImportPath(request.url ?? '')) {
          adapter.reply(response, NOT_FOUND, 404)
          return
        }
        next()
      }
    )
  }
  app.useBodyParser('json', {
    limit: IMPORT_BODY_LIMIT,
    type: (request) =>
      isImportPath(request.url ?? '') &&
      /json/i.test(request.headers['content-type'] ?? ''),
  })
  app.useBodyParser('json')
}
