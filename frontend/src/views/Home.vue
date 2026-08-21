<template>
  <div class="min-h-screen py-12 px-4">
    <div class="max-w-4xl mx-auto">
      <!-- 标题 -->
      <div class="text-center mb-12">
        <h1 class="text-5xl font-bold text-white mb-4">
          {{ t('search.title') }}
        </h1>
        <p class="text-xl text-white opacity-90">
          {{ t('search.subtitle') }}
        </p>
      </div>

      <!-- 搜索表单 -->
      <div class="bg-white rounded-2xl shadow-2xl p-8 mb-8">
        <form @submit.prevent="handleSearch" class="space-y-6">
          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('search.placeholder') }}
            </label>
            <input
              v-model="query"
              type="text"
              :placeholder="t('search.placeholder')"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('search.destination') }}
            </label>
            <input
              v-model="destination"
              type="text"
              :placeholder="t('search.destinationPlaceholder')"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full bg-primary-600 text-white py-4 rounded-lg font-semibold text-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center"
          >
            <svg v-if="loading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            {{ loading ? t('search.searching') : t('search.button') }}
          </button>
        </form>
      </div>

      <!-- 比价结果 -->
      <div v-if="results.length > 0" class="bg-white rounded-2xl shadow-2xl p-8">
        <h2 class="text-3xl font-bold text-gray-800 mb-6">
          {{ t('results.title') }}
        </h2>

        <!-- 最优选择 -->
        <div v-if="bestDeal" class="bg-green-50 border-2 border-green-500 rounded-xl p-6 mb-6">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-green-700 font-semibold text-lg mb-2">
                🏆 {{ t('results.bestDeal') }}
              </p>
              <p class="text-2xl font-bold text-gray-800">
                {{ bestDeal.platform }} - {{ fmt(bestDeal.totalUSD) }} USD
              </p>
            </div>
            <a
              :href="bestDeal.link"
              target="_blank"
              class="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition"
            >
              {{ t('results.viewProduct') }}
            </a>
          </div>
        </div>

        <!-- 所有结果 -->
        <div class="space-y-4">
          <div
            v-for="result in results"
            :key="result.platform"
            class="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition"
          >
            <div class="flex justify-between items-start">
              <div class="flex-1">
                <h3 class="text-xl font-bold text-gray-800 mb-2">
                  {{ result.platform }}
                </h3>
                <p class="text-gray-600 mb-3 line-clamp-2">
                  {{ result.productTitle }}
                </p>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
                  <span>{{ t('results.price') }}: {{ fmt(result.price) }} {{ result.currency }}</span>
                  <span>{{ t('results.shipping') }}: {{ fmt(result.shipping) }}</span>
                  <span class="font-semibold text-primary-600">
                    {{ t('results.total') }}: {{ fmt(result.totalUSD) }} USD
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-2 text-gray-500">
                  <span>{{ t('results.allFees') }}: {{ result.allFeesIncluded ? '✓' : '✗' }}</span>
                  <span>{{ t('results.directShip') }}: {{ badge(result.shipsToDest) }}</span>
                  <span>{{ t('results.toDoor') }}: {{ badge(result.deliveryToDoor) }}</span>
                  <span>{{ t('results.confidence') }}: {{ confLabel(result.confidence) }}</span>
                  <span v-if="result.manual" class="text-amber-600">{{ t('results.manualCheck') }}</span>
                </div>
              </div>
              <a
                :href="result.link"
                target="_blank"
                class="ml-4 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition"
              >
                {{ t('results.viewProduct') }}
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- 无结果提示 -->
      <div v-else-if="!loading && searched && !error" class="bg-yellow-50 border border-yellow-500 rounded-xl p-6">
        <div class="flex items-start">
          <div class="flex-shrink-0">
            <svg class="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div class="ml-3">
            <h3 class="text-lg font-medium text-yellow-800">
              {{ t('results.noResults') }}
            </h3>
          </div>
        </div>
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="bg-red-50 border border-red-500 rounded-xl p-6 text-red-700">
        {{ error }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCompareStore } from '../stores/compare';

const { t } = useI18n();
const compareStore = useCompareStore();

const query = ref('');
const destination = ref('Hong Kong');
const searched = ref(false);

const loading = computed(() => compareStore.loading);
const results = computed(() => compareStore.results);
const bestDeal = computed(() => compareStore.bestDeal);
const error = computed(() => compareStore.error);

const fmt = (v) => (v == null ? '—' : Number(v).toFixed(2));
const badge = (v) => (v === true ? '✓' : v === false ? '✗' : '?');
const confLabel = (c) => (c ? t(`results.conf_${c}`) : '');

const handleSearch = async () => {
  try {
    await compareStore.compare(query.value, destination.value);
  } catch (err) {
    console.error('搜索失败:', err);
  } finally {
    searched.value = true;
  }
};
</script>
