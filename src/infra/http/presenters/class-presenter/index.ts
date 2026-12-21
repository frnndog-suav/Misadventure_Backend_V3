import type { TAssetUrls } from '@/infra/assets/asset-urls'
import {
  resolveAttributeAffinity,
  type TAttribute,
  type TAttributeAffinity,
  type TClassDefinition,
  type TModifier,
  type TPlayerClass,
  type TSpecializationDefinition,
} from '@/domain/catalog/enterprise/value-objects/card'

/** CONTRATO FEAT-06 e FEAT-39, tipo `SpecializationDefinition`: textos sempre presentes. */
export type TSpecializationHttp = Omit<
  TSpecializationDefinition,
  'description' | 'flavorText'
> & { description: string | null; flavorText: string | null }

/** CONTRATO FEAT-06 e FEAT-39, tipo `ClassDefinition`. */
export interface TClassDefinitionHttp {
  playerClass: TPlayerClass
  collectionId: string
  name: string
  essentialAttributes: TAttribute[]
  baseModifiers: Record<TModifier, number>
  starterDeck: { cardId: string; copies: number }[]
  specializations: TSpecializationHttp[]
  description: string | null
  flavorText: string | null
  attributeAffinity: Record<TAttribute, TAttributeAffinity>
  artAssetId: string | null
  strengths: string[]
  weaknesses: string[]
  imageUrl: string | null
  thumbnailUrl: string | null
}

export class ClassPresenter {
  /** `urls` monta as URLs a partir de `PUBLIC_ASSETS_URL`: o backend monta a URL (REQ-228, REQ-237). */
  static toHTTP(
    classDefinition: TClassDefinition,
    urls: TAssetUrls
  ): TClassDefinitionHttp {
    const artAssetId = classDefinition.artAssetId ?? null
    return {
      playerClass: classDefinition.playerClass,
      collectionId: classDefinition.collectionId,
      name: classDefinition.name,
      essentialAttributes: [...classDefinition.essentialAttributes],
      baseModifiers: { ...classDefinition.baseModifiers },
      description: classDefinition.description ?? null,
      flavorText: classDefinition.flavorText ?? null,
      attributeAffinity: { ...resolveAttributeAffinity(classDefinition) },
      artAssetId,
      strengths: [...(classDefinition.strengths ?? [])],
      weaknesses: [...(classDefinition.weaknesses ?? [])],
      imageUrl: artAssetId === null ? null : urls.image(artAssetId),
      thumbnailUrl: artAssetId === null ? null : urls.thumbnail(artAssetId),
      specializations: (classDefinition.specializations ?? []).map(
        (option) => ({
          ...option,
          description: option.description ?? null,
          flavorText: option.flavorText ?? null,
        })
      ),
      starterDeck: classDefinition.starterDeck.map(({ cardId, copies }) => ({
        cardId,
        copies,
      })),
    }
  }
}
