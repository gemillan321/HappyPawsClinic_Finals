<template>
  <div>
    <div class="header-row">
      <h2>Admins &amp; Vets</h2>
      <button @click="openCreateAdmin">Add Admin</button>
      <button @click="openCreateVet">Add Vet</button>
    </div>

    <h3>Vets</h3>
    <table v-if="vets.length" class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Specialization</th>
          <th>Email</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="v in vets" :key="v.Vet_ID">
          <td>{{ v.Vet_FName }} {{ v.Vet_LName }}</td>
          <td>{{ v.Vet_Spec }}</td>
          <td>{{ v.Email }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else>No vets yet.</p>

    <div v-if="mode === 'admin' || mode === 'vet'" class="modal-backdrop">
      <div class="modal">
        <h3 v-if="mode === 'admin'">Create Admin</h3>
        <h3 v-else>Create Vet</h3>
        <form @submit.prevent="save">
          <label>
            First name
            <input v-model="form.firstName" required />
          </label>
          <label>
            Last name
            <input v-model="form.lastName" required />
          </label>
          <label>
            Email
            <input v-model="form.email" type="email" required />
          </label>
          <label>
            Password
            <input v-model="form.password" type="password" required minlength="6" />
          </label>
          <label v-if="mode === 'vet'">
            Specialization
            <select v-model="form.specialization" required>
              <option value="" disabled>Select specialization</option>
              <option value="Surgery">Surgery</option>
              <option value="Checkup">Checkup</option>
              <option value="Grooming">Grooming</option>
              <option value="Vaccine">Vaccine</option>
            </select>
          </label>
          <div class="modal-actions">
            <button type="button" @click="close">Cancel</button>
            <button type="submit">Save</button>
          </div>
          <p v-if="error" class="error">{{ error }}</p>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import api from '../../utils/api';

const vets = ref([]);
const mode = ref(null);
const error = ref('');

const form = ref({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  specialization: '',
});

const loadVets = async () => {
  const { data } = await api.get('/admin/vets');
  vets.value = data;
};

onMounted(loadVets);

const openCreateAdmin = () => {
  mode.value = 'admin';
  error.value = '';
  form.value = {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    specialization: '',
  };
};

const openCreateVet = () => {
  mode.value = 'vet';
  error.value = '';
  form.value = {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    specialization: '',
  };
};

const close = () => {
  mode.value = null;
};

const save = async () => {
  try {
    if (mode.value === 'admin') {
      await api.post('/admin/admins', {
        firstName: form.value.firstName,
        lastName: form.value.lastName,
        email: form.value.email,
        password: form.value.password,
      });
    } else if (mode.value === 'vet') {
      await api.post('/admin/vets', {
        firstName: form.value.firstName,
        lastName: form.value.lastName,
        email: form.value.email,
        password: form.value.password,
        specialization: form.value.specialization,
      });
      await loadVets();
    }
    mode.value = null;
  } catch (e) {
    error.value = e.response?.data?.message || 'Failed to save.';
  }
};
</script>

<style scoped>
.header-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  margin-bottom: 1rem;
}
.table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  border-radius: 0.75rem;
  overflow: hidden;
}
th,
td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e5e7eb;
}
th {
  background: #f9fafb;
  text-align: left;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #6b7280;
}
button {
  padding: 0.4rem 0.8rem;
  border-radius: 999px;
  border: none;
  background: #0ea5e9;
  color: white;
  font-size: 0.85rem;
  cursor: pointer;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
}
.modal {
  background: white;
  padding: 1.5rem;
  border-radius: 0.75rem;
  width: 100%;
  max-width: 520px;
}
form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
label {
  display: flex;
  flex-direction: column;
  font-size: 0.9rem;
}
input,
select {
  margin-top: 0.25rem;
  padding: 0.5rem 0.6rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
  font-size: 0.95rem;
  background: white;
}
select {
  cursor: pointer;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
.error {
  color: #b91c1c;
  font-size: 0.85rem;
}
</style>

