import { lazy, Suspense } from 'react'
import { createHashRouter, Link, RouterProvider } from 'react-router-dom'
import Topics from '../pages/Topics'
import Trials from '../pages/Trials'
import { AudioProvider } from '../audio/AudioProvider'

const Journal = lazy(() => import('../pages/Journal'))
const Quests = lazy(() => import('../pages/Quests'))
const CustomQuest = lazy(() => import('../pages/CustomQuest'))
const Play = lazy(() => import('../pages/Play'))
const Journey = lazy(() => import('./Journey'))
const Transfer = lazy(() => import('../pages/Transfer'))
const Results = lazy(() => import('../pages/Results'))

function Unavailable({ failed = false }: { failed?: boolean }) {
  return <main className="content-width unavailable"><h1>{failed ? 'The room could not start' : 'World unavailable'}</h1>
    <Link className="button button-primary" to="/topics">Choose a world</Link></main>
}

const router = createHashRouter([{ element: <AudioProvider />, children: [
  { path: '/', element: <Topics /> },
  { path: '/topics', element: <Topics /> },
  { path: '/quests', element: <Suspense fallback={<p role="status">Opening quest book…</p>}><Quests /></Suspense> },
  { path: '/trials/:topic', element: <Trials /> },
  { path: '/play/custom-quest', element: <Suspense fallback={<p role="status">Opening the trace chamber…</p>}><CustomQuest /></Suspense> },
  { path: '/journal', element: <Suspense fallback={<main className="content-width unavailable" role="status">Opening your journal…</main>}><Journal /></Suspense> },
  {
    element: <Suspense fallback={<main className="content-width unavailable" role="status">Opening MindTrace…</main>}><Journey /></Suspense>,
    errorElement: <Unavailable failed />,
    children: [
      { path: '/play/:topic/:trialId?', element: <Play /> },
      { path: '/transfer/:topic/:trialId?', element: <Transfer /> },
      { path: '/results/:topic/:trialId?', element: <Results /> },
    ],
  },
  { path: '*', element: <Unavailable /> },
] }])

export default function App() {
  return <RouterProvider router={router} />
}
