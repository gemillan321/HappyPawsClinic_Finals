<template>
  <div>
    <div class="header-row">
      <h2>My Pets</h2>
      <button @click="openCreate">Add Pet</button>
    </div>
    <table v-if="pets.length" class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Breed</th>
          <th>Species</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="pet in pets" :key="pet.Pet_ID">
          <td>{{ pet.Pet_Name }}</td>
          <td>{{ pet.Breed_Name }}</td>
          <td>{{ pet.Species }}</td>
          <td class="actions">
            <button @click="editPet(pet)">Edit</button>
            <button class="danger" @click="deletePet(pet.Pet_ID)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>No pets yet. Add your first pet.</p>

    <div v-if="showForm" class="modal-backdrop">
      <div class="modal">
        <h3>{{ editingPet ? 'Edit Pet' : 'Add Pet' }}</h3>
        <form @submit.prevent="savePet">
          <label>
            Name
            <input v-model="form.petName" required />
          </label>
          <label>
            Breed
            <select v-model.number="form.breedId" required>
              <option value="" disabled>Select a breed</option>
              <option v-for="breed in breeds" :key="breed.Breed_ID" :value="breed.Breed_ID">
                {{ breed.Breed_Name }} ({{ breed.Species }})
              </option>
            </select>
          </label>
          <div class="modal-actions">
            <button type="button" @click="closeForm">Cancel</button>
            <button type="submit">{{ editingPet ? 'Save' : 'Create' }}</button>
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

const pets = ref([]);
const breeds = ref([]);
const showForm = ref(false);
const editingPet = ref(null);
const error = ref('');

const form = ref({
  petName: '',
  breedId: null,
});

const loadPets = async () => {
  const { data } = await api.get('/pets');
  pets.value = data;
};

const loadBreeds = async () => {
  const { data } = await api.get('/breeds');
  breeds.value = data;
};

onMounted(async () => {
  await Promise.all([loadPets(), loadBreeds()]);
});

const openCreate = () => {
  editingPet.value = null;
  form.value = { petName: '', breedId: null };
  error.value = '';
  showForm.value = true;
};

const editPet = (pet) => {
  editingPet.value = pet;
  form.value = { petName: pet.Pet_Name, breedId: pet.Breed_ID };
  error.value = '';
  showForm.value = true;
};

const closeForm = () => {
  showForm.value = false;
};

const savePet = async () => {
  try {
    if (editingPet.value) {
      await api.put(`/pets/${editingPet.value.Pet_ID}`, {
        petName: form.value.petName,
        breedId: form.value.breedId,
      });
    } else {
      await api.post('/pets', {
        petName: form.value.petName,
        breedId: form.value.breedId,
      });
    }
    await loadPets();
    showForm.value = false;
  } catch (e) {
    error.value = e.response?.data?.message || 'Failed to save pet.';
  }
};

const deletePet = async (id) => {
  if (!confirm('Delete this pet?')) return;
  await api.delete(`/pets/${id}`);
  await loadPets();
};
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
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
.actions {
  display: flex;
  gap: 0.5rem;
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
button.danger {
  background: #dc2626;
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
  max-width: 420px;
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

