// Assets tab with search, status/type filters, 3-column card grid, modal, and pagination
import { useEffect, useState } from 'react';
import api from '../api.js';
import { isAdmin } from '../auth.js';
import Icon from './Icons.jsx';
import StatusBadge from './StatusBadge.jsx';
import Pagination from './Pagination.jsx';
import Modal from './Modal.jsx';
import AddAssetModal from './AddAssetModal.jsx';

const ASSET_LIMIT = 6;
const ASSET_STATUSES = ['Operational', 'Under Maintenance', 'Faulty'];
const ASSET_TYPES = ['Solar Panel', 'Inverter', 'Battery System', 'Monitoring Unit', 'Transformer'];
const ASSET_IMAGES = {
  'Solar Panel': '/images/assets/solar-panel.jpg',
  Inverter: '/images/assets/inverter.jpg',
  'Battery System': '/images/assets/battery.jpg',
  'Monitoring Unit': '/images/assets/monitoring.jpg',
  Transformer: '/images/assets/transformer.jpg',
};

export default function PlantAssetsTab({ plantId }) {
  const [assets, setAssets] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    async function loadAssets() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/api/plants/${plantId}/assets`, {
          params: { search, status, type, page, limit: ASSET_LIMIT },
        });
        if (!cancelled) {
          setAssets(res.data.data);
          setTotal(res.data.total);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || 'Could not load assets');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAssets();
    return () => {
      cancelled = true;
    };
  }, [plantId, search, status, type, page, reloadKey]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-6">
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
            placeholder="Search assets by name or serial number..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          aria-label="Filter by Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="">Filter by Status</option>
          {ASSET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by Type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
        >
          <option value="">Filter by Type</option>
          {ASSET_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        {isAdmin() && (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
          >
            <Icon name="plus" className="w-4 h-4" />
            <span>Add Asset</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading assets...
        </div>
      ) : assets.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No assets match your filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {assets.map((asset) => (
            <div
              key={asset.id}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between"
            >
              <div>
                {asset.image_url || ASSET_IMAGES[asset.type] ? (
                  <img
                    src={asset.image_url || ASSET_IMAGES[asset.type]}
                    alt={asset.name}
                    className="w-full h-36 object-cover rounded-lg mb-4 bg-slate-100"
                  />
                ) : (
                  <div className="w-full h-36 rounded-lg mb-4 bg-slate-100 flex flex-col items-center justify-center text-slate-400">
                    <Icon name="assets" className="w-8 h-8 mb-1 text-indigo-400" />
                    <span className="text-xs font-medium text-slate-500">{asset.type}</span>
                  </div>
                )}

                <h3 className="text-base font-semibold text-slate-900">{asset.name}</h3>
                <p className="text-xs text-slate-500 mb-2.5">{asset.type}</p>

                <div className="mb-3.5">
                  <StatusBadge status={asset.status} />
                </div>

                <dl className="space-y-1.5 text-xs text-slate-600 mb-4">
                  <div className="flex items-center gap-2">
                    <Icon name="hash" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <dt className="text-slate-500">Serial No.:</dt>
                    <dd className="text-slate-800 truncate">{asset.serial_no}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon name="sites" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <dt className="text-slate-500">Location:</dt>
                    <dd className="text-slate-800 truncate">{asset.location || '-'}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon name="calendar" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <dt className="text-slate-500">Installed:</dt>
                    <dd className="text-slate-800">
                      {asset.installed_on?.slice(0, 10) || '-'}
                    </dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon name="performance" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <dt className="text-slate-500">Last Activity:</dt>
                    <dd className="text-slate-800">
                      {asset.last_activity?.slice(0, 10) || '-'}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAsset(asset)}
                className="w-full py-2 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                View Details
              </button>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} total={total} limit={ASSET_LIMIT} onPageChange={setPage} />

      {showAdd && (
        <AddAssetModal
          plantId={plantId}
          onClose={() => setShowAdd(false)}
          onCreated={() => {
            setPage(1);
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      {selectedAsset && (
        <Modal title={selectedAsset.name} onClose={() => setSelectedAsset(null)}>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Type:</dt>
              <dd className="font-medium text-slate-900">{selectedAsset.type}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Status:</dt>
              <dd>
                <StatusBadge status={selectedAsset.status} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Serial No.:</dt>
              <dd className="font-medium text-slate-900">{selectedAsset.serial_no}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Location:</dt>
              <dd className="text-slate-900">{selectedAsset.location || '-'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Installed:</dt>
              <dd className="text-slate-900">
                {selectedAsset.installed_on?.slice(0, 10) || '-'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Last Activity:</dt>
              <dd className="text-slate-900">
                {selectedAsset.last_activity?.slice(0, 10) || '-'}
              </dd>
            </div>
          </dl>
        </Modal>
      )}
    </div>
  );
}
