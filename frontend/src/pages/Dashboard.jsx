import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import KPICard from "../components/analytics/KPICard";
import MonthlyTrendsChart from "../components/analytics/MonthlyTrendsChart";
import ProductDistributionChart from "../components/analytics/ProductDistributionChart";
import DocumentFlowChart from "../components/analytics/DocumentFlowChart";
import POLifecycleInsights from "../components/analytics/POLifecycleInsights";
import RecentDocumentsTable from "../components/analytics/RecentDocumentsTable";
import { analyticsAPI } from "../api/analyticsAPI";
import {
  FileText,
  Truck,
  Receipt,
  FileSpreadsheet,
  Clock,
  CheckCircle,
} from "lucide-react";
import "../styles/dashboard.css";

export default function Dashboard() {

  const [kpis, setKpis] = useState(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState(null);
  const [productDistribution, setProductDistribution] = useState(null);
  const [documentFlow, setDocumentFlow] = useState(null);
  const [poLifecycle, setPOLifecycle] = useState(null);
  const [recentDocuments, setRecentDocuments] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

      const [
        kpisData,
        revenueData,
        distributionData,
        flowData,
        lifecycleData,
        documentsData,
      ] = await Promise.all([
        analyticsAPI.getKPIs().catch(() => null),
        analyticsAPI.getMonthlyRevenue().catch(() => null),
        analyticsAPI.getProductDistribution().catch(() => null),
        analyticsAPI.getDocumentFlow().catch(() => null),
        analyticsAPI.getPOLifecycle().catch(() => null),
        analyticsAPI.getRecentDocuments().catch(() => null),
      ]);

      setKpis(kpisData);
      setMonthlyRevenue(revenueData);
      setProductDistribution(distributionData);
      setDocumentFlow(flowData);
      setPOLifecycle(lifecycleData);
      setRecentDocuments(documentsData);
    } catch (error) {
      console.error("Failed to fetch analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <Sidebar />
        <div className="dashboard-content">
          <div className="loading-state">
            <div className="loading-spinner"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <Sidebar />
      <div className="dashboard-content">
        {/* Header */}
        <div className="dashboard-header">
          <h1 className="dashboard-title">Analytics Dashboard</h1>
          <p className="dashboard-subtitle">
            Comprehensive insights across Purchase Orders, Delivery Notes, Invoices, and E-Way Bills
          </p>
        </div>

        {/* KPI Cards */}
        <div className="kpi-grid">
          {kpis && (
            <>
              <KPICard
                title="Purchase Orders"
                value={kpis.total_pos}
                change={kpis.changes?.pos_change || 0}
                icon={FileText}
                color="#E8EAF6"
              />
              <KPICard
                title="Delivery Notes"
                value={kpis.total_dns}
                change={kpis.changes?.dns_change || 0}
                icon={Truck}
                color="#E0F2F1"
              />
              <KPICard
                title="Tax Invoices"
                value={kpis.total_invoices}
                change={kpis.changes?.invoices_change || 0}
                icon={Receipt}
                color="#FFF3E0"
              />
              <KPICard
                title="E-Way Bills"
                value={kpis.total_eway_bills}
                change={kpis.changes?.eway_change || 0}
                icon={FileSpreadsheet}
                color="#F3E5F5"
              />
              <KPICard
                title="Pending Documents"
                value={kpis.pending_documents}
                change={0}
                icon={Clock}
                color="#FFF9C4"
              />
              <KPICard
                title="Processed Documents"
                value={kpis.processed_documents}
                change={0}
                icon={CheckCircle}
                color="#E8F5E9"
              />
            </>
          )}
        </div>

        {/* Charts Row 1: Monthly Trends & Product Distribution */}
        <div className="charts-row">
          <MonthlyTrendsChart data={monthlyRevenue} />
          <ProductDistributionChart data={productDistribution} />
        </div>

        {/* Charts Row 2: Document Flow & PO Lifecycle */}
        <div className="charts-row">
          <DocumentFlowChart data={documentFlow} />
          <POLifecycleInsights data={poLifecycle} />
        </div>

        {/* Recent Documents Table */}
        <div className="charts-row-single">
          <RecentDocumentsTable data={recentDocuments} />
        </div>
      </div>
    </div>
  );
}
