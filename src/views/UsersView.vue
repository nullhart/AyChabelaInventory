<template>
  <v-container class="pa-4" style="max-width:700px;">
    <div class="d-flex align-center ga-2 mb-4">
      <v-btn icon="mdi-arrow-left" variant="text" @click="router.push('/')" />
      <div>
        <div class="text-h5 font-weight-bold">User Management</div>
        <div class="text-body-2 text-medium-emphasis">Approve or reject account requests</div>
      </div>
    </div>

    <!-- Stats row -->
    <v-row dense class="mb-4">
      <v-col v-for="stat in stats" :key="stat.label" cols="6" sm="3">
        <v-card rounded="xl" elevation="0" border class="text-center pa-3">
          <div class="text-h5 font-weight-black" :style="`color: rgb(var(--v-theme-${stat.color}))`">
            {{ stat.value }}
          </div>
          <div class="text-caption text-medium-emphasis">{{ stat.label }}</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Filter tabs -->
    <v-tabs v-model="filterTab" color="secondary" class="mb-4" density="compact">
      <v-tab value="all">All</v-tab>
      <v-tab value="pending">
        Pending
        <v-badge v-if="pendingCount > 0" :content="pendingCount" color="warning" inline class="ml-1" />
      </v-tab>
      <v-tab value="approved">Approved</v-tab>
      <v-tab value="rejected">Rejected</v-tab>
    </v-tabs>

    <!-- Loading -->
    <div v-if="loading" class="d-flex justify-center pa-8">
      <v-progress-circular indeterminate color="secondary" size="48" />
    </div>

    <!-- Empty state -->
    <div v-else-if="filteredUsers.length === 0" class="text-center pa-8 text-medium-emphasis">
      <v-icon size="48" class="mb-3">mdi-account-group</v-icon>
      <div>No users in this category</div>
    </div>

    <!-- User cards -->
    <v-card
      v-else
      v-for="user in filteredUsers"
      :key="user.id"
      rounded="xl"
      elevation="0"
      border
      class="mb-3"
    >
      <v-card-text class="pa-4">
        <div class="d-flex align-start justify-space-between">
          <div class="flex-grow-1 mr-3">
            <div class="d-flex align-center ga-2 flex-wrap">
              <v-icon size="18" color="secondary">mdi-account-circle</v-icon>
              <span class="text-body-1 font-weight-bold">{{ user.email }}</span>
              <v-chip v-if="user.is_admin" size="x-small" color="primary" variant="elevated">
                Admin
              </v-chip>
            </div>
            <div class="text-caption text-medium-emphasis mt-1">
              Joined {{ formatDate(user.created_at) }}
            </div>
          </div>

          <v-chip
            size="small"
            :color="statusColor(user.status)"
            variant="tonal"
          >
            <v-icon start size="13" :icon="statusIcon(user.status)" />
            {{ user.status }}
          </v-chip>
        </div>

        <!-- Only show actions if this isn't the current user -->
        <div v-if="user.id !== authStore.user.id" class="d-flex align-center ga-2 mt-3 flex-wrap">
          <template v-if="user.status === 'pending'">
            <v-btn
              color="success" variant="tonal" size="small"
              prepend-icon="mdi-check" :loading="busy[user.id] === 'approve'"
              @click="approve(user)"
            >Approve</v-btn>
            <v-btn
              color="error" variant="tonal" size="small"
              prepend-icon="mdi-close" :loading="busy[user.id] === 'reject'"
              @click="reject(user)"
            >Reject</v-btn>
          </template>
          <template v-else-if="user.status === 'approved'">
            <v-btn
              color="error" variant="text" size="small"
              prepend-icon="mdi-account-cancel" :loading="busy[user.id] === 'reject'"
              @click="reject(user)"
            >Revoke Access</v-btn>
          </template>
          <template v-else-if="user.status === 'rejected'">
            <v-btn
              color="success" variant="tonal" size="small"
              prepend-icon="mdi-check" :loading="busy[user.id] === 'approve'"
              @click="approve(user)"
            >Approve</v-btn>
          </template>

          <v-spacer />

          <v-btn
            :color="user.is_admin ? 'warning' : 'secondary'"
            variant="text" size="small"
            :prepend-icon="user.is_admin ? 'mdi-shield-remove' : 'mdi-shield-account'"
            :loading="busy[user.id] === 'admin'"
            @click="toggleAdmin(user)"
          >
            {{ user.is_admin ? 'Remove Admin' : 'Make Admin' }}
          </v-btn>
        </div>

        <div v-else class="mt-2 text-caption text-medium-emphasis">
          This is your account
        </div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useProfileStore } from '../stores/profile'

const router = useRouter()
const authStore = useAuthStore()
const profileStore = useProfileStore()

const users = ref([])
const loading = ref(false)
const filterTab = ref('pending')
const busy = ref({})

const pendingCount = computed(() => users.value.filter(u => u.status === 'pending').length)

const stats = computed(() => [
  { label: 'Total', value: users.value.length, color: 'secondary' },
  { label: 'Pending', value: users.value.filter(u => u.status === 'pending').length, color: 'warning' },
  { label: 'Approved', value: users.value.filter(u => u.status === 'approved').length, color: 'success' },
  { label: 'Rejected', value: users.value.filter(u => u.status === 'rejected').length, color: 'error' },
])

const filteredUsers = computed(() => {
  if (filterTab.value === 'all') return users.value
  return users.value.filter(u => u.status === filterTab.value)
})

function statusColor(status) {
  return { pending: 'warning', approved: 'success', rejected: 'error' }[status] ?? 'default'
}
function statusIcon(status) {
  return { pending: 'mdi-clock-outline', approved: 'mdi-check-circle', rejected: 'mdi-cancel' }[status] ?? 'mdi-help'
}
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

async function loadUsers() {
  loading.value = true
  try {
    users.value = await profileStore.fetchAllProfiles()
  } finally {
    loading.value = false
  }
}

async function approve(user) {
  busy.value[user.id] = 'approve'
  try {
    await profileStore.setUserStatus(user.id, 'approved')
    user.status = 'approved'
  } finally {
    delete busy.value[user.id]
  }
}

async function reject(user) {
  busy.value[user.id] = 'reject'
  try {
    await profileStore.setUserStatus(user.id, 'rejected')
    user.status = 'rejected'
  } finally {
    delete busy.value[user.id]
  }
}

async function toggleAdmin(user) {
  busy.value[user.id] = 'admin'
  const newVal = !user.is_admin
  try {
    await profileStore.setUserAdmin(user.id, newVal)
    user.is_admin = newVal
  } finally {
    delete busy.value[user.id]
  }
}

onMounted(loadUsers)
</script>
