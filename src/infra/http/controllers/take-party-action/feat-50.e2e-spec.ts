import { it } from 'vitest'
import { createContentApp } from '../../../../../test/content-app'
import { writeContent, verify } from '../../../../../test/prepare-feat-50.cjs'

it('FEAT-50 REQ-308 a REQ-316 via curl em cópia temporária', async () => {
  const ctx = await createContentApp(writeContent)
  try {
    await ctx.app.listen(0, '127.0.0.1')
    await verify(await ctx.app.getUrl())
  } finally {
    await ctx.close()
  }
}, 60000)
