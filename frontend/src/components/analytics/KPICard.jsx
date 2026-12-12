import { TrendingUp, TrendingDown } from 'lucide-react';
import './KPICard.css';

export default function KPICard({ title, value, change, icon: Icon, color }) {
    const isPositive = change >= 0;

    return (
        <div className="kpi-card" style={{ '--kpi-color': color }}>
            <div className="kpi-header">
                <div className="kpi-icon-wrapper">
                    <Icon className="kpi-icon" />
                </div>
                <div className={`kpi-change ${isPositive ? 'positive' : 'negative'}`}>
                    {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    <span>{Math.abs(change)}%</span>
                </div>
            </div>
            <div className="kpi-body">
                <div className="kpi-value">{value.toLocaleString()}</div>
                <div className="kpi-title">{title}</div>
            </div>
        </div>
    );
}
