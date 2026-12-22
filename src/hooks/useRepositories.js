import { useContext } from 'react'
import { RepositoryContext } from '../context/repositoryContextValue.js'

export function useRepositories() {
  const context = useContext(RepositoryContext)
  if (!context) {
    throw new Error('useRepositories must be used within a RepositoryProvider.')
  }
  return context
}
