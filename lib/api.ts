import axios from 'axios';

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const adminApi = axios.create({
  baseURL: `${API_URL}/platform`,
  withCredentials: true,
  timeout: 30000,
});

let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;

export const setAdminAccessToken = (token: string | null) => {
  accessToken = token;
};

adminApi.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

adminApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/login') &&
      !original.url?.includes('/refresh')
    ) {
      original._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(`${API_URL}/platform/admin/refresh`, {}, { withCredentials: true })
            .then((refreshResponse) => {
              const newToken = refreshResponse.data?.data?.accessToken;
              if (!newToken) {
                throw new Error('Refresh response did not contain an access token');
              }
              setAdminAccessToken(newToken);
              return newToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newToken = await refreshPromise;
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return adminApi(original);
      } catch (refreshError) {
        setAdminAccessToken(null);
        if (
          typeof window !== 'undefined' &&
          window.location.pathname !== '/login'
        ) {
          window.location.replace('/login');
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default adminApi;
