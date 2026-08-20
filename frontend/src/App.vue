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
            <router-link
              v-if="isAuthenticated"
              to="/history"
              class="text-gray-700 hover:text-primary-600"
            >
              {{ t('nav.history') }}
            </router-link>

            <router-link
              v-if="isAuthenticated"
              to="/settings"
              class="text-gray-700 hover:text-primary-600"
            >
              {{ t('nav.settings') }}
            </router-link>

            <button
              v-if="isAuthenticated"
              @click="handleLogout"
              class="text-gray-700 hover:text-primary-600"
            >
              {{ t('auth.logout') }}
            </button>

            <router-link
              v-else
              to="/login"
              class="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700"
            >
              {{ t('auth.login') }}
            </router-link>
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
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from './stores/auth';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isAuthenticated = computed(() => authStore.isAuthenticated);

const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};
</script>
