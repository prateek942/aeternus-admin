// Simple placeholder page for routes not implemented yet
export default function PlaceholderPage({ title }) {
  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-sm text-slate-500">Coming soon</p>
      </div>
    </div>
  );
}
