import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common'
import { PATH_METADATA } from '@nestjs/common/constants'
import { defer, lastValueFrom } from 'rxjs'

@Injectable()
export class EditorMutationInterceptor implements NestInterceptor {
  private queue: Promise<unknown> = Promise.resolve()

  intercept(context: ExecutionContext, next: CallHandler) {
    const route: unknown = Reflect.getMetadata(
      PATH_METADATA,
      context.getClass()
    )
    if (
      context.getType() !== 'http' ||
      typeof route !== 'string' ||
      !route.startsWith('lab/content/') ||
      !['POST', 'PUT', 'PATCH', 'DELETE'].includes(
        context.switchToHttp().getRequest<{ method: string }>().method
      )
    ) {
      return next.handle()
    }

    // Mantém a operação na fila até terminar, mesmo se o cliente desconectar.
    return defer(() => {
      const run = this.queue.then(() => lastValueFrom(next.handle()))
      this.queue = run.catch(() => undefined)
      return run
    })
  }
}
