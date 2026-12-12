import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function DocumentFlowChart({ data }) {
    if (!data || data.months.length === 0) {
        return (
            <div className="chart-container">
                <h3 className="chart-title">Document Flow Comparison</h3>
                <div className="empty-state">
                    <p>No document flow data available</p>
                </div>
            </div>
        );
    }

    const chartData = data.months.map((month, index) => ({
        month,
        POs: data.pos[index],
        DNs: data.dns[index],
        Invoices: data.invoices[index],
        'E-Way Bills': data.eway_bills[index]
    }));

    return (
        <div className="chart-container">
            <h3 className="chart-title">Document Flow Comparison</h3>
            <p className="chart-subtitle">Conversion funnel: PO → DN → Invoice → E-Way Bill</p>
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E0E0E0" />
                    <XAxis
                        dataKey="month"
                        tick={{ fill: '#78909C', fontSize: 12 }}
                        stroke="#E0E0E0"
                    />
                    <YAxis
                        tick={{ fill: '#78909C', fontSize: 12 }}
                        stroke="#E0E0E0"
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #E0E0E0',
                            borderRadius: '8px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                        }}
                    />
                    <Legend />
                    <Bar dataKey="POs" fill="#7E57C2" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="DNs" fill="#26A69A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Invoices" fill="#FFA726" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="E-Way Bills" fill="#78909C" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
