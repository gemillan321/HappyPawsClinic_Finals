<template>
  <div>
    <div class="header-row">
      <h2>My Appointments</h2>
      <button @click="openBook">Book Appointment</button>
    </div>

    <table v-if="appointments.length" class="table">
      <thead>
        <tr>
          <th>Pet</th>
          <th>Service</th>
          <th>Vet</th>
          <th>Start</th>
          <th>End</th>
          <th>Status</th>
          <th v-if="hasOngoing">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="app in appointments" :key="app.App_ID">
          <td>{{ app.Pet_Name }}</td>
          <td>{{ app.Service_Name }}</td>
          <td>{{ app.Vet_FName }} {{ app.Vet_LName }}</td>
          <td>{{ formatDate(app.Start_Time) }}</td>
          <td>{{ formatDate(app.End_Time) }}</td>
          <td><span :class="['status-badge', 'status-' + (app.Status || '').toLowerCase()]">{{ app.Status || '—' }}</span></td>
          <td v-if="hasOngoing">
            <template v-if="app.Status === 'Ongoing'">
              <button type="button" class="btn-edit" @click="openEdit(app)">Edit</button>
              <button type="button" class="btn-cancel" @click="confirmCancel(app)">Cancel</button>
            </template>
            <span v-else>—</span>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>No appointments yet.</p>

    <!-- Edit appointment modal -->
    <div v-if="showEditModal" class="modal-backdrop">
      <div class="modal">
        <h3>Edit Appointment</h3>
        <form @submit.prevent="saveEdit">
          <label>
            Pet
            <select v-model.number="editForm.petId" required>
              <option value="" disabled>Select pet</option>
              <option v-for="pet in pets" :key="pet.Pet_ID" :value="pet.Pet_ID">
                {{ pet.Pet_Name }}
              </option>
            </select>
          </label>
          <label>
            Service
            <select v-model.number="editForm.serviceId" @change="onEditServiceChange" required>
              <option value="" disabled>Select service</option>
              <option v-for="s in services" :key="s.Service_ID" :value="s.Service_ID">
                {{ s.Service_Name }} (₱{{ s.Fee }})
              </option>
            </select>
          </label>
          <label>
            Vet
            <select v-model.number="editForm.vetId" @change="checkEditAvailability" required>
              <option value="" disabled>Select vet</option>
              <option v-for="v in editFilteredVets" :key="v.Vet_ID" :value="v.Vet_ID">
                Dr. {{ v.Vet_FName }} {{ v.Vet_LName }} - {{ v.Vet_Spec }}
              </option>
            </select>
          </label>
          <label>
            Date
            <input v-model="editForm.date" type="date" :min="minDate" @change="checkEditAvailability" required />
          </label>
          <label>
            Time (30-minute intervals)
            <select v-model="editForm.time" @change="checkEditAvailability" required>
              <option value="" disabled>Select time</option>
              <option v-for="time in timeSlots" :key="time" :value="time">
                {{ time }}
              </option>
            </select>
          </label>
          <p v-if="editAvailabilityMessage" :class="editAvailabilityMessage.includes('already booked') ? 'error' : 'hint'">
            {{ editAvailabilityMessage }}
          </p>
          <div class="modal-actions">
            <button type="button" @click="closeEditModal">Cancel</button>
            <button type="submit">Save changes</button>
          </div>
          <p v-if="editError" class="error">{{ editError }}</p>
        </form>
      </div>
    </div>

    <div v-if="showForm" class="modal-backdrop">
      <div class="modal">
        <h3>Book Appointment</h3>
        <form @submit.prevent="book">
          <label>
            Pet
            <select v-model.number="form.petId" required>
              <option value="" disabled>Select pet</option>
              <option v-for="pet in pets" :key="pet.Pet_ID" :value="pet.Pet_ID">
                {{ pet.Pet_Name }}
              </option>
            </select>
          </label>
          <label>
            Service
            <select v-model.number="form.serviceId" @change="onServiceChange" required>
              <option value="" disabled>Select service</option>
              <option v-for="s in services" :key="s.Service_ID" :value="s.Service_ID">
                {{ s.Service_Name }} (₱{{ s.Fee }})
              </option>
            </select>
          </label>
          <label>
            Vet
            <select v-model.number="form.vetId" @change="checkAvailability" required>
              <option value="" disabled>Select vet</option>
              <option v-for="v in filteredVets" :key="v.Vet_ID" :value="v.Vet_ID">
                Dr. {{ v.Vet_FName }} {{ v.Vet_LName }} - {{ v.Vet_Spec }}
              </option>
            </select>
            <p v-if="filteredVets.length === 0 && form.serviceId" class="hint">
              No vets available for this service specialization.
            </p>
          </label>
          <label>
            Date
            <input v-model="form.date" type="date" :min="minDate" @change="checkAvailability" required />
          </label>
          <label>
            Time (30-minute intervals)
            <select v-model="form.time" @change="checkAvailability" required>
              <option value="" disabled>Select time</option>
              <option v-for="time in timeSlots" :key="time" :value="time">
                {{ time }}
              </option>
            </select>
          </label>
          <p v-if="availabilityMessage" :class="availabilityMessage.includes('already booked') ? 'error' : 'hint'">
            {{ availabilityMessage }}
          </p>
          <div class="modal-actions">
            <button type="button" @click="closeForm">Cancel</button>
            <button type="submit">Book</button>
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

const appointments = ref([]);
const pets = ref([]);
const services = ref([]);
const vets = ref([]);
const filteredVets = ref([]);
const showForm = ref(false);
const error = ref('');
const availabilityMessage = ref('');

const hasOngoing = computed(() => appointments.value.some((a) => a.Status === 'Ongoing'));

const showEditModal = ref(false);
const editingAppId = ref(null);
const editForm = ref({
  petId: null,
  vetId: null,
  serviceId: null,
  date: '',
  time: '',
});
const editFilteredVets = ref([]);
const editAvailabilityMessage = ref('');
const editError = ref('');

// Service to Specialization mapping
const serviceToSpecialization = {
  'Checkup': 'Checkup',
  'Grooming': 'Grooming',
  'Vaccine': 'Vaccine',
  'Surgery': 'Surgery',
};

// Generate time slots in 30-minute intervals (00:00, 00:30, 01:00, etc.)
const timeSlots = ref([]);
for (let hour = 0; hour < 24; hour++) {
  for (let minute = 0; minute < 60; minute += 30) {
    const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    timeSlots.value.push(timeStr);
  }
}

// Minimum date is today
const minDate = ref(new Date().toISOString().split('T')[0]);

const form = ref({
  petId: null,
  vetId: null,
  serviceId: null,
  date: '',
  time: '',
});

const loadAppointments = async () => {
  const { data } = await api.get('/appointments/my');
  appointments.value = data;
};

const loadLookups = async () => {
  const [petsRes, servicesRes, vetsRes] = await Promise.all([
    api.get('/pets'),
    api.get('/services'),
    api.get('/admin/vets'),
  ]);
  pets.value = petsRes.data;
  services.value = servicesRes.data;
  vets.value = vetsRes.data;
  filteredVets.value = [];
};

onMounted(async () => {
  await Promise.all([loadAppointments(), loadLookups()]);
});

const onServiceChange = () => {
  form.value.vetId = null;
  availabilityMessage.value = '';
  
  if (!form.value.serviceId) {
    filteredVets.value = [];
    return;
  }

  const selectedService = services.value.find(s => s.Service_ID === form.value.serviceId);
  if (!selectedService) return;

  const requiredSpec = serviceToSpecialization[selectedService.Service_Name];
  if (!requiredSpec) {
    filteredVets.value = [];
    return;
  }

  filteredVets.value = vets.value.filter(v => v.Vet_Spec === requiredSpec);
  
  if (filteredVets.value.length > 0) {
    form.value.vetId = filteredVets.value[0].Vet_ID;
  }
};

const checkAvailability = async () => {
  availabilityMessage.value = '';
  
  if (!form.value.vetId || !form.value.date || !form.value.time) {
    return;
  }

  try {
    const datetimeStr = `${form.value.date}T${form.value.time}:00`;
    const { data } = await api.get(`/appointments/check-availability`, {
      params: {
        vetId: form.value.vetId,
        startTime: datetimeStr,
      },
    });
    
    if (!data.available) {
      availabilityMessage.value = 'Vet is already booked for this time, choose another time';
    }
  } catch (e) {
    // Silently fail - availability check is optional
    console.error('Availability check failed:', e);
  }
};

const openBook = () => {
  error.value = '';
  availabilityMessage.value = '';
  form.value = {
    petId: pets.value[0]?.Pet_ID || null,
    vetId: null,
    serviceId: services.value[0]?.Service_ID || null,
    date: new Date().toISOString().split('T')[0], // Today's date
    time: '',
  };
  filteredVets.value = [];
  if (form.value.serviceId) {
    onServiceChange();
  }
  showForm.value = true;
};

const closeForm = () => {
  showForm.value = false;
};

const book = async () => {
  try {
    error.value = '';
    availabilityMessage.value = '';
    
    // Combine date and time into datetime string (YYYY-MM-DDTHH:mm format)
    // Use local time, not UTC
    const [year, month, day] = form.value.date.split('-');
    const [hour, minute] = form.value.time.split(':');
    const localDateTime = `${year}-${month}-${day} ${hour}:${minute}:00`;
    
    await api.post('/appointments', {
      petId: form.value.petId,
      vetId: form.value.vetId,
      serviceId: form.value.serviceId,
      startTime: localDateTime,
    });
    await loadAppointments();
    showForm.value = false;
  } catch (e) {
    const errorMsg = e.response?.data?.message || 'Failed to book appointment.';
    error.value = errorMsg;
    if (errorMsg.includes('already booked') || errorMsg.includes('booked')) {
      availabilityMessage.value = 'Vet is already booked for this time, choose another time';
    }
  }
};

const formatDate = (d) => {
  return new Date(d).toLocaleString();
};

function toDateOnly(d) {
  if (!d) return '';
  const date = new Date(d);
  return date.toISOString().slice(0, 10);
}
function toTimeOnly(d) {
  if (!d) return '';
  const date = new Date(d);
  const h = date.getHours();
  const m = date.getMinutes();
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

const openEdit = (app) => {
  editingAppId.value = app.App_ID;
  editError.value = '';
  editAvailabilityMessage.value = '';
  editForm.value = {
    petId: app.Pet_ID,
    vetId: app.Vet_ID,
    serviceId: app.Service_ID,
    date: toDateOnly(app.Start_Time),
    time: toTimeOnly(app.Start_Time),
  };
  const selectedService = services.value.find((s) => s.Service_ID === app.Service_ID);
  const requiredSpec = selectedService ? serviceToSpecialization[selectedService.Service_Name] : null;
  editFilteredVets.value = requiredSpec ? vets.value.filter((v) => v.Vet_Spec === requiredSpec) : vets.value.filter((v) => v.Vet_ID === app.Vet_ID);
  showEditModal.value = true;
};

const closeEditModal = () => {
  showEditModal.value = false;
  editingAppId.value = null;
};

const onEditServiceChange = () => {
  editForm.value.vetId = null;
  editAvailabilityMessage.value = '';
  if (!editForm.value.serviceId) {
    editFilteredVets.value = [];
    return;
  }
  const selectedService = services.value.find((s) => s.Service_ID === editForm.value.serviceId);
  const requiredSpec = selectedService ? serviceToSpecialization[selectedService.Service_Name] : null;
  editFilteredVets.value = requiredSpec ? vets.value.filter((v) => v.Vet_Spec === requiredSpec) : [];
  if (editFilteredVets.value.length > 0) editForm.value.vetId = editFilteredVets.value[0].Vet_ID;
};

const checkEditAvailability = async () => {
  editAvailabilityMessage.value = '';
  if (!editForm.value.vetId || !editForm.value.date || !editForm.value.time) return;
  const datetimeStr = `${editForm.value.date}T${editForm.value.time}:00`;
  try {
    const { data } = await api.get('/appointments/check-availability', {
      params: { vetId: editForm.value.vetId, startTime: datetimeStr },
    });
    if (!data.available) editAvailabilityMessage.value = 'Vet is already booked for this time, choose another time';
  } catch (e) {
    console.error('Availability check failed:', e);
  }
};

const saveEdit = async () => {
  try {
    editError.value = '';
    editAvailabilityMessage.value = '';
    const [year, month, day] = editForm.value.date.split('-');
    const [hour, minute] = editForm.value.time.split(':');
    const startTime = `${year}-${month}-${day} ${hour}:${minute}:00`;
    await api.patch(`/appointments/my/${editingAppId.value}`, {
      petId: editForm.value.petId,
      vetId: editForm.value.vetId,
      serviceId: editForm.value.serviceId,
      startTime,
    });
    await loadAppointments();
    closeEditModal();
  } catch (e) {
    editError.value = e.response?.data?.message || 'Failed to update appointment.';
    if (editError.value.includes('already booked')) editAvailabilityMessage.value = editError.value;
  }
};

const confirmCancel = (app) => {
  const message = 'Are you sure you want to cancel this appointment? This cannot be undone.';
  if (!window.confirm(message)) return;
  cancelAppointment(app.App_ID);
};

const cancelAppointment = async (appId) => {
  try {
    await api.patch(`/appointments/my/${appId}`, { cancel: true });
    await loadAppointments();
  } catch (e) {
    const msg = e.response?.data?.message || 'Failed to cancel appointment.';
    alert(msg);
  }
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
  max-width: 480px;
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
.hint {
  color: #6b7280;
  font-size: 0.85rem;
  margin-top: 0.25rem;
}
.status-badge {
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 500;
}
.status-ongoing {
  background: #dbeafe;
  color: #1d4ed8;
}
.status-complete {
  background: #d1fae5;
  color: #047857;
}
.status-cancelled {
  background: #fee2e2;
  color: #b91c1c;
}
.btn-edit {
  margin-right: 0.25rem;
  background: #0ea5e9;
}
.btn-cancel {
  background: #dc2626;
  color: white;
}
</style>

