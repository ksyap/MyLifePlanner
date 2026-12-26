export interface WorkerBindings {
  DB: D1Database
  ASSETS: Fetcher
}

export interface AuthUser {
  id: string
  username: string
}

export interface WorkerVariables {
  user: AuthUser
  sessionTokenHash: string
}

export interface AppEnv {
  Bindings: WorkerBindings
  Variables: WorkerVariables
}
