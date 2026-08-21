import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 60000, // 60秒超时（爬虫需要时间）
  headers: {
    'Content-Type': 'application/json'
  }
});

// 响应拦截器：解包数据、处理错误
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    return Promise.reject(error.response?.data || error.message);
  }
);

export default api;
