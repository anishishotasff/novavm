import React, { useEffect } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import { AppShell }   from './components/layout/AppShell'
import { Dashboard }  from './pages/Dashboard'
import { CreateVM }   from './pages/CreateVM'
import { VMDetail }   from './pages/VMDetail'
import { EditVM }     from './pages/EditVM'
import { Snapshots }  from './pages/Snapshots'
import { Monitor }    from './pages/Monitor'
import { Settings }   from './pages/Settings'
import { useNovaVM }  from './hooks/useNovaVM'
import { useAppStore } from './store/appStore'

export function App() {
  const { loadAll } = useNovaVM()
  const setLoading  = useAppStore((s) => s.setLoading)

  useEffect(() => {
    setLoading(true)
    loadAll().finally(() => setLoading(false))
  }, [loadAll, setLoading])

  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/"                 element={<Dashboard />} />
          <Route path="/create"           element={<CreateVM />} />
          <Route path="/vm/:id"           element={<VMDetail />} />
          <Route path="/vm/:id/edit"      element={<EditVM />} />
          <Route path="/vm/:id/snapshots" element={<Snapshots />} />
          <Route path="/vm/:id/monitor"   element={<Monitor />} />
          <Route path="/settings"         element={<Settings />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
