import type { StoreRun } from '../domain/store'

/**
 * How the resolvers reach the store. By default they use the store they were given, inside whatever job the caller holds (the GraphQL route holds one for the whole
 * request). With `run`, the operations that wait on a model (a question to the ticket assistant, a document read for rules, an offer's reason) take the store
 * only for short jobs of their own and wait on the model between them: the route uses this for a request made only of such operations, and holds nothing.
 */
export interface ResolverOptions {
  run?: StoreRun
}
