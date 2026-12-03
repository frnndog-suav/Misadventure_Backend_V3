import { Controller, type ExecutionContext } from '@nestjs/common'
import { ReplaySubject, Subject, firstValueFrom, lastValueFrom, of } from 'rxjs'
import { expect, it, vi } from 'vitest'
import { EditorMutationInterceptor } from './editor-mutation.interceptor'

@Controller('lab/content/import/batch')
class BatchController {}

@Controller('lab/content/assets/:assetId')
class AssetController {}

function context(controller: typeof BatchController, method: string) {
  return {
    getType: () => 'http',
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ method }) }),
  } as ExecutionContext
}

it('D-181, REQ-218: mantém a mutação de asset na fila até o fim do lote e libera após erro', async () => {
  const queue = new EditorMutationInterceptor()
  const active = new ReplaySubject<void>(1)
  const batch = new Subject<void>()
  const first = lastValueFrom(
    queue.intercept(context(BatchController, 'POST'), {
      handle: () => {
        active.next()
        return batch
      },
    })
  )
  await firstValueFrom(active)

  const mutateAsset = vi.fn(() => of('asset'))
  const second = lastValueFrom(
    queue.intercept(context(AssetController, 'DELETE'), { handle: mutateAsset })
  )
  await expect(
    lastValueFrom(
      queue.intercept(context(AssetController, 'GET'), {
        handle: () => of('leitura'),
      })
    )
  ).resolves.toBe('leitura')
  expect(mutateAsset).not.toHaveBeenCalled()

  const failed = expect(first).rejects.toThrow('falha')
  batch.error(new Error('falha'))
  await failed
  await expect(second).resolves.toBe('asset')
})
