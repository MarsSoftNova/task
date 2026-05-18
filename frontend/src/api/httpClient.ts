import { routes } from './apiDefinition'
import type {
  ApiEndpoints,
  ApiRouteKey,
  PostArgs,
  RequestBodyOf,
  ResponseBodyOf,
} from './apiDefinition'

type MethodOf<K extends ApiRouteKey> = ApiEndpoints[K]['method']

export type ApiClient = {
  readonly call: <K extends ApiRouteKey>(
    key: K,
    ...args: MethodOf<K> extends 'POST' ? PostArgs<K> : never
  ) => Promise<ResponseBodyOf<K>>
}

export function createApiClient(fetchImpl: typeof fetch = fetch): ApiClient {
  return {
    async call<K extends ApiRouteKey>(
      key: K,
      ...args: MethodOf<K> extends 'POST' ? PostArgs<K> : never
    ): Promise<ResponseBodyOf<K>> {
      const route = routes[key]
      if (route.method !== 'POST') {
        throw new Error('Only POST routes are wired up right now.')
      }

      const body = args[0] as RequestBodyOf<K>
      const response = await fetchImpl(route.path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const serverSaid = await response.text().catch(() => '')
        const reason = serverSaid.trim() || response.statusText
        throw new Error(`HTTP ${response.status}: ${reason}`)
      }

      return (await response.json()) as ResponseBodyOf<K>
    },
  }
}
