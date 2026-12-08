import { type Either, left, right } from '@/core/error/either'
import { CardCatalog } from '@/domain/catalog/application/repositories/card-catalog'
import { parseBuildCheckBody } from '@/domain/catalog/enterprise/build-input'
import {
  checkStartingBuild,
  type TBuildCheck,
} from '@/domain/catalog/enterprise/check-starting-build'
import type { GetGameConfigUseCase } from '@/domain/lab/application/use-cases/get-game-config'

import { BuildInvalidError } from '../_errors/build-invalid-error'
import { ClassNotFoundError } from '../_errors/class-not-found-error'

export type TCheckBuildUseCaseRequest = {
  playerClass: string
  /** Corpo do POST, ainda não validado. */
  body: unknown
}

export type TCheckBuildUseCaseResponse = Either<
  ClassNotFoundError | BuildInvalidError,
  { check: TBuildCheck }
>

/**
 * REQ-231: conferir a build do Novo jogo contra a classe publicada. A classe
 * é conferida antes da forma do corpo.
 */
export class CheckBuildUseCase {
  constructor(
    private readonly cardCatalog: CardCatalog,
    private readonly getGameConfig: GetGameConfigUseCase
  ) {}

  async execute({
    playerClass,
    body,
  }: TCheckBuildUseCaseRequest): Promise<TCheckBuildUseCaseResponse> {
    const classDefinition = await this.cardCatalog.findClass(playerClass)
    if (!classDefinition) return left(new ClassNotFoundError())

    const build = parseBuildCheckBody(body)
    if (build.isLeft()) return left(new BuildInvalidError(build.value))

    const { config } = (await this.getGameConfig.execute()).value
    const cards: Awaited<ReturnType<CardCatalog['listCards']>> = []
    for (const collection of await this.cardCatalog.listCollections()) {
      cards.push(...(await this.cardCatalog.listCards(collection.id)))
    }

    return right({
      check: checkStartingBuild({
        build: build.value,
        cards,
        classDefinition,
        config: config.values,
      }),
    })
  }
}
