import { jackpotDeps } from '../../../../lib/jackpot-runtime'
import { handleCaptions } from '../../../../lib/jackpot-server'

export const maxDuration = 20

const handle = (request: Request): Promise<Response> => handleCaptions(request, jackpotDeps())

export { handle as POST, handle as GET }
