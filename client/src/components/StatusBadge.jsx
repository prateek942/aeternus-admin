// Colored pill badge for plant, asset, maintenance, and alert statuses
const BADGE_STYLES = {
  Operational: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Optimal: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  Maintenance: 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Maintenance': 'bg-amber-50 text-amber-700 border-amber-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',

  Offline: 'bg-rose-50 text-rose-700 border-rose-200',
  Faulty: 'bg-rose-50 text-rose-700 border-rose-200',
  Suboptimal: 'bg-rose-50 text-rose-700 border-rose-200',
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  critical: 'bg-rose-100 text-rose-800 border-rose-300',

  'Under Construction': 'bg-slate-100 text-slate-700 border-slate-200',
  Scheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export default function StatusBadge({ status }) {
  const style = BADGE_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${style}`}>
      {status}
    </span>
  );
}
