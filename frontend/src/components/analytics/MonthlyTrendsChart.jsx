import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function MonthlyTrendsChart({ data }) {
    if (!data || data.months.length === 0) {
        return (
            <div className="chart-container">
                <h3 className="chart-title">Monthly Revenue Trends</h3>
                <div className="empty-state">
                    <p>No revenue data available</p>
                </div>
            </div>
        );
    }

    const chartData = data.months.map((month, index) => ({
        month,
        revenue: data.revenue[index]
    }));

    return (
        <div className="chart-container">
            <h3 className="chart-title">Monthly Revenue Trends</h3>
            <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData}>
                    <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7E57C2" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#7E57C2" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
                    <XAxis
                        dataKey="month"
                        tick={{ fill: '#78909C', fontSize: 12 }}
                        stroke="#E0E0E0"
                    />
                    <YAxis
                        tick={{ fill: '#78909C', fontSize: 12 }}
                        stroke="#E0E0E0"
                        tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #E0E0E0',
                            borderRadius: '8px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}
                        formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#7E57C2"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorRevenue)"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
