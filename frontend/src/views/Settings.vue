<template>
  <div class="min-h-screen py-12 px-4">
    <div class="max-w-2xl mx-auto">
      <div class="bg-white rounded-2xl shadow-2xl p-8">
        <h2 class="text-3xl font-bold text-gray-800 mb-8">
          {{ t('settings.title') }}
        </h2>

        <form @submit.prevent="handleSave" class="space-y-6">
          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('settings.language') }}
            </label>
            <select
              v-model="language"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="zh">中文</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('settings.currency') }}
            </label>
            <select
              v-model="currency"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="USD">USD ($)</option>
              <option value="HKD">HKD (HK$)</option>
              <option value="CNY">CNY (¥)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>

          <button
            type="submit"
            class="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700"
          >
            {{ t('settings.save') }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const { t, locale } = useI18n();
const authStore = useAuthStore();

const language = ref(locale.value);
const currency = ref(authStore.user?.preferredCurrency || 'USD');

const handleSave = () => {
  locale.value = language.value;
  localStorage.setItem('language', language.value);
  alert('设置已保存');
};
</script>
