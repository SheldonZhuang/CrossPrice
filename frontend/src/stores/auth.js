import { defineStore } from 'pinia';
import api from '../utils/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: localStorage.getItem('token') || null,
    loading: false,
    error: null
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    currentUser: (state) => state.user
  },

  actions: {
    async register(username, email, password) {
      this.loading = true;
      this.error = null;

      try {
        const response = await api.post('/auth/register', {
          username,
          email,
          password
        });

        // 后端返回格式: { success: true, data: { token, user } }
        if (response.success && response.data) {
          this.token = response.data.token;
          this.user = response.data.user;
          localStorage.setItem('token', this.token);
        } else {
          throw new Error(response.message || '注册失败');
        }

        return response;
      } catch (error) {
        console.error('注册错误:', error);
        this.error = error.message || error.toString() || '注册失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async login(email, password) {
      this.loading = true;
      this.error = null;

      try {
        const response = await api.post('/auth/login', {
          email,
          password
        });

        // 后端返回格式: { success: true, data: { token, user } }
        if (response.success && response.data) {
          this.token = response.data.token;
          this.user = response.data.user;
          localStorage.setItem('token', this.token);
        } else {
          throw new Error(response.message || '登录失败');
        }

        return response;
      } catch (error) {
        console.error('登录错误:', error);
        this.error = error.message || error.toString() || '登录失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchUser() {
      if (!this.token) return;

      try {
        const response = await api.get('/auth/me');

        // 后端返回格式: { success: true, data: user }
        if (response.success && response.data) {
          this.user = response.data;
        }
      } catch (error) {
        console.error('获取用户信息失败:', error);
        this.logout();
      }
    },

    logout() {
      this.user = null;
      this.token = null;
      localStorage.removeItem('token');
    }
  }
});
