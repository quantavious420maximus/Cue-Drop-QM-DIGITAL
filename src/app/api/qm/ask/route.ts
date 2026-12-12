import { qmDeps } from '../../../../lib/qm-runtime'
import { handleAsk } from '../../../../lib/qm-server'

export const maxDuration = 30

const handle = (request: Request): Promise<Response> => handleAsk(request, qmDeps())

export { handle as POST, handle as GET }
