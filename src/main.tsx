import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import Layout from './Layout.tsx'
import UrineTest from './components/UrineTest.tsx'
import Home from './components/Home.tsx'
import Prescription from './components/Prescription.tsx'
import Report from './components/Report.tsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout/>,
    children: [
      {
        path: "",
        element: <Home/>
      },
      {
        path: "urine-test",
        element: <UrineTest/>
      },
      {
        path: "prescription",
        element: <Prescription/>
      },
      {
        path: "report",
        element: <Report/>
      }
    ]
  }
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* <App /> */}
    <RouterProvider router={router}/>
  </StrictMode>,
)
