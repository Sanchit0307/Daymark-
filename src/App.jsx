import { ThemeProvider } from './context/ThemeContext.jsx'
import AppRouter from './routes/AppRouter.jsx'

function App() {
  return (
    <ThemeProvider>
      <AppRouter />
    </ThemeProvider>
  )
}

export default App
