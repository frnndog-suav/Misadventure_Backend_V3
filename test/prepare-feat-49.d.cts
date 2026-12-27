export declare const FEAT_49_COLLECTIONS: readonly {
  id: string
  name: string
}[]
export declare const FEAT_49_DIMENSIONS: readonly {
  id: string
  collectionId: string
  name: string
}[]
export declare const FEAT_49_SAVES: readonly {
  name: string
  minute: number
  dimension: string
  members: readonly string[]
  round: number
  elapsedMs: number
  completed: number
  frozen?: true
}[]
export declare function completedOf(save: { completed: number }): {
  dimensionCardId: string
  name: string
  completedAt: string
}[]
export declare function feat49Uuid(block: number, n: number): string
export declare function savedAtOf(save: { minute: number }): string
export declare function prepareFeat49Content(root: string): Promise<void>
export declare function prepareSaves(): Promise<void>
