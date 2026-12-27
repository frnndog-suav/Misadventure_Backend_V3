import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common'
import { HttpAdapterHost } from '@nestjs/core'
import type { DomainError } from '@/core/error/domain-error'
import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'
import { ContentInvalidError } from '@/domain/catalog/application/use-cases/_errors/content-invalid-error'
import { ContentIssuesPresenter } from '../../presenters/content-issues-presenter'
import { DomainErrorException } from '../domain-error-exception'
import { DOMAIN_ERROR_STATUS } from '../domain-error-status'

type TErrorBody = { error: { code: string; message: string } }

export const NOT_FOUND: TErrorBody = {
  error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
}

const INTERNAL_ERROR: TErrorBody = {
  error: {
    code: 'INTERNAL_ERROR',
    message: 'Erro inesperado no servidor. Tente novamente.',
  },
}

type TInvalidBody =
  | TErrorBody
  | {
      error: { code: string; message: string; details: { fields: unknown[] } }
    }

const ASSETS_PATH = '/lab/content/assets'
/** Rotas de upload do jogador (REQ-233, REQ-234): as mesmas regras de REQ-206. */
const PLAYER_UPLOAD_PATHS = ['/player/avatars', '/player/map-backgrounds']
const UPLOAD_PATHS = [ASSETS_PATH, ...PLAYER_UPLOAD_PATHS]

const ASSET_INVALID: TErrorBody = {
  error: {
    code: 'ASSET_INVALID',
    message: 'Envie uma imagem PNG, JPEG ou WebP.',
  },
}

const IMPORT_PATH = '/lab/content/import'
const BATCH_PATH = IMPORT_PATH + '/batch'

function pathOf(url: string): string {
  return url.split('?')[0].replace(/\/$/, '').toLowerCase()
}

export function isBatchImportPath(url: string): boolean {
  const path = pathOf(url)
  return path === BATCH_PATH || path === BATCH_PATH + '/validate'
}

export function isImportPath(url: string): boolean {
  return pathOf(url) === IMPORT_PATH || isBatchImportPath(url)
}

const IMPORT_TOO_LARGE: TErrorBody = {
  error: {
    code: 'IMPORT_TOO_LARGE',
    message: 'O arquivo de importação passa de 50 MB.',
  },
}

const ASSET_TOO_LARGE: TErrorBody = {
  error: { code: 'ASSET_TOO_LARGE', message: 'A imagem passa de 2 MB.' },
}

function invalidBody(code: string, message: string): TInvalidBody {
  return {
    error: {
      code,
      message,
      details: { fields: [{ field: null, reason: 'invalidBody' }] },
    },
  }
}

/**
 * Corpo JSON malformado vira o erro de validação da área (D-17, T-13):
 * prefixo do caminho → corpo da resposta 400. O primeiro prefixo que casa
 * vale, então `/lab/content` vem antes de `/lab/` (D-51).
 */
const INVALID_BODY_BY_PATH: readonly {
  prefix: string
  body: TInvalidBody
}[] = [
  // Multipart malformado ou campo inesperado no upload (FEAT-35).
  ...UPLOAD_PATHS.map((prefix) => ({ prefix, body: ASSET_INVALID })),
  {
    prefix: '/lab/content',
    body: {
      error: {
        code: 'CONTENT_INVALID',
        message: 'Conteúdo inválido.',
        details: { fields: [{ path: '', message: 'Envie um objeto JSON.' }] },
      },
    },
  },
  {
    prefix: '/lab/',
    body: invalidBody(
      'LAB_CONFIG_INVALID',
      'Configuração do laboratório inválida.'
    ),
  },
  {
    prefix: '/parties/*/actions',
    body: {
      error: {
        code: 'ACTION_INVALID',
        message: 'Ação inválida.',
        details: { fields: [{ field: null, reason: 'invalidBody' }] },
      },
    },
  },
  {
    prefix: '/parties/*/play-time',
    body: invalidBody('PLAY_TIME_INVALID', 'Aviso de tempo inválido.'),
  },
  {
    prefix: '/parties',
    body: invalidBody('PARTY_INVALID', 'Dados do grupo inválidos.'),
  },
]

/**
 * `details` que vai na resposta: os problemas de conteúdo saem do domínio
 * como `{ path, reason }` e ganham o texto pt-BR aqui (D-49).
 */
function presentDetails(error: DomainError): unknown {
  if (error instanceof ContentInvalidError) {
    const fields = ContentIssuesPresenter.toHTTP(error.details.fields)
    // REQ-262: edição de habilidade em uso leva as cartas afetadas.
    return error.details.usedBy === undefined
      ? fields
      : { ...fields, usedBy: error.details.usedBy }
  }
  if (error instanceof ContentIdTakenError) {
    return ContentIssuesPresenter.toHTTP(error.details.fields)
  }
  return error.details
}

function invalidBodyFor(url: string): TInvalidBody | null {
  const path = pathOf(url)
  const match = INVALID_BODY_BY_PATH.find(({ prefix }) => {
    if (prefix.includes('*')) {
      // `*` casa um segmento da rota (ex.: `/parties/*/actions`, D-62)
      const segments = prefix.split('/')
      const parts = path.split('/')
      return (
        parts.length >= segments.length &&
        segments.every((seg, i) => seg === '*' || seg === parts[i])
      )
    }
    return prefix.endsWith('/')
      ? path.startsWith(prefix)
      : path === prefix || path.startsWith(`${prefix}/`)
  })
  return match?.body ?? null
}

/**
 * JSON malformado: o Nest converte o erro do body-parser em
 * `BadRequestException` sem a causa original. Nenhum controller do projeto
 * lança 400 por conta própria (erros de regra são `DomainErrorException`).
 */
function isBodyParseError(exception: unknown): boolean {
  return (
    exception instanceof HttpException &&
    exception.getStatus() === HttpStatus.BAD_REQUEST
  )
}

/** Erro do `body-parser` (`entity.too.large`) para corpo acima do limite. */
function isBodyTooLarge(exception: unknown): boolean {
  return (
    typeof exception === 'object' &&
    exception !== null &&
    'type' in exception &&
    exception.type === 'entity.too.large'
  )
}

// Traduz qualquer exceção para o corpo de CONTRATO §1.4 (D-08).
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.adapterHost
    const http = host.switchToHttp()
    const response: unknown = http.getResponse()

    if (exception instanceof DomainErrorException) {
      const { code, message } = exception.domainError
      const details = presentDetails(exception.domainError)
      const status = DOMAIN_ERROR_STATUS[code]
      if (status !== undefined) {
        const body = details ? { code, message, details } : { code, message }
        httpAdapter.reply(response, { error: body }, status)
        return
      }
    }

    // D-17, D-51: corpo JSON malformado em /lab/* ou /parties é um pedido inválido.
    if (isBodyParseError(exception)) {
      const body = invalidBodyFor(
        String(httpAdapter.getRequestUrl(http.getRequest()))
      )
      if (body) {
        httpAdapter.reply(response, body, HttpStatus.BAD_REQUEST)
        return
      }
    }

    // D-171: o multer recusou o arquivo acima do limite (`LIMIT_FILE_SIZE`).
    if (
      exception instanceof PayloadTooLargeException &&
      UPLOAD_PATHS.includes(
        String(httpAdapter.getRequestUrl(http.getRequest())).split('?')[0] ?? ''
      )
    ) {
      httpAdapter.reply(response, ASSET_TOO_LARGE, HttpStatus.PAYLOAD_TOO_LARGE)
      return
    }

    // D-178 e: o parser de JSON recusou o corpo do import acima de 50 MB.
    if (
      isBodyTooLarge(exception) &&
      isImportPath(String(httpAdapter.getRequestUrl(http.getRequest())))
    ) {
      httpAdapter.reply(
        response,
        IMPORT_TOO_LARGE,
        HttpStatus.PAYLOAD_TOO_LARGE
      )
      return
    }

    if (
      exception instanceof HttpException &&
      exception.getStatus() === HttpStatus.NOT_FOUND
    ) {
      httpAdapter.reply(response, NOT_FOUND, HttpStatus.NOT_FOUND)
      return
    }

    // Stack trace só no log do servidor, nunca no corpo.
    this.logger.error(
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : exception
    )
    httpAdapter.reply(
      response,
      INTERNAL_ERROR,
      HttpStatus.INTERNAL_SERVER_ERROR
    )
  }
}
