export default function SummaryBox({ label, value, icon: Icon, highlight = false }) {
  return (
    <div
      className={`
        bg-white rounded-lg shadow-sm border p-6
        ${highlight ? 'border-purple-200 bg-purple-50' : 'border-gray-200'}
      `}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <div
            className={`text-2xl font-bold ${highlight ? 'text-purple-700' : 'text-gray-900'
              }`}
          >
            {value}
          </div>
        </div>
        {Icon && (
          <div
            className={`
              p-3 rounded-lg
              ${highlight ? 'bg-purple-100' : 'bg-gray-100'}
            `}
          >
            <Icon
              className={`w-6 h-6 ${highlight ? 'text-purple-600' : 'text-gray-600'
                }`}
            />
          </div>
        )}
      </div>
    </div>
  );
}
