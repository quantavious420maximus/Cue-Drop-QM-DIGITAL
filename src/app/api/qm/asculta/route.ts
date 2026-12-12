import { qmDeps } from '../../../../lib/qm-runtime'
import { handleListen } from '../../../../lib/qm-server'

export const maxDuration = 30

const handle = (request: Request): Promise<Response> => handleListen(request, qmDeps())

export { handle as POST }
