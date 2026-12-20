import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './views/Home'
import Studio from './views/Studio'
import Viewer from './views/Viewer'
import Folio from './views/Folio'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/p" element={<Viewer />} />
        <Route path="/folio" element={<Folio />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  )
}
