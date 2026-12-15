// Solar Plant List page with search, status filter, add modal, and pagination
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { isAdmin } from '../auth.js';
import Icon from '../components/Icons.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import AddPlantModal from '../components/AddPlantModal.jsx';

const PAGE_LIMIT = 10;

export default function PlantsPage() {
  const [plants, setPlants] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Small debounce so typing doesn't query the API on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    async function loadPlants() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/api/plants', {
          params: { search, status, page, limit: PAGE_LIMIT },
        });
        if (!cancelled) {
          setPlants(res.data.data);
          setTotal(res.data.total);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Could not load solar plants');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPlants();
    return () => {
      cancelled = true;
    };
  }, [search, status, page, reloadKey]);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Aeternus Admin</h1>
        <p className="mt-1 text-sm text-slate-500">
          Solar Plant List: Manage and monitor all registered solar energy facilities.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative flex-1 min-w-60">
          <Icon
            name="search"
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search by plant name or location..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="relative flex items-center">
          <Icon
            name="filter"
            className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none"
          />
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="">Status: All</option>
            <option value="Operational">Operational</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Offline">Offline</option>
            <option value="Under Construction">Under Construction</option>
          </select>
        </div>

        {isAdmin() && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            <Icon name="arrowUpRight" className="w-4 h-4" />
            <span>Add New Plant</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Solar Plants Overview</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-3.5">Plant Name</th>
                <th className="px-6 py-3.5">Location</th>
                <th className="px-6 py-3.5">Capacity (MW)</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Last Updated</th>
                <th className="px-6 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Loading plants...
                  </td>
                </tr>
              ) : plants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    No solar plants found.
                  </td>
                </tr>
              ) : (
                plants.map((plant) => (
                  <tr key={plant.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-medium text-slate-900">{plant.name}</td>
                    <td className="px-6 py-4 text-slate-500">{plant.location}</td>
                    <td className="px-6 py-4 text-slate-700">
                      {Number(plant.capacity_mw).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={plant.status} />
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {plant.updated_at?.slice(0, 10) || '-'}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <Link
                        to={`/plants/${plant.id}`}
                        aria-label={`View ${plant.name}`}
                        className="inline-flex items-center justify-center p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-md"
                      >
                        <Icon name="eye" className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination page={page} total={total} limit={PAGE_LIMIT} onPageChange={setPage} />

      {showModal && (
        <AddPlantModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setPage(1);
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
