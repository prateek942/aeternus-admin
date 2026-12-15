// Modal form for creating a new solar plant via POST /api/plants
import { useState } from 'react';
import api from '../api.js';
import Modal from './Modal.jsx';

const STATUS_OPTIONS = ['Operational', 'Maintenance', 'Offline', 'Under Construction'];

export default function AddPlantModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    location: '',
    plant_code: '',
    capacity_mw: '',
    status: 'Operational',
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
      await api.post('/api/plants', {
        ...form,
        capacity_mw: Number(form.capacity_mw),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add plant');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Add New Plant" onClose={onClose}>
      {error && (
        <p className="mb-3 text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Plant Name</label>
          <input
            name="name"
            required
            value={form.name}
            onChange={updateField}
            placeholder="Desert Bloom"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
          <input
            name="location"
            required
            value={form.location}
            onChange={updateField}
            placeholder="Mojave, CA"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Plant Code</label>
            <input
              name="plant_code"
              required
              value={form.plant_code}
              onChange={updateField}
              placeholder="PLT-011"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Capacity (MW)</label>
            <input
              name="capacity_mw"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.capacity_mw}
              onChange={updateField}
              placeholder="50"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
          <select
            name="status"
            value={form.status}
            onChange={updateField}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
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
            {saving ? 'Saving...' : 'Save Plant'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
