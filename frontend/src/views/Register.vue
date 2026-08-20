<template>
  <div class="min-h-screen py-12 px-4">
    <div class="max-w-md mx-auto">
      <div class="bg-white rounded-2xl shadow-2xl p-8">
        <h2 class="text-3xl font-bold text-center text-gray-800 mb-8">
          {{ t('auth.register') }}
        </h2>

        <form @submit.prevent="handleRegister" class="space-y-6">
          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('auth.username') }}
            </label>
            <input
              v-model="username"
              type="text"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('auth.email') }}
            </label>
            <input
              v-model="email"
              type="email"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label class="block text-gray-700 font-medium mb-2">
              {{ t('auth.password') }}
            </label>
            <input
              v-model="password"
              type="password"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 disabled:opacity-50"
          >
            {{ t('auth.registerButton') }}
          </button>
        </form>

        <p class="text-center text-gray-600 mt-6">
          {{ t('auth.hasAccount') }}
          <router-link to="/login" class="text-primary-600 hover:underline">
            {{ t('auth.login') }}
          </router-link>
        </p>

        <div v-if="error" class="mt-4 bg-red-50 border border-red-500 rounded-lg p-4 text-red-700">
          {{ error }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const username = ref('');
const email = ref('');
const password = ref('');

const loading = computed(() => authStore.loading);
const error = computed(() => authStore.error);

const handleRegister = async () => {
  try {
    await authStore.register(username.value, email.value, password.value);
    router.push('/');
  } catch (err) {
    console.error('注册失败:', err);
  }
};
</script>
