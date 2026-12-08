import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

describe('Servidor de imagens (REQ-211, D-167)', () => {
  it('REQ-211: o compose tem o nginx em 8080, com a pasta de assets só leitura', async () => {
    const compose = await readFile('docker-compose.yml', 'utf8')

    expect(compose).toMatch(/image: nginx:alpine/)
    expect(compose).toMatch(/'8080:80'/)
    expect(compose).toMatch(/\.\/content\/assets:\/srv\/assets:ro/)
    expect(compose).toMatch(
      /\.\/nginx\/nginx\.conf:\/etc\/nginx\/conf\.d\/default\.conf:ro/
    )
  })

  it('REQ-211: o nginx.conf serve /assets/ com cache imutável e só leitura', async () => {
    const conf = await readFile('nginx/nginx.conf', 'utf8')

    expect(conf).toMatch(/location \/assets\/ \{/)
    expect(conf).toMatch(/alias \/srv\/assets\//)
    expect(conf).toMatch(
      /add_header Cache-Control "public, max-age=31536000, immutable" always;/
    )
    expect(conf).toMatch(/limit_except GET HEAD \{\s*deny all;\s*\}/)
    expect(conf).toMatch(/autoindex off;/)
  })

  it('REQ-237: o nginx serve /assets/thumbs/ com image/webp e o mesmo cache imutável', async () => {
    const conf = await readFile('nginx/nginx.conf', 'utf8')

    expect(conf).toMatch(/location \/assets\/thumbs\/ \{/)
    expect(conf).toMatch(/alias \/srv\/assets\/thumbs\//)
    expect(conf).toMatch(/default_type image\/webp;/)
    const block = /location \/assets\/thumbs\/ \{[^}]*\{[^}]*\}[^}]*\}/.exec(
      conf
    )?.[0]
    expect(block).toMatch(
      /add_header Cache-Control "public, max-age=31536000, immutable" always;/
    )
    expect(block).toMatch(/autoindex off;/)
  })
})
