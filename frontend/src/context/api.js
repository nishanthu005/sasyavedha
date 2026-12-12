import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

// Attach the session token (if present) to every request made through this instance.
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('sasyavedha_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If a session is invalid/expired, clear it out so the app falls back to the login screen.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('sasyavedha_token');
      localStorage.removeItem('sasyavedha_user');
      if (window.location) {
        window.location.reload();
      }
    }
    return Promise.reject(error);
  }
);

export const getDashboard = (location, defaultCrop) =>
  API.get('/dashboard', { params: { ...(location ? { location } : {}), ...(defaultCrop ? { default_crop: defaultCrop } : {}) } });
export const detectDisease = (crop, imageBase64) => API.post('/detect-disease', { crop, image: imageBase64 });
export const predictYield = (data) => API.post('/predict-yield', data);
export const getIrrigation = (data) => API.post('/irrigation', data);
export const getFertilizer = (data) => API.post('/fertilizer', data);
export const getFieldDashboard = (fieldId, location, defaultCrop) =>
  API.get(`/dashboard/field/${fieldId}`, { params: { ...(location ? { location } : {}), ...(defaultCrop ? { default_crop: defaultCrop } : {}) } });
export const createField = (data) => API.post('/fields', data);
export const seedSampleFields = () => API.post('/fields/sample');
export const deleteField = (fieldId) => API.delete(`/fields/${fieldId}`);
export const updateFieldCrop = (fieldId, crop) => API.put(`/fields/${fieldId}/crop`, { crop });
export const getModuleHistory = (moduleName, limit = 20) =>
  API.get('/history', { params: { ...(moduleName ? { module: moduleName } : {}), limit } });
export const saveModuleHistory = (entry) => API.post('/history', entry);
export const deleteModuleHistory = (recordId) => API.delete(`/history/${recordId}`);
export const getUsers = () => API.get('/auth/users');
export const addTeamMember = (memberData) => API.post('/auth/users', memberData);
export const getMemberFields = (userId) => API.get(`/auth/users/${userId}/fields`);
export const updateUserAccess = (userId, changes) => API.put(`/auth/users/${userId}`, changes);

// Enterprise API endpoints
export const getEnterpriseOverview = () => API.get('/enterprise/overview');
export const getFarms = () => API.get('/enterprise/farms');
export const createFarm = (farmData) => API.post('/enterprise/farms', farmData);
export const updateFarm = (farmId, farmData) => API.put(`/enterprise/farms/${farmId}`, farmData);
export const getFarmAnalytics = (farmId) => API.get(`/enterprise/farms/${farmId}/analytics`);
export const getAdvancedAnalytics = (params) => API.get('/enterprise/analytics', { params });
export const getTeamMembers = () => API.get('/enterprise/team');
export const inviteTeamMember = (memberData) => API.post('/enterprise/team/invite', memberData);
export const updateTeamRole = (userId, role) => API.put(`/enterprise/team/${userId}/role`, { role });
export const getInventory = () => API.get('/enterprise/inventory');
export const createInventoryItem = (data) => API.post('/enterprise/inventory', data);
export const updateInventory = (itemId, data) => API.put(`/enterprise/inventory/${itemId}`, data);
export const deleteInventoryItem = (itemId) => API.delete(`/enterprise/inventory/${itemId}`);
export const getApiKeys = () => API.get('/enterprise/keys');
export const createApiKey = (data) => API.post('/enterprise/keys', data);
export const updateApiKey = (keyId, data) => API.put(`/enterprise/keys/${keyId}`, data);
export const deleteApiKey = (keyId) => API.delete(`/enterprise/keys/${keyId}`);
export const getEnterpriseSettings = () => API.get('/enterprise/settings');
export const saveEnterpriseSettings = (data) => API.put('/enterprise/settings', data);
export const getReports = (params) => API.get('/enterprise/reports', { params });
export const generateReport = (reportConfig) => API.post('/enterprise/reports/generate', reportConfig);

// Climate Simulation API endpoints
export const runClimateSimulation = (simulationParams) => API.post('/climate/simulation', simulationParams);
export const getClimateScenarios = () => API.get('/climate/scenarios');
export const getClimateImpactData = (crop, scenario, timeHorizon) => API.get('/climate/impact', { params: { crop, scenario, timeHorizon } });
export const getAdaptationRecommendations = (impactData) => API.post('/climate/adaptation', impactData);
export const getHistoricalClimateData = (location, years) => API.get('/climate/historical', { params: { location, years } });
