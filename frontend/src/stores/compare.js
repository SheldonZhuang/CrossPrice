import { defineStore } from 'pinia';
import api from '../utils/api';

export const useCompareStore = defineStore('compare', {
  state: () => ({
    results: [],
    bestDeal: null,
    loading: false,
    error: null,
    history: []
  }),

  actions: {
    async compare(query, destination) {
      this.loading = true;
      this.error = null;
      this.results = [];
      this.bestDeal = null;

      try {
        const response = await api.post('/compare', {
          query,
          destination
        });

        // 后端返回格式: { success: true, data: { results, bestDeal } }
        if (response.success && response.data) {
          this.results = response.data.results || [];
          this.bestDeal = response.data.bestDeal || null;
        } else {
          throw new Error(response.message || '比价失败');
        }

        return response;
      } catch (error) {
        console.error('比价错误:', error);
        this.error = error.message || error.toString() || '比价失败';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async fetchHistory() {
      try {
        const response = await api.get('/compare/history');

        // 后端返回格式: { success: true, data: [...] }
        if (response.success && response.data) {
          this.history = response.data;
        }
      } catch (error) {
        console.error('获取历史失败:', error);
      }
    },

    async deleteHistory(id) {
      try {
        const response = await api.delete(`/compare/history/${id}`);

        // 删除成功后从列表中移除
        if (response.success) {
          this.history = this.history.filter(item => item._id !== id);
        }
      } catch (error) {
        console.error('删除历史失败:', error);
        throw error;
      }
    }
  }
});
