import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { ChalkBoardPage } from './pages/ChalkBoardPage';
import { ContourDeskPage } from './pages/ContourDeskPage';
import { DispatchSheetPage } from './pages/DispatchSheetPage';
import { DriverNotesPage } from './pages/DriverNotesPage';
import { HomePage } from './pages/HomePage';
import { ParentNoticePage } from './pages/ParentNoticePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/desk" element={<AppShell><ContourDeskPage /></AppShell>} />
      <Route path="/sheet" element={<AppShell><DispatchSheetPage /></AppShell>} />
      <Route path="/notes" element={<AppShell><DriverNotesPage /></AppShell>} />
      <Route path="/board" element={<AppShell><ChalkBoardPage /></AppShell>} />
      <Route path="/notice" element={<AppShell><ParentNoticePage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
