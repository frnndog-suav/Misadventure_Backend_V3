import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common'
import { ImportBatchUseCase } from '@/domain/catalog/application/use-cases/import-collection/batch'
import { DomainErrorException } from '../../errors/domain-error-exception'
import { ContentIssuesPresenter } from '../../presenters/content-issues-presenter'

@Controller('lab/content/import/batch')
export class ImportBatchController {
  constructor(private readonly batch: ImportBatchUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  importBatch(@Body() body: unknown) {
    return this.run(body, false)
  }

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  validate(@Body() body: unknown) {
    return this.run(body, true)
  }

  private async run(body: unknown, preview: boolean) {
    const result = await this.batch.execute(body, preview)
    if (result.isLeft()) throw new DomainErrorException(result.value)
    return {
      items: result.value.items.map((item) => {
        if (item.status !== 'rejected') return item
        const { fields, ...error } = item.error
        return {
          ...item,
          error: { ...error, ...ContentIssuesPresenter.toHTTP(fields) },
        }
      }),
    }
  }
}
