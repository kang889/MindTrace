import { lazy, Suspense } from 'react'
import { createHashRouter, Link, Navigate, RouterProvider, useParams } from 'react-router-dom'
import { isTopic } from '../content/worlds'
import Topics from '../pages/Topics'

const Play = lazy(() => import('../pages/Play'))

function Unavailable({ failed = false }: { failed?: boolean }) {
  return <main className="content-width unavailable"><h1>{failed ? 'The room could not start' : 'World unavailable'}</h1>
    <Link className="button button-primary" to="/topics">Choose a world</Link></main>
}

function WorldRoute() {
  const { topic } = useParams()
  if (!isTopic(topic)) return <Navigate to="/topics" replace state={{ unavailable: true }} />
  return <Suspense fallback={<main className="content-width unavailable" role="status">Opening world…</main>}>
    <Play topic={topic} key={topic} />
  </Suspense>
}

const router = createHashRouter([
  { path: '/', element: <Topics /> },
  { path: '/topics', element: <Topics /> },
  { path: '/play/:topic', element: <WorldRoute />, errorElement: <Unavailable failed /> },
  { path: '*', element: <Unavailable /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
