<template>
  <v-container fluid class="pending-bg d-flex align-center justify-center" style="min-height:100vh;">
    <v-card rounded="xl" elevation="3" max-width="440" width="100%" class="pa-2">
      <v-card-text class="text-center pa-8">

        <template v-if="isRejected">
          <v-avatar color="error" size="80" class="mb-5">
            <v-icon size="44" color="white">mdi-account-cancel</v-icon>
          </v-avatar>
          <div class="text-h5 font-weight-bold mb-3">Access Denied</div>
          <div class="text-body-2 text-medium-emphasis mb-6">
            Your account request was not approved. Contact your administrator if you believe this is a mistake.
          </div>
        </template>

        <template v-else>
          <div class="spinner-ring mb-6">
            <v-progress-circular indeterminate color="primary" size="80" width="5" />
            <v-icon size="36" color="primary" class="spinner-icon">mdi-package-variant-closed</v-icon>
          </div>
          <div class="text-h5 font-weight-bold mb-3">Waiting for Approval</div>
          <div class="text-body-2 text-medium-emphasis mb-2">
            Your account is pending review by an administrator.
          </div>
          <div class="text-body-2 text-medium-emphasis mb-6">
            This page will update automatically once you're approved — no need to refresh.
          </div>
        </template>

        <v-chip variant="tonal" color="secondary" prepend-icon="mdi-email-outline" class="mb-6">
          {{ authStore.user?.email }}
        </v-chip>

        <div>
          <v-btn color="secondary" variant="outlined" prepend-icon="mdi-logout" @click="signOut">
            Sign Out
          </v-btn>
        </div>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useProfileStore } from '../stores/profile'

const authStore = useAuthStore()
const profileStore = useProfileStore()

const isRejected = computed(() => profileStore.profile?.status === 'rejected')

async function signOut() {
  await authStore.signOut()
}
</script>

<style scoped>
.pending-bg {
  background: linear-gradient(135deg, rgb(var(--v-theme-primary-container)) 0%, rgb(var(--v-theme-background)) 60%);
}
.spinner-ring {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.spinner-icon {
  position: absolute;
}
</style>
