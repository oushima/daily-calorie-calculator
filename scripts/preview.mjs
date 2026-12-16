import { preview } from 'vite'

export async function withPreview(check) {
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    await check(server.resolvedUrls.local[0])
  } finally {
    await server.close()
  }
}
