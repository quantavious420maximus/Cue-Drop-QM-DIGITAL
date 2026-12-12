import { jackpotDeps } from '../../../../lib/jackpot-runtime'
import { handleGenerate } from '../../../../lib/jackpot-server'

export const maxDuration = 30

const handle = (request: Request): Promise<Response> => handleGenerate(request, jackpotDeps())

export { handle as POST, handle as GET }
