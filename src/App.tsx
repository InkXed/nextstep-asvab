import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { useAuthStore } from './store/authStore'
import Home from './pages/Home'
import TestIntro from './pages/test/TestIntro'
import TestRunner from './pages/test/TestRunner'
import FloorFinderResults from './pages/test/FloorFinderResults'
import AfqtResults from './pages/test/AfqtResults'
import StudyList from './pages/study/StudyList'
import StudyModule from './pages/study/StudyModule'
import MyProgress from './pages/MyProgress'
import Legal from './pages/Legal'
import RecruiterLogin from './pages/recruiter/RecruiterLogin'
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard'
import ProspectDetail from './pages/recruiter/ProspectDetail'
import AdminDashboard from './pages/admin/AdminDashboard'
import Calibration from './pages/admin/Calibration'
import QuestionBank from './pages/admin/QuestionBank'

function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <h1 className="font-heading font-bold text-2xl text-navy mb-2">Page Not Found</h1>
      <p className="text-text-secondary text-sm">The page you’re looking for doesn’t exist.</p>
    </div>
  )
}

export default function App() {
  const initialize = useAuthStore((s) => s.initialize)
  useEffect(() => {
    initialize()
  }, [initialize])

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/test/floor-finder/intro" element={<TestIntro testType="floor-finder" />} />
        <Route path="/test/floor-finder/run" element={<TestRunner testType="floor-finder" />} />
        <Route path="/test/floor-finder/results/:token" element={<FloorFinderResults />} />

        <Route path="/test/afqt/intro" element={<TestIntro testType="afqt" />} />
        <Route path="/test/afqt/run" element={<TestRunner testType="afqt" />} />
        <Route path="/test/afqt/results/:token" element={<AfqtResults />} />

        <Route path="/study" element={<StudyList />} />
        <Route path="/study/:slug" element={<StudyModule />} />
        <Route path="/my-progress" element={<MyProgress />} />

        <Route path="/recruiter/login" element={<RecruiterLogin />} />
        <Route
          path="/recruiter/dashboard"
          element={
            <ProtectedRoute>
              <RecruiterDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recruiter/prospect/:id"
          element={
            <ProtectedRoute>
              <ProspectDetail />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/calibration"
          element={
            <ProtectedRoute requireAdmin>
              <Calibration />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/questions"
          element={
            <ProtectedRoute requireAdmin>
              <QuestionBank />
            </ProtectedRoute>
          }
        />

        <Route path="/disclaimer" element={<Legal page="disclaimer" />} />
        <Route path="/privacy" element={<Legal page="privacy" />} />
        <Route path="/terms" element={<Legal page="terms" />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  )
}
