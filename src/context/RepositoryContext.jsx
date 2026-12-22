import { useMemo } from 'react'
import { DEFAULT_WORKSPACE_CONTEXT } from '../repositories/contracts.js'
import { createLocalRepositories } from '../repositories/local/createLocalRepositories.js'
import { RepositoryContext } from './repositoryContextValue.js'

export function RepositoryProvider({
  repositories,
  workspace = DEFAULT_WORKSPACE_CONTEXT,
  children,
}) {
  const workspaceId = workspace?.workspaceId ?? DEFAULT_WORKSPACE_CONTEXT.workspaceId

  const value = useMemo(() => {
    if (repositories) return repositories
    return createLocalRepositories({ workspace: { workspaceId } })
  }, [repositories, workspaceId])

  return (
    <RepositoryContext.Provider value={value}>
      {children}
    </RepositoryContext.Provider>
  )
}
