import { defineStore } from 'pinia';
import api from '../utils/api';

export const useCompareStore = defineStore('compare', {
  state: () => ({
    results: [],
    bestDeal: null,
    loading: false,
    error: null
  }),

  actions: {
    async compare(query, destination) {
      this.loading = true;
      this.error = null;
      this.results = [];
      this.bestDeal = null;

      try {
        const response = await api.post('/compare', { query, destination });

        // 后端返回格式: { success: true, data: { results, bestDeal, destination, timestamp } }
        if (response.success && response.data) {
          this.results = response.data.results || [];
          this.bestDeal = response.data.bestDeal || null;
        } else {
          throw new Error(response.message || '比价失败');
        }
      } catch (e) {
        this.error = e.message || String(e);
        throw e;
      } finally {
        this.loading = false;
      }
    }
  }
});
