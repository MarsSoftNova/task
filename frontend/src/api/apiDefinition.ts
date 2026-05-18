export type ApiEndpoints = {
  transpose: {
    readonly method: 'POST'
    readonly path: '/api/transpose'
    readonly request: { text: string }
    readonly response: { result: string }
  }
}

export const routes = {
  transpose: {
    method: 'POST',
    path: '/api/transpose',
  },
} as const satisfies {
  readonly [K in keyof ApiEndpoints]: Pick<ApiEndpoints[K], 'method' | 'path'>
}

export type ApiRouteKey = keyof typeof routes

export type RequestBodyOf<K extends ApiRouteKey> = ApiEndpoints[K] extends { request: infer R } ? R : never

export type ResponseBodyOf<K extends ApiRouteKey> = ApiEndpoints[K] extends { response: infer R } ? R : never

export type PostArgs<K extends ApiRouteKey> = ApiEndpoints[K]['method'] extends 'POST'
  ? [body: RequestBodyOf<K>]
  : never
