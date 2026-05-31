<template>
  <v-app theme="aychabela">

    <!-- Initializing: resolving auth + profile -->
    <v-main v-if="initializing" class="d-flex align-center justify-center">
      <v-progress-circular indeterminate color="primary" size="64" />
    </v-main>

    <!-- Not logged in -->
    <v-main v-else-if="!authStore.user">
      <router-view />
    </v-main>

    <!-- Logged in but pending/rejected -->
    <v-main v-else-if="!profileStore.isAccessGranted">
      <PendingView />
    </v-main>

    <!-- Logged in + approved -->
    <template v-else>
      <v-app-bar color="primary" elevation="0" border="b">
        <v-app-bar-title>
          <span class="font-weight-bold">AyChabela</span>
          <span class="text-medium-emphasis ml-1" style="font-size:0.85em;">Inventory</span>
          <v-chip
            v-if="isDev"
            size="x-small"
            color="warning"
            variant="elevated"
            class="ml-2"
            style="font-size:0.7rem;font-weight:700;letter-spacing:0.05em;"
          >DEV</v-chip>
        </v-app-bar-title>
        <template #append>
          <v-btn
            v-if="lowStockCount > 0"
            variant="tonal"
            color="warning"
            size="small"
            prepend-icon="mdi-alert"
            class="mr-1"
            @click="router.push('/')"
          >
            {{ lowStockCount }} Low
          </v-btn>
          <v-btn
            v-if="profileStore.isAdmin"
            icon
            variant="text"
            @click="router.push('/users')"
          >
            <v-icon>mdi-account-group</v-icon>
            <v-tooltip activator="parent" location="bottom">Manage Users</v-tooltip>
          </v-btn>
          <v-btn icon variant="text" :loading="signingOut" @click="signOut">
            <v-icon>mdi-logout</v-icon>
            <v-tooltip activator="parent" location="bottom">Sign out</v-tooltip>
          </v-btn>
        </template>
      </v-app-bar>

      <v-main>
        <router-view />
      </v-main>

      <v-bottom-navigation v-model="activeTab" color="secondary" elevation="8" grow>
        <v-btn value="inventory" @click="router.push('/')">
          <v-icon>mdi-package-variant-closed</v-icon>
          <span>Inventory</span>
        </v-btn>
        <v-btn value="scan" @click="router.push('/scan')">
          <v-icon size="28">mdi-barcode-scan</v-icon>
          <span>Scan</span>
        </v-btn>
        <v-btn value="add" @click="router.push('/add')">
          <v-icon>mdi-plus-circle-outline</v-icon>
          <span>Add Item</span>
        </v-btn>
      </v-bottom-navigation>
    </template>

  </v-app>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { useProfileStore } from './stores/profile'
import { useInventoryStore } from './stores/inventory'
import PendingView from './views/PendingView.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const profileStore = useProfileStore()
const inventoryStore = useInventoryStore()

const isDev = import.meta.env.DEV
const initializing = ref(true)
const signingOut = ref(false)

const lowStockCount = computed(() => inventoryStore.lowStockItems.length)
const activeTab = computed(() => {
  if (route.path === '/scan') return 'scan'
  if (route.path.startsWith('/add')) return 'add'
  return 'inventory'
})

// Bootstrap: fetch profile once auth resolves, then fetch inventory if access granted
watch(() => authStore.user, async (user) => {
  if (user) {
    await profileStore.fetchProfile(user.id)
    profileStore.subscribeToProfile(user.id)
    initializing.value = false
    if (profileStore.isAccessGranted) {
      await inventoryStore.fetchItems()
      if (route.path === '/login') router.push('/')
    }
  } else {
    profileStore.unsubscribe()
    inventoryStore.items = []
    initializing.value = false
    router.push('/login')
  }
}, { immediate: true })

// When a pending user gets approved in real-time, load their inventory
watch(() => profileStore.isAccessGranted, async (granted) => {
  if (granted && inventoryStore.items.length === 0) {
    await inventoryStore.fetchItems()
  }
})

async function signOut() {
  signingOut.value = true
  await authStore.signOut()
  signingOut.value = false
}
</script>
