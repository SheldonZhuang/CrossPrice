<template>
  <div class="min-h-screen py-12 px-4">
    <div class="max-w-4xl mx-auto">
      <div class="bg-white rounded-2xl shadow-2xl p-8">
        <h2 class="text-3xl font-bold text-gray-800 mb-8">
          {{ t('history.title') }}
        </h2>

        <div v-if="history.length === 0" class="text-center text-gray-500 py-12">
          {{ t('history.empty') }}
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="item in history"
            :key="item._id"
            class="border border-gray-200 rounded-xl p-6 hover:shadow-lg transition"
          >
            <div class="flex justify-between items-start mb-4">
              <div>
                <h3 class="text-xl font-bold text-gray-800">{{ item.query }}</h3>
                <p class="text-gray-600 text-sm">
                  {{ t('search.destination') }}: {{ item.destination }}
                </p>
                <p class="text-gray-500 text-sm">
                  {{ new Date(item.searchedAt).toLocaleString('zh-CN') }}
                </p>
              </div>
              <button
                @click="handleDelete(item._id)"
                class="text-red-600 hover:text-red-700"
              >
                {{ t('history.delete') }}
              </button>
            </div>

            <div v-if="item.bestDeal" class="bg-green-50 rounded-lg p-4">
              <p class="text-green-700 font-semibold">
                🏆 {{ t('results.bestDeal') }}: {{ item.bestDeal.platform }} - ${{ item.bestDeal.total.toFixed(2) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useCompareStore } from '../stores/compare';

const { t } = useI18n();
const compareStore = useCompareStore();

const history = ref([]);

onMounted(async () => {
  await compareStore.fetchHistory();
  history.value = compareStore.history;
});

const handleDelete = async (id) => {
  if (confirm('确定要删除这条记录吗？')) {
    await compareStore.deleteHistory(id);
    history.value = compareStore.history;
  }
};
</script>
