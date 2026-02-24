<template>
  <div class="auth-page">
    <div class="auth-card">
      <h1>HappyPaws Clinic</h1>
      <h2>Login</h2>
      <form @submit.prevent="onSubmit">
        <label>
          Email
          <input v-model="email" type="email" required />
        </label>
        <label>
          Password
          <input v-model="password" type="password" required />
        </label>
        <button type="submit" :disabled="loading">
          {{ loading ? 'Logging in...' : 'Login' }}
        </button>
        <p v-if="error" class="error">{{ error }}</p>
      </form>
      <p class="muted">
        No account yet?
        <router-link to="/register">Register as client</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const router = useRouter();
const auth = useAuthStore();

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

const onSubmit = async () => {
  loading.value = true;
  error.value = '';
  try {
    await auth.login(email.value, password.value);
    if (auth.user.role === 'ADMIN') {
      router.push({ name: 'admin-clients' });
    } else if (auth.user.role === 'VET') {
      router.push({ name: 'vet-appointments' });
    } else {
      router.push({ name: 'client-pets' });
    }
  } catch (e) {
    error.value = e.response?.data?.message || 'Login failed.';
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f3f4f6, #e0f2fe);
}
.auth-card {
  background: white;
  padding: 2.5rem;
  border-radius: 1rem;
  box-shadow: 0 20px 40px rgba(15, 23, 42, 0.15);
  width: 100%;
  max-width: 420px;
}
h1 {
  margin: 0;
  font-size: 1.6rem;
  font-weight: 700;
  color: #111827;
}
h2 {
  margin-top: 0.25rem;
  margin-bottom: 1.5rem;
  font-size: 1.1rem;
  color: #6b7280;
}
form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
label {
  display: flex;
  flex-direction: column;
  font-size: 0.9rem;
  color: #374151;
}
input {
  margin-top: 0.35rem;
  padding: 0.6rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
  font-size: 0.95rem;
}
button {
  margin-top: 0.5rem;
  padding: 0.7rem 1rem;
  border-radius: 999px;
  border: none;
  background: #0ea5e9;
  color: white;
  font-weight: 600;
  cursor: pointer;
}
button:disabled {
  opacity: 0.7;
  cursor: default;
}
.error {
  margin-top: 0.5rem;
  color: #b91c1c;
  font-size: 0.85rem;
}
.muted {
  margin-top: 1.25rem;
  font-size: 0.85rem;
  color: #6b7280;
  text-align: center;
}
</style>

