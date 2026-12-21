import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '../layouts/AppLayout.jsx'
import DashboardPage from '../pages/DashboardPage.jsx'
import AllNotesPage from '../pages/knowledge-vault/AllNotesPage.jsx'
import ConceptsPage from '../pages/knowledge-vault/ConceptsPage.jsx'
import ResourcesPage from '../pages/knowledge-vault/ResourcesPage.jsx'
import CodeSnippetsPage from '../pages/knowledge-vault/CodeSnippetsPage.jsx'
import LearningPathsPage from '../pages/learning-hub/LearningPathsPage.jsx'
import LearningPathDetailPage from '../pages/learning-hub/LearningPathDetailPage.jsx'
import TopicsPage from '../pages/learning-hub/TopicsPage.jsx'
import ProgressPage from '../pages/learning-hub/ProgressPage.jsx'
import AllProjectsPage from '../pages/projects/AllProjectsPage.jsx'
import ActiveProjectsPage from '../pages/projects/ActiveProjectsPage.jsx'
import ArchivedProjectsPage from '../pages/projects/ArchivedProjectsPage.jsx'
import ProjectDetailPage from '../pages/projects/ProjectDetailPage.jsx'
import SettingsPage from '../pages/SettingsPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />

          <Route path="/knowledge-vault">
            <Route
              index
              element={<Navigate to="/knowledge-vault/notes" replace />}
            />
            <Route path="notes" element={<AllNotesPage />} />
            <Route path="concepts" element={<ConceptsPage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route path="snippets" element={<CodeSnippetsPage />} />
          </Route>

          <Route path="/learning-hub">
            <Route
              index
              element={<Navigate to="/learning-hub/paths" replace />}
            />
            <Route path="paths" element={<LearningPathsPage />} />
            <Route path="paths/:pathId" element={<LearningPathDetailPage />} />
            <Route path="topics" element={<TopicsPage />} />
            <Route path="progress" element={<ProgressPage />} />
          </Route>

          <Route path="/projects">
            <Route index element={<AllProjectsPage />} />
            <Route path="active" element={<ActiveProjectsPage />} />
            <Route path="archived" element={<ArchivedProjectsPage />} />
            <Route path=":projectId" element={<ProjectDetailPage />} />
          </Route>

          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter
