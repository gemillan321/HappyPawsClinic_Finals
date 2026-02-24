<template>
  <div>
    <div class="header-row">
      <h2>Medical Records</h2>
      <button @click="openCreate">Add Record</button>
    </div>
    <label class="filter">
      Filter by Pet
      <select v-model.number="selectedPetId" @change="filterRecords">
        <option :value="null">All Pets</option>
        <option v-for="pet in allPets" :key="pet.Pet_ID" :value="pet.Pet_ID">
          {{ pet.Pet_Name }}
        </option>
      </select>
    </label>
    <table v-if="filteredRecords.length" class="table">
      <thead>
        <tr>
          <th>Pet</th>
          <th>Owner</th>
          <th>Date</th>
          <th>Vet</th>
          <th>Diagnosis</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="rec in filteredRecords" :key="rec._id || rec.Record_ID">
          <td>{{ rec.Pet_Name || 'Unknown' }}</td>
          <td>{{ rec.Owner_FName }} {{ rec.Owner_LName }}</td>
          <td>{{ formatDate(rec.visitDate) }}</td>
          <td>Dr. {{ rec.Vet_FName }} {{ rec.Vet_LName }}</td>
          <td>{{ rec.diagnosis || '-' }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else>No records found.</p>

    <div v-if="showForm" class="modal-backdrop">
      <div class="modal">
        <h3>Add Medical Record</h3>
        <form @submit.prevent="createRecord">
          <label>
            Pet
            <select v-model.number="form.petId" required>
              <option v-for="pet in pets" :key="pet.Pet_ID" :value="pet.Pet_ID">
                {{ pet.Pet_Name }}
              </option>
            </select>
          </label>
          <label>
            Vet
            <select v-model.number="form.vetId" required>
              <option v-for="v in vets" :key="v.Vet_ID" :value="v.Vet_ID">
                Dr. {{ v.Vet_FName }} {{ v.Vet_LName }}
              </option>
            </select>
          </label>
          <label>
            Visit date
            <input v-model="form.visitDate" type="date" />
          </label>
          <label>
            Symptoms
            <textarea v-model="form.symptoms" rows="2" />
          </label>
          <label>
            Diagnosis
            <textarea v-model="form.diagnosis" rows="2" />
          </label>
          <label>
            Treatment
            <textarea v-model="form.treatment" rows="2" />
          </label>
          <label>
            Notes
            <textarea v-model="form.notes" rows="2" />
          </label>
          <div class="modal-actions">
            <button type="button" @click="closeForm">Cancel</button>
            <button type="submit">Save</button>
          </div>
          <p v-if="error" class="error">{{ error }}</p>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, computed } from 'vue';
import api from '../../utils/api';

const records = ref([]);
const allPets = ref([]);
const pets = ref([]);
const vets = ref([]);
const selectedPetId = ref(null);
const showForm = ref(false);
const error = ref('');

const form = ref({
  petId: null,
  vetId: null,
  visitDate: '',
  symptoms: '',
  diagnosis: '',
  treatment: '',
  notes: '',
});

const loadData = async () => {
  try {
    const [recordsRes, petsRes, vetsRes] = await Promise.all([
      api.get('/medical-records'),
      api.get('/pets'),
      api.get('/admin/vets'),
    ]);
    records.value = recordsRes.data;
    allPets.value = petsRes.data;
    pets.value = petsRes.data;
    vets.value = vetsRes.data;
  } catch (e) {
    console.error('Failed to load data', e);
    error.value = 'Failed to load data. Please refresh the page.';
  }
};

const filterRecords = () => {
  // Filtering is handled by computed property
};

const filteredRecords = computed(() => {
  if (!selectedPetId.value) {
    return records.value;
  }
  return records.value.filter(rec => rec.petId === selectedPetId.value);
});

onMounted(loadData);

const openCreate = () => {
  error.value = '';
  form.value = {
    petId: pets.value[0]?.Pet_ID || null,
    vetId: vets.value[0]?.Vet_ID || null,
    visitDate: new Date().toISOString().split('T')[0], // Today's date as default
    symptoms: '',
    diagnosis: '',
    treatment: '',
    notes: '',
  };
  showForm.value = true;
};

const closeForm = () => {
  showForm.value = false;
};

const createRecord = async () => {
  try {
    await api.post('/medical-records', {
      petId: form.value.petId,
      vetId: form.value.vetId,
      visitDate: form.value.visitDate || null,
      symptoms: form.value.symptoms || null,
      diagnosis: form.value.diagnosis || null,
      treatment: form.value.treatment || null,
      notes: form.value.notes || null,
    });
    await loadData();
    showForm.value = false;
    error.value = '';
  } catch (e) {
    error.value = e.response?.data?.message || 'Failed to create record.';
    console.error('Error creating record:', e);
  }
};

const formatDate = (d) => {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return 'Invalid Date';
  return date.toLocaleDateString();
};
</script>

<style scoped>
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.filter {
  display: inline-flex;
  flex-direction: column;
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
}
.filter select {
  margin-top: 0.25rem;
  padding: 0.4rem 0.6rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
  font-size: 0.95rem;
  background: white;
  cursor: pointer;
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
select,
textarea {
  margin-top: 0.25rem;
  padding: 0.5rem 0.6rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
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

