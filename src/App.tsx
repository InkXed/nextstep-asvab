import { Routes, Route } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import TestIntro from './pages/test/TestIntro'
import TestRunner from './pages/test/TestRunner'
import FloorFinderResults from './pages/test/FloorFinderResults'
import AfqtResults from './pages/test/AfqtResults'
import StudyList from './pages/study/StudyList'
import StudyModule from './pages/study/StudyModule'
import MyProgress from './pages/MyProgress'
import Legal from './pages/Legal'

/**
 * Placeholder for screens still being reconstructed. Each will be replaced by a
 * faithful rebuild verified against the live site.
 */
function Placeholder({ title }: { title: string }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <h1 className="font-heading font-bold text-2xl text-navy mb-2">{title}</h1>
      <p className="text-text-secondary text-sm">This screen is being rebuilt from the live app.</p>
    </div>
  )
}

export default function App() {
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

        <Route path="/recruiter/login" element={<Placeholder title="Recruiter Login" />} />

        <Route path="/disclaimer" element={<Legal page="disclaimer" />} />
        <Route path="/privacy" element={<Legal page="privacy" />} />
        <Route path="/terms" element={<Legal page="terms" />} />

        <Route path="*" element={<Placeholder title="Page Not Found" />} />
      </Routes>
    </Layout>
  )
}
