import axios from 'axios';

// Create axios instance with base URL
const api = axios.create({
  baseURL: import.meta.env.PROD 
    ? 'https://multinote-backend.vercel.app/api' // Production URL with /api prefix
    : 'http://localhost:3002/api' // Development URL with /api prefix - Updated to port 3002
});

// Add request interceptor to add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized errors by redirecting to login
    if (error.response && error.response.status === 401) {
      // Only redirect if we're not already on the login page
      if (window.location.pathname !== '/login' && window.location.pathname !== '/signup') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  signup: async (email, password, organizationName) => {
    const response = await api.post('/auth/signup', { email, password, organizationName });
    return response.data;
  },
  updateProfile: async (profileData) => {
    const response = await api.put('/auth/profile', profileData);
    return response.data;
  },
  changePassword: async (passwordData) => {
    const response = await api.put('/auth/change-password', passwordData);
    return response.data;
  },
  deleteAccount: async () => {
    const response = await api.delete('/auth/account');
    return response.data;
  }
};

// Notes API
export const notesAPI = {
  getNotes: async () => {
    const response = await api.get('/notes');
    return response.data;
  },
  createNote: async (noteData) => {
    const response = await api.post('/notes', noteData);
    return response.data;
  },
  getNoteById: async (id) => {
    const response = await api.get(`/notes/${id}`);
    return response.data;
  },
  updateNote: async (id, noteData) => {
    const response = await api.put(`/notes/${id}`, noteData);
    return response.data;
  },
  deleteNote: async (id) => {
    const response = await api.delete(`/notes/${id}`);
    return response.data;
  },
  // New RBAC endpoints
  getNotesStats: async () => {
    const response = await api.get('/notes/admin/stats');
    return response.data;
  },
  bulkDeleteNotes: async (noteIds) => {
    const response = await api.delete('/notes/admin/bulk-delete', { data: { noteIds } });
    return response.data;
  }
};

// Tenant API (New security features)
export const tenantAPI = {
  getTenantInfo: async () => {
    const response = await api.get('/tenants/info');
    return response.data;
  },
  getTenantUsers: async () => {
    const response = await api.get('/tenants/users');
    return response.data;
  },
  inviteUser: async (email, role = 'MEMBER') => {
    const response = await api.post('/tenants/users/invite', { email, role });
    return response.data;
  },
  updateUserRole: async (userId, role) => {
    const response = await api.put(`/tenants/users/${userId}/role`, { role });
    return response.data;
  },
  removeUser: async (userId) => {
    const response = await api.delete(`/tenants/users/${userId}`);
    return response.data;
  },
  upgradePlan: async (plan) => {
    const response = await api.put('/tenants/plan', { plan });
    return response.data;
  },
  updateOrganizationName: async (name) => {
    const response = await api.put('/tenants/organization/name', { name });
    return response.data;
  }
};

// Organization API endpoints
export const organizationAPI = {
  // Create new organization
  createOrganization: async (organizationName) => {
    const response = await api.post('/organizations/create', { organizationName });
    return response.data;
  },

  // Get user's organizations
  getUserOrganizations: async () => {
    const response = await api.get('/organizations/my-organizations');
    return response.data;
  },

  // Switch active organization
  switchOrganization: async (tenantId) => {
    const response = await api.post('/organizations/switch', { tenantId });
    return response.data;
  },

  // Invite user to organization
  inviteUser: async (email, role = 'MEMBER') => {
    const response = await api.post('/organizations/invite', { email, role });
    return response.data;
  },

  // Get organization members
  getMembers: async () => {
    const response = await api.get('/organizations/members');
    return response.data;
  },

  // Remove user from organization
  removeUser: async (userId) => {
    const response = await api.delete(`/organizations/members/${userId}`);
    return response.data;
  },

  // Update user role
  updateUserRole: async (userId, role) => {
    const response = await api.put(`/organizations/members/${userId}/role`, { role });
    return response.data;
  }
};

export default api;