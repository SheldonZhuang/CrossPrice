<template>
  <div id="app">
    <nav class="bg-white shadow-lg">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
          <div class="flex items-center">
            <router-link to="/" class="text-2xl font-bold text-primary-600">
              🛒 PriceCompare
            </router-link>
          </div>

          <div class="flex items-center space-x-4">
            <button
              @click="toggleLanguage"
              class="text-gray-700 hover:text-primary-600 border border-gray-300 rounded-lg px-3 py-1"
            >
              {{ locale === 'zh' ? 'EN' : '中文' }}
            </button>
          </div>
        </div>
      </div>
    </nav>

    <main>
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n';

const { locale } = useI18n();

const toggleLanguage = () => {
  locale.value = locale.value === 'zh' ? 'en' : 'zh';
  localStorage.setItem('language', locale.value);
};
</script>
