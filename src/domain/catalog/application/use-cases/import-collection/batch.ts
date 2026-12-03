import { left, right, type Either } from '@/core/error/either'
import type { ContentStore } from '@/domain/catalog/application/repositories/content-store'
import {
  isRecord,
  type TContentIssue,
  type TEditorCard,
} from '@/domain/catalog/enterprise/value-objects/content'
import { CollectionNotFoundError } from '../_errors/collection-not-found-error'
import { ContentIdTakenError } from '../_errors/content-id-taken-error'
import { ContentInvalidError } from '../_errors/content-invalid-error'
import type { CreateCardUseCase } from '../create-card'
import type { ImportCollectionUseCase } from '.'
import { parseImportBatch, validSlug } from './batch-request'
import { ImportPreview } from './preview'

type TBatchError =
  | ContentInvalidError
  | ContentIdTakenError
  | { code: 'CONTENT_WRITE_FAILED'; message: string; details: { fields: [] } }

type TItemOutcome =
  | { status: 'accepted' | 'imported' }
  | {
      status: 'rejected'
      error: {
        code: TBatchError['code']
        message: string
        fields: readonly TContentIssue[]
      }
    }

export type TBatchItem = TItemOutcome & { index: number; id: string | null }

function reject(error: TBatchError, base: string): TItemOutcome {
  return {
    status: 'rejected',
    error: {
      code: error.code,
      message: error.message,
      fields: error.details.fields.map((issue) => ({
        ...issue,
        path: issue.path ? base + '.' + issue.path : base,
      })),
    },
  }
}

const WRITE_FAILED: TBatchError = {
  code: 'CONTENT_WRITE_FAILED',
  message: 'Não foi possível gravar o item.',
  details: { fields: [] },
}

function idTaken(path: string) {
  return new ContentIdTakenError([{ path, reason: 'idTaken' }])
}

async function saveCard(createCard: CreateCardUseCase, entry: TEditorCard) {
  try {
    await createCard.save(entry)
    return true
  } catch {
    // Para um ID novo, a porta grava um único arquivo de cartas atomicamente.
    return false
  }
}

/** A chamada inteira ocorre sob a fila que coordena as mutações do editor. */
export class ImportBatchUseCase {
  constructor(
    private readonly store: ContentStore,
    private readonly createCard: CreateCardUseCase,
    private readonly importCollection: ImportCollectionUseCase
  ) {}

  async execute(
    body: unknown,
    dryRun: boolean
  ): Promise<
    Either<
      ContentInvalidError | CollectionNotFoundError,
      { items: TBatchItem[] }
    >
  > {
    const parsed = parseImportBatch(body)
    if (parsed.isLeft()) return left(parsed.value)
    const batch = parsed.value
    if (
      batch.mode === 'cards' &&
      !(await this.store.findCollection(batch.collectionId))
    ) {
      return left(new CollectionNotFoundError())
    }
    const preview = dryRun ? new ImportPreview(this.store) : undefined
    const reader = preview ?? this.store
    const items: TBatchItem[] = []

    for (const [index, entry] of batch.entries.entries()) {
      const base = batch.mode + '.' + index
      if (batch.mode === 'cards') {
        const slug = isRecord(entry) ? entry.slug : null
        const id = validSlug(slug) ? batch.collectionId + '.' + slug : null
        if (id && (await reader.findEditorCard(id))) {
          items.push({ index, id, ...reject(idTaken('slug'), base) })
          continue
        }
        const result = await this.createCard.evaluate(
          { collectionId: batch.collectionId, body: entry },
          reader
        )
        if (result.isLeft()) {
          // O alvo foi conferido acima sob a mesma fila.
          if (result.value instanceof CollectionNotFoundError)
            return left(result.value)
          items.push({ index, id, ...reject(result.value, base) })
        } else if (preview) {
          preview.acceptCard(result.value.editorCard)
          items.push({ index, id, status: 'accepted' })
        } else if (await saveCard(this.createCard, result.value.editorCard)) {
          items.push({ index, id, status: 'imported' })
        } else {
          items.push({ index, id, ...reject(WRITE_FAILED, base) })
        }
        continue
      }

      const collection = isRecord(entry) ? entry.collection : null
      const candidate = isRecord(collection) ? collection.id : null
      const id = validSlug(candidate) ? candidate : null
      if (id && (await reader.findCollection(id))) {
        items.push({ index, id, ...reject(idTaken('collection.id'), base) })
        continue
      }
      const result = await this.importCollection.evaluate(
        { body: entry },
        reader,
        preview?.assetIds
      )
      if (result.isLeft()) {
        items.push({ index, id, ...reject(result.value, base) })
      } else if (preview) {
        preview.acceptCollection(result.value)
        items.push({ index, id, status: 'accepted' })
      } else if (await this.importCollection.saveBatchUnit(result.value)) {
        items.push({ index, id, status: 'imported' })
      } else {
        items.push({ index, id, ...reject(WRITE_FAILED, base) })
      }
    }

    return right({ items })
  }
}
