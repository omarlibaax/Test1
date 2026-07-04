import React, { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          const response = await fetch('http://localhost:8080/api/auth/me', {
            headers: {
              'Authorization': `Bearer ${storedToken}`
            }
          });
          if (response.ok) {
            const userData = await response.json();
            setUser({
              id: userData.id,
              fullName: userData.fullName,
              username: userData.username,
              email: userData.email,
              role: userData.role,
              phone: userData.phone,
              photo: userData.photo
            });
            setToken(storedToken);
          } else {
            logout();
          }
        } catch (e) {
          console.error("Auth init error", e);
          logout();
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = (userData) => {
    setUser({
      id: userData.id,
      fullName: userData.fullName,
      username: userData.username,
      email: userData.email,
      role: userData.role,
      phone: userData.phone,
      photo: userData.photo
    });
    setToken(userData.token);
    localStorage.setItem('token', userData.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
  };

  const updateUserProfile = (updatedProfile) => {
    setUser((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        fullName: updatedProfile.fullName,
        email: updatedProfile.email,
        phone: updatedProfile.phone,
        photo: updatedProfile.photo
      };
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, loading, login, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
