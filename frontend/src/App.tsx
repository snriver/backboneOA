import { useEffect } from 'react';
import { useAuthStore } from '@/stores/auth';
import { authService } from '@/services/auth.service';
import AppRouter from '@/router';

const App = () => {
  const { accessToken, refreshToken, isInitialized, setUser, setTokens, logout, setInitialized } =
    useAuthStore();

  useEffect(() => {
    const initSession = async () => {
      if (!accessToken) {
        // No stored token — show login
        setInitialized();
        return;
      }

      try {
        // Validate token by fetching current profile
        const profile = await authService.getProfile();
        setUser(profile);
        setInitialized();
      } catch {
        // Access token expired — try refresh
        if (refreshToken) {
          try {
            const res = await authService.refresh(refreshToken);
            setTokens(res.accessToken, res.refreshToken);
            setUser(res.user);
          } catch {
            logout();
          }
        } else {
          logout();
        }
        setInitialized();
      }
    };

    if (!isInitialized) {
      initSession();
    }
  }, []);

  if (!isInitialized) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          background: '#f5f5f5',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 48,
              height: 48,
              border: '4px solid #1677ff',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
              margin: '0 auto 16px',
            }}
          />
          <div style={{ color: '#8c8c8c', fontSize: 14 }}>Loading SmartHub OAHR...</div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  return <AppRouter />;
};

export default App;
