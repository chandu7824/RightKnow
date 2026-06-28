const colors = {
  'Tenant Rights':       'bg-blue-50 text-blue-700 border border-blue-200',
  'Consumer Protection': 'bg-purple-50 text-purple-700 border border-purple-200',
  'Labour Law':          'bg-amber-50 text-amber-700 border border-amber-200',
  'Criminal':            'bg-red-50 text-red-700 border border-red-200',
  'Family Law':          'bg-pink-50 text-pink-700 border border-pink-200',
};

export default function CategoryBadge({ category }) {
  const cls = colors[category] || 'bg-neutral-100 text-neutral-600 border border-neutral-200';
  return <span className={`badge ${cls}`}>{category}</span>;
}
