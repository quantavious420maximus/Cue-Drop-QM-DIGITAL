import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createSchema, createYoga } from 'graphql-yoga'
import type { NetworkSummarizer } from '../domain/antifrauda/network-writer'
import type { SocialProvider } from '../domain/clipuri/providers'
import type { AsyncOfferWriter } from '../domain/recomandari/offers'
import type { Store } from '../domain/store'
import type { Extractor } from '../domain/juridic/types'
import type { SupportDeps } from '../domain/suport/types'
import type { ResolverOptions } from './options'
import { createResolvers } from './resolvers'
import type { TwinContext } from './live-resolvers'

const typeDefs = readFileSync(join(process.cwd(), 'src/twin/schema.graphql'), 'utf8')

export function createTwinYoga(store: Store, now?: () => Date, extractor?: Extractor, support?: SupportDeps, providers?: SocialProvider[], offerWriter?: AsyncOfferWriter | null, networkSummarizer?: NetworkSummarizer | null, options?: ResolverOptions) {
  return createYoga<TwinContext>({
    schema: createSchema<TwinContext>({ typeDefs, resolvers: createResolvers(store, now, extractor, support, providers, offerWriter, networkSummarizer, options) }),
    graphqlEndpoint: '/api/graphql',
    landingPage: false,
    // Without this Yoga answers any website's Origin with credentials allowed.
    cors: false,
    fetchAPI: { Response },
  })
}
