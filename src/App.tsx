import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './views/Home'
import Studio from './views/Studio'
import Viewer from './views/Viewer'
import Folio from './views/Folio'
import Directory from './views/Directory'
import Pricing from './views/Pricing'
import Loupe from './views/Loupe'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/p" element={<Viewer />} />
        <Route path="/directory" element={<Directory />} />
        <Route path="/folio" element={<Folio />} />
        <Route path="/loupe" element={<Loupe />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  )
}
