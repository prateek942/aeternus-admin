// Main app routes wrapped in auth guard and shared admin layout
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { getToken } from './auth.js';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlantsPage from './pages/PlantsPage.jsx';
import PlantDetailPage from './pages/PlantDetailPage.jsx';
import PerformancePage from './pages/PerformancePage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

function RequireAuth() {
  return getToken() ? <Outlet /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Navigate to="/plants" replace />} />
            <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
            <Route path="/performance" element={<PerformancePage />} />
            <Route path="/plants" element={<PlantsPage />} />
            <Route path="/plants/:id" element={<PlantDetailPage />} />
            <Route path="/energy" element={<PlaceholderPage title="Energy Consumption" />} />
            <Route path="/assets" element={<PlaceholderPage title="Asset Management" />} />
            <Route path="/sites" element={<PlaceholderPage title="Sites & Projects" />} />
            <Route path="/users" element={<PlaceholderPage title="Users & Roles" />} />
            <Route path="/reports" element={<PlaceholderPage title="Reports" />} />
            <Route path="/alerts" element={<PlaceholderPage title="Alerts & Notifications" />} />
            <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
            <Route path="/support" element={<PlaceholderPage title="Support & Help" />} />
            <Route path="*" element={<PlaceholderPage title="Page Not Found" />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
