import apiClient from './apiClient';

const ANALYTICS_PATH = '/analytics';

export const analyticsAPI = {
    // Get KPI summary with month-over-month changes
    getKPIs: async () => {
        const response = await apiClient.get(`${ANALYTICS_PATH}/kpis`);
        return response.data;
    },

    // Get monthly revenue trends
    getMonthlyRevenue: async (months = 12) => {
        const response = await apiClient.get(`${ANALYTICS_PATH}/monthly-revenue`, {
            params: { months }
        });
        return response.data;
    },

    // Get product category distribution
    getProductDistribution: async () => {
        const response = await apiClient.get(`${ANALYTICS_PATH}/product-distribution`);
        return response.data;
    },

    // Get document flow comparison
    getDocumentFlow: async (months = 6) => {
        const response = await apiClient.get(`${ANALYTICS_PATH}/document-flow`, {
            params: { months }
        });
        return response.data;
    },

    // Get PO lifecycle insights
    getPOLifecycle: async () => {
        const response = await apiClient.get(`${ANALYTICS_PATH}/po-lifecycle`);
        return response.data;
    },

    // Get recent documents
    getRecentDocuments: async (limit = 10) => {
        const response = await apiClient.get(`${ANALYTICS_PATH}/recent-documents`, {
            params: { limit }
        });
        return response.data;
    }
};
