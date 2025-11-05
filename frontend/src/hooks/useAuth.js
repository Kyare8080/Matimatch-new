import { useState, useEffect, useContext, createContext } from 'react';
import { apiService, getToken, getUser, clearAuth } from '../apiUtils';
import BanMonitorService from '../services/BanMonitorService';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [banMonitorService] = useState(() => new BanMonitorService());

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const storedToken = getToken();
      const storedUser = getUser();

      if (storedToken && storedUser) {
        const isValid = await verifyToken(storedToken);
        if (isValid) {
          setToken(storedToken);
          setUser(storedUser);
          setIsAuthenticated(true);

          // Start ban monitoring for authenticated user
          banMonitorService.startMonitoring(forceLogoutDueToBan, storedUser);
        } else {
          clearAuth();
        }
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      clearAuth();
    } finally {
      setIsLoading(false);
    }
  };

  const verifyToken = async (token) => {
    try {
      const response = await apiService.verifyToken();
      return response.valid;
    } catch (error) {
      return false;
    }
  };

  const forceLogoutDueToBan = async () => {
    console.log('🚫 Auth: User has been banned, forcing logout');
    banMonitorService.stopMonitoring();

    try {
      await apiService.logout();
    } catch (error) {
      console.error('Error during forced logout:', error);
    } finally {
      clearAuth();
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);

      // Redirect to login page after forced logout
      setTimeout(() => {
        if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
          window.location.href = '/login';
        }
      }, 500);
    }
  };

  const login = async (credentials) => {
    try {
      setIsLoading(true);
      const response = await apiService.login(credentials);
      
      if (response.success && response.token && response.user) {
        // Include account_type in stored user data
        const userDataToStore = {
          ...response.user,
          account_type: response.account_type
        };
        
        const storage = credentials.remember_me ? localStorage : sessionStorage;
        storage.setItem('token', response.token);
        storage.setItem('user', JSON.stringify(userDataToStore));
        
        setToken(response.token);
        setUser(userDataToStore);
        setIsAuthenticated(true);

        // Start ban monitoring for newly authenticated user
        banMonitorService.startMonitoring(forceLogoutDueToBan, userDataToStore);

        return { success: true, user: userDataToStore, account_type: response.account_type };
      } else {
        return { success: false, message: response.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setIsLoading(true);
      const response = await apiService.register(userData);
      
      if (response.token && response.user) {
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));
        
        setToken(response.token);
        setUser(response.user);
        setIsAuthenticated(true);
        
        return { success: true, user: response.user };
      } else {
        return { success: false, message: response.message || 'Registration failed' };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Stop ban monitoring before logout
      banMonitorService.stopMonitoring();

      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearAuth();
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await apiService.updateUserProfile(profileData);
      if (response.user) {
        const storage = localStorage.getItem('token') ? localStorage : sessionStorage;
        storage.setItem('user', JSON.stringify(response.user));
        setUser(response.user);
        return { success: true, user: response.user };
      }
      return { success: false, message: response.message || 'Update failed' };
    } catch (error) {
      console.error('Profile update error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const changePassword = async (passwordData) => {
    try {
      const response = await apiService.changePassword(passwordData);
      return { success: true, message: response.message };
    } catch (error) {
      console.error('Password change error:', error);
      return { success: false, message: error.message || 'Password change failed' };
    }
  };

  const triggerBanCheck = () => {
    if (isAuthenticated && user) {
      banMonitorService.triggerImmediateCheck();
    }
  };

  const value = {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    triggerBanCheck,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;