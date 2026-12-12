import { AlertCircle, Clock, Calendar, XCircle } from 'lucide-react';
import './POLifecycleInsights.css';

export default function POLifecycleInsights({ data }) {
    if (!data) {
        return (
            <div className="chart-container">
                <h3 className="chart-title">PO Lifecycle Insights</h3>
                <div className="empty-state">
                    <p>No PO lifecycle data available</p>
                </div>
            </div>
        );
    }

    const insights = [
        {
            label: 'Expiring in 0-30 days',
            value: data.expiring_0_30,
            icon: AlertCircle,
            color: '#EF5350',
            bgColor: '#FFEBEE'
        },
        {
            label: 'Expiring in 31-60 days',
            value: data.expiring_31_60,
            icon: Clock,
            color: '#FFA726',
            bgColor: '#FFF3E0'
        },
        {
            label: 'Expiring in 61-90 days',
            value: data.expiring_61_90,
            icon: Calendar,
            color: '#FFCA28',
            bgColor: '#FFF9C4'
        },
        {
            label: 'Already Expired',
            value: data.expired,
            icon: XCircle,
            color: '#9E9E9E',
            bgColor: '#F5F5F5'
        }
    ];

    return (
        <div className="chart-container">
            <h3 className="chart-title">PO Lifecycle Insights</h3>
            <p className="chart-subtitle">Track expiring purchase orders</p>
            <div className="lifecycle-grid">
                {insights.map((insight, index) => {
                    const Icon = insight.icon;
                    return (
                        <div
                            key={index}
                            className="lifecycle-item"
                            style={{
                                backgroundColor: insight.bgColor,
                                borderLeft: `4px solid ${insight.color}`
                            }}
                        >
                            <div className="lifecycle-icon" style={{ color: insight.color }}>
                                <Icon className="w-5 h-5" />
                            </div>
                            <div className="lifecycle-content">
                                <div className="lifecycle-value" style={{ color: insight.color }}>
                                    {insight.value}
                                </div>
                                <div className="lifecycle-label">{insight.label}</div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
