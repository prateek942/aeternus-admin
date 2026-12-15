// Performance analytics page with filters, KPI cards, Recharts charts, and log table
import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../api.js';
import Icon from '../components/Icons.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';

const LOGS_LIMIT = 10;

export default function PerformancePage() {
  const [plants, setPlants] = useState([]);
  const [filters, setFilters] = useState({ plantId: '', from: '', to: '' });
  const [appliedFilters, setAppliedFilters] = useState({ plantId: '', from: '', to: '' });
  const [metric, setMetric] = useState('energy_mwh');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logPage, setLogPage] = useState(1);

  useEffect(() => {
    api
      .get('/api/plants', { params: { limit: 100 } })
      .then((res) => setPlants(res.data.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadPerformance() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/api/performance', { params: appliedFilters });
        if (!cancelled) {
          setData(res.data);
          setLogPage(1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Could not load performance data');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPerformance();
    return () => {
      cancelled = true;
    };
  }, [appliedFilters]);

  function handleApply(e) {
    e.preventDefault();
    setAppliedFilters({ ...filters });
  }

  const summary = data?.summary;
  const dailyEnergy = data?.daily_energy || [];
  const efficiencyByPlant = data?.efficiency_by_plant || [];
  const logs = data?.logs || [];

  const pagedLogs = logs.slice((logPage - 1) * LOGS_LIMIT, logPage * LOGS_LIMIT);
  const isEfficiencyMetric = metric === 'avg_efficiency_pct';

  const kpiCards = [
    { label: 'Total Energy Produced', value: summary?.total_energy_mwh ?? 0, unit: 'MWh', icon: 'energy' },
    { label: 'Average Efficiency', value: summary?.avg_efficiency_pct ?? 0, unit: '%', icon: 'performance' },
    { label: 'Peak Output', value: summary?.peak_output_mw ?? 0, unit: 'MW', icon: 'plants' },
    { label: 'Active Plants', value: summary?.active_plants ?? 0, unit: 'Operational', icon: 'assets' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Performance and Details</h1>
        <p className="mt-1 text-sm text-slate-500">
          In-depth analysis of energy output, efficiency, and historical trends for your solar plants.
        </p>
      </div>

      <form
        onSubmit={handleApply}
        className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-slate-900">Filter Performance Data</h2>
        <p className="text-xs text-slate-500 mb-4">Select criteria to refine your performance view.</p>

        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">From Date</label>
            <input
              type="date"
              value={filters.from}
              onChange={(e) => setFilters({ ...filters, from: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">To Date</label>
            <input
              type="date"
              value={filters.to}
              onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="min-w-48">
            <label className="block text-xs font-medium text-slate-600 mb-1">Solar Plant</label>
            <select
              value={filters.plantId}
              onChange={(e) => setFilters({ ...filters, plantId: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="">All Plants</option>
              {plants.map((plant) => (
                <option key={plant.id} value={plant.id}>
                  {plant.name}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-44">
            <label className="block text-xs font-medium text-slate-600 mb-1">Metric</label>
            <select
              value={metric}
              onChange={(e) => setMetric(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="energy_mwh">Energy Output (MWh)</option>
              <option value="avg_efficiency_pct">Efficiency (%)</option>
            </select>
          </div>

          <button
            type="submit"
            className="ml-auto px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </form>

      {error && (
        <div className="px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
              <span>{kpi.label}</span>
              <Icon name={kpi.icon} className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{loading ? '...' : kpi.value}</p>
            <p className="text-xs text-slate-500 mt-1">{kpi.unit}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            {isEfficiencyMetric ? 'Daily Average Efficiency (%)' : 'Daily Energy Production (MWh)'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Historical overview from selected plants.
          </p>

          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">Loading chart...</p>
          ) : dailyEnergy.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-500">No daily data for this range.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dailyEnergy}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="log_date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey={metric}
                    name={isEfficiencyMetric ? 'Efficiency (%)' : 'Energy Production (MWh)'}
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Average Efficiency by Solar Plant (%)
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Comparative efficiency rates across solar plants.
          </p>

          {loading ? (
            <p className="py-16 text-center text-sm text-slate-500">Loading chart...</p>
          ) : efficiencyByPlant.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-500">No plant efficiency data found.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={efficiencyByPlant}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="plant_name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="avg_efficiency_pct"
                    name="Efficiency Rate (%)"
                    fill="#ec4899"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Detailed Performance Log</h2>
          <p className="text-xs text-slate-500">Recent energy production and efficiency data.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Solar Plant</th>
                <th className="px-6 py-3.5 text-right">Energy Output (kWh)</th>
                <th className="px-6 py-3.5 text-right">Efficiency (%)</th>
                <th className="px-6 py-3.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    Loading performance logs...
                  </td>
                </tr>
              ) : pagedLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                    No performance logs match the selected filters.
                  </td>
                </tr>
              ) : (
                pagedLogs.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-medium text-slate-900">{row.log_date}</td>
                    <td className="px-6 py-4 text-slate-700">{row.plant_name}</td>
                    <td className="px-6 py-4 text-right text-slate-700">
                      {Number(row.energy_kwh).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right text-slate-700">
                      {Number(row.efficiency_pct).toFixed(1)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {logs.length > 0 && (
        <Pagination page={logPage} total={logs.length} limit={LOGS_LIMIT} onPageChange={setLogPage} />
      )}
    </div>
  );
}
