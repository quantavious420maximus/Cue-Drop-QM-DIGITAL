import { handleBlob } from '../../../../../lib/fanstudio-http'
import { processBlobStore, type BlobEnv } from '../../../../../lib/studio-blob'

/** The local file store of the studio (tests, `SCENA_PERSIST=0`): upload and read, each with its own signed address. */
async function serve(request: Request, ctx: RouteContext<'/api/studio/blob/[key]'>): Promise<Response> {
  const { key } = await ctx.params
  const { store, secret } = processBlobStore(process.env as BlobEnv)
  return handleBlob(request, decodeURIComponent(key), store, secret, new Date())
}

export const PUT = serve
export const GET = serve
