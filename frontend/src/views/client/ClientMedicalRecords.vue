<template>
  <div>
    <div class="header-row">
      <h2>Medical Records</h2>
    </div>
    <label class="filter">
      Pet
      <select v-model.number="selectedPetId" @change="loadRecords">
        <option v-for="pet in pets" :key="pet.Pet_ID" :value="pet.Pet_ID">
          {{ pet.Pet_Name }}
        </option>
      </select>
    </label>

    <table v-if="records.length" class="table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Vet</th>
          <th>Diagnosis</th>
          <th>Treatment</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="rec in records" :key="rec._id || rec.Record_ID">
          <td>{{ formatDate(rec.visitDate) }}</td>
          <td>Dr. {{ rec.Vet_FName || 'Unknown' }} {{ rec.Vet_LName || '' }}</td>
          <td>{{ rec.diagnosis || '-' }}</td>
          <td>{{ rec.treatment || '-' }}</td>
        </tr>
      </tbody>
    </table>
    <p v-else>No medical records for this pet.</p>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import api from '../../utils/api';

const pets = ref([]);
const selectedPetId = ref(null);
const records = ref([]);

const loadPets = async () => {
  const { data } = await api.get('/pets');
  pets.value = data;
  selectedPetId.value = pets.value[0]?.Pet_ID || null;
};

const loadRecords = async () => {
  if (!selectedPetId.value) return;
  const { data } = await api.get(`/medical-records/pet/${selectedPetId.value}`);
  records.value = data;
};

onMounted(async () => {
  await loadPets();
  await loadRecords();
});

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
select {
  margin-top: 0.25rem;
  padding: 0.4rem 0.6rem;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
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
</style>

