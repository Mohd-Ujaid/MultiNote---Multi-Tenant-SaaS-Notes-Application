import { create } from 'zustand';
import { authAPI } from '../services/api';

const useAuthStore = create((set) => ({
  currentUser: null,
  loading: false,
  error: null,
  isAuthenticated: false,
  isAdmin: false,

  initializeAuth: async () => {
    set({ loading: true, error: null });
    try {
      const storedUser = localStorage.getItem('user');
      const token = localStorage.getItem('token');

      if (storedUser && token) {
        const user = JSON.parse(storedUser);
        set({
          currentUser: user,
          isAuthenticated: true,
          isAdmin: user.role === 'ADMIN' // Now using the direct role field
        });

        // Verify token is still valid and get current user data
        try {
          const { user: currentUser } = await authAPI.getCurrentUser();
          set({
            currentUser,
            isAuthenticated: true,
            isAdmin: currentUser.role === 'ADMIN' // Backend now includes direct role
          });
          localStorage.setItem('user', JSON.stringify(currentUser));
        } catch {
          // Token invalid, clear storage
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          set({ currentUser: null, isAuthenticated: false, isAdmin: false });
        }
      }
    } catch (err) {
      set({ error: 'Failed to initialize authentication' });
    } finally {
      set({ loading: false });
    }
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = await authAPI.login(email, password);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      set({
        currentUser: user,
        isAuthenticated: true,
        isAdmin: user.role === 'ADMIN' // Uses direct role field from JWT/database
      });
      return user;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to login' });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  signup: async (email, password, organizationName) => {
    set({ loading: true, error: null });
    try {
      const { token, user } = await authAPI.signup(email, password, organizationName);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      set({
        currentUser: user,
        isAuthenticated: true,
        isAdmin: user.role === 'ADMIN' // Organization creator becomes admin automatically
      });
      return user;
    } catch (err) {
      set({ error: err.response?.data?.message || 'Failed to sign up' });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({
      currentUser: null,
      isAuthenticated: false,
      isAdmin: false,
      error: null,
      loading: false
    });
  },

  clearError: () => set({ error: null })
}));

export default useAuthStore;
