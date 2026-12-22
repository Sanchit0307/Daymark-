import { ThemeProvider } from './context/ThemeContext.jsx'
import { RepositoryProvider } from './context/RepositoryContext.jsx'
import AppRouter from './routes/AppRouter.jsx'

function App() {
  return (
    <ThemeProvider>
      <RepositoryProvider>
        <AppRouter />
      </RepositoryProvider>
    </ThemeProvider>
  )
}

export default App
