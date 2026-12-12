import { qmDeps } from '../../../../lib/qm-runtime'
import { handleVoice } from '../../../../lib/qm-server'

export const maxDuration = 30

const handle = (request: Request): Promise<Response> => handleVoice(request, qmDeps())

export { handle as POST }
