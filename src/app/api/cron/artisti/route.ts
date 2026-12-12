import { readStore } from '../../../../twin/request'
import { active, advance, history } from '../../../../lib/artist-demo'
import { bearerToken, secretsMatch } from '../../../../lib/secrets'

export const maxDuration = 180
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  const token = bearerToken(request.headers.get('authorization'))
  if (!secret || !token || !secretsMatch(token, secret)) return new Response(null, { status: 401 })
  const due = history(await readStore())
    .reverse()
    .filter((j) => active(j) && j.lease <= Date.now())
    .slice(0, 5)
  await Promise.allSettled(due.map((job) => advance(job.id)))
  return Response.json({ ok: true })
}
