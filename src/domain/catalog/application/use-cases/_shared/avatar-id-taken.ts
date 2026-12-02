import { ContentIdTakenError } from '@/domain/catalog/application/use-cases/_errors/content-id-taken-error'

/** REQ-209: `id` já usado na galeria (`message` do contrato; o infra não precisa traduzir). */
export function avatarIdTaken(): ContentIdTakenError {
  return new ContentIdTakenError([
    {
      path: 'id',
      reason: 'idTaken',
      message: 'Já existe um avatar com este identificador.',
    },
  ])
}
