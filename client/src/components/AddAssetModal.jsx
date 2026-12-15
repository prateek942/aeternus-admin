// Modal form for adding an asset to a plant via POST /api/plants/:id/assets
import { useState } from 'react';
import api from '../api.js';
import Modal from './Modal.jsx';

const ASSET_TYPES = ['Solar Panel', 'Inverter', 'Battery System', 'Monitoring Unit', 'Transformer'];
const ASSET_STATUSES = ['Operational', 'Under Maintenance', 'Faulty'];

export default function AddAssetModal({ plantId, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    type: 'Solar Panel',
    status: 'Operational',
    serial_no: '',
    location: '',
    installed_on: '',
    image_url: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      await api.post(`/api/plants/${plantId}/assets`, form);
      onCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add asset');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Add Asset" onClose={onClose}>
      {error && (
        <p className="mb-3 text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Asset Name</label>
          <input
            name="name"
            required
            value={form.name}
            onChange={updateField}
            placeholder="String Inverter 4"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
            <select
              name="type"
              value={form.type}
              onChange={updateField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {ASSET_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
            <select
              name="status"
              value={form.status}
              onChange={updateField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {ASSET_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Serial No.</label>
            <input
              name="serial_no"
              required
              value={form.serial_no}
              onChange={updateField}
              placeholder="SR-INV-004"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Installed Date</label>
            <input
              name="installed_on"
              type="date"
              value={form.installed_on}
              onChange={updateField}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
          <input
            name="location"
            value={form.location}
            onChange={updateField}
            placeholder="Inverter Pad 4"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Image URL (optional)
          </label>
          <input
            name="image_url"
            value={form.image_url}
            onChange={updateField}
            placeholder="https://..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Asset'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
