// Plant Detail page with Overview, Performance, Assets, Maintenance Logs, and Alerts tabs
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../api.js';
import Icon from '../components/Icons.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import PlantOverviewTab from '../components/PlantOverviewTab.jsx';
import PlantAssetsTab from '../components/PlantAssetsTab.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'dashboard' },
  { id: 'performance', label: 'Performance', icon: 'energy' },
  { id: 'assets', label: 'Assets', icon: 'wrench' },
  { id: 'maintenance', label: 'Maintenance Logs', icon: 'calendar' },
  { id: 'alerts', label: 'Alerts', icon: 'alerts' },
];

export default function PlantDetailPage() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [plant, setPlant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [perfData, setPerfData] = useState(null);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadPlant() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/api/plants/${id}`);
        if (!ignore) setPlant(res.data);
      } catch (err) {
        if (!ignore) setError(err.response?.data?.error || 'Could not load plant');
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadPlant();
    return () => {
      ignore = true;
    };
  }, [id]);

  useEffect(() => {
    if (activeTab === 'overview' || activeTab === 'assets') return;
    let cancelled = false;

    async function loadTabData() {
      setTabLoading(true);
      setTabError('');
      try {
        if (activeTab === 'performance') {
          const res = await api.get('/api/performance', { params: { plantId: id } });
          if (!cancelled) setPerfData(res.data);
        } else if (activeTab === 'maintenance') {
          const res = await api.get(`/api/plants/${id}/maintenance-logs`);
          if (!cancelled) setMaintenanceLogs(res.data.data);
        } else if (activeTab === 'alerts') {
          const res = await api.get(`/api/plants/${id}/alerts`);
          if (!cancelled) setAlerts(res.data.data);
        }
      } catch (err) {
        if (!cancelled) setTabError(err.response?.data?.error || 'Could not load tab data');
      } finally {
        if (!cancelled) setTabLoading(false);
      }
    }

    loadTabData();
    return () => {
      cancelled = true;
    };
  }, [activeTab, id]);

  if (loading) {
    return <p className="max-w-6xl mx-auto text-sm text-slate-500">Loading plant details...</p>;
  }

  if (error || !plant) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg mb-4">
          {error || 'Plant not found'}
        </div>
        <Link to="/plants" className="text-sm text-indigo-600 hover:underline">
          Back to Solar Plant List
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Solar Plant Detail: {plant.name}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Comprehensive overview of a selected solar energy plant, including operational data,
          performance metrics, and maintenance history.
        </p>
      </div>

      <div className="border-b border-slate-200 mb-6 flex flex-wrap gap-6">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 pb-3 text-sm font-medium border-b-2 -mb-px cursor-pointer transition-colors ${
                isActive
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon name={tab.icon} className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {tabError && activeTab !== 'overview' && activeTab !== 'assets' && (
        <div className="mb-4 px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
          {tabError}
        </div>
      )}

      {activeTab === 'overview' && <PlantOverviewTab plant={plant} />}

      {activeTab === 'assets' && <PlantAssetsTab plantId={id} />}

      {activeTab === 'performance' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Daily Energy Generation (MWh)</h2>
              <p className="text-xs text-slate-500">Last 30 days of recorded output</p>
            </div>
            {perfData && (
              <div className="flex gap-6 text-sm">
                <div>
                  <span className="text-slate-500">Total Energy: </span>
                  <span className="font-semibold text-slate-900">
                    {perfData.summary.total_energy_mwh} MWh
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Avg Efficiency: </span>
                  <span className="font-semibold text-slate-900">
                    {perfData.summary.avg_efficiency_pct}%
                  </span>
                </div>
              </div>
            )}
          </div>

          {tabLoading || !perfData ? (
            <p className="py-12 text-center text-sm text-slate-500">Loading chart...</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={perfData.daily_energy}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="log_date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="energy_mwh"
                    name="Energy (MWh)"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {activeTab === 'maintenance' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Maintenance Logs</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Asset</th>
                  <th className="px-6 py-3.5">Description</th>
                  <th className="px-6 py-3.5">Performed On</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tabLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                      Loading maintenance logs...
                    </td>
                  </tr>
                ) : maintenanceLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                      No maintenance logs recorded.
                    </td>
                  </tr>
                ) : (
                  maintenanceLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {log.asset_name || 'Plant-wide'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{log.description}</td>
                      <td className="px-6 py-4 text-slate-500">
                        {log.performed_on?.slice(0, 10) || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={log.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Alerts</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Asset</th>
                  <th className="px-6 py-3.5">Message</th>
                  <th className="px-6 py-3.5">Severity</th>
                  <th className="px-6 py-3.5">Created At</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tabLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                      Loading alerts...
                    </td>
                  </tr>
                ) : alerts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                      No alerts for this plant.
                    </td>
                  </tr>
                ) : (
                  alerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {alert.asset_name || 'Plant-wide'}
                      </td>
                      <td className="px-6 py-4 text-slate-600">{alert.message}</td>
                      <td className="px-6 py-4">
                        <StatusBadge status={alert.severity} />
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {alert.created_at?.slice(0, 10) || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={alert.resolved ? 'Resolved' : 'Open'} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
