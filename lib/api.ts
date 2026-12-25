import axios from 'axios';

const DIRECT_API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

// Use first-party Next.js /api rewrite proxy in the browser so httpOnly cookies persist
// across hard refreshes and Safari/Firefox/Chrome third-party cookie restrictions.
const API_URL =
  typeof window !== 'undefined' && process.env.NEXT_PUBLIC_DIRECT_API !== 'true'
    ? '/api'
    : DIRECT_API_URL;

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
