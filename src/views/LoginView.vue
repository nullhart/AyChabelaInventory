<template>
  <v-container fluid class="login-bg d-flex align-center justify-center" style="min-height:100vh;">
    <v-card rounded="xl" elevation="3" width="100%" max-width="420" class="pa-2">
      <!-- Branding -->
      <v-card-text class="text-center pt-8 pb-4">
        <v-avatar color="primary" size="72" class="mb-4">
          <v-icon size="40" color="on-primary">mdi-package-variant-closed</v-icon>
        </v-avatar>
        <div class="text-h4 font-weight-black mb-1" style="color: rgb(var(--v-theme-secondary))">
          AyChabela
        </div>
        <div class="text-body-2 text-medium-emphasis">Inventory Management</div>
      </v-card-text>

      <!-- Sign in / Sign up tabs -->
      <v-tabs v-model="tab" color="secondary" align-tabs="center">
        <v-tab value="signin">Sign In</v-tab>
        <v-tab value="signup">Create Account</v-tab>
      </v-tabs>

      <v-card-text class="px-6 pt-5 pb-6">
        <v-window v-model="tab">
          <!-- Sign In -->
          <v-window-item value="signin">
            <v-form ref="signinForm" @submit.prevent="handleSignIn">
              <v-text-field
                v-model="email"
                label="Email address"
                type="email"
                prepend-inner-icon="mdi-email-outline"
                :rules="emailRules"
                class="mb-2"
              />
              <v-text-field
                v-model="password"
                label="Password"
                :type="showPw ? 'text' : 'password'"
                prepend-inner-icon="mdi-lock-outline"
                :append-inner-icon="showPw ? 'mdi-eye-off' : 'mdi-eye'"
                @click:append-inner="showPw = !showPw"
                :rules="[v => !!v || 'Password is required']"
                class="mb-4"
              />
              <v-alert v-if="authError" type="error" variant="tonal" rounded="lg" density="compact" class="mb-4">
                {{ authError }}
              </v-alert>
              <v-btn
                type="submit"
                color="secondary"
                variant="elevated"
                :loading="loading"
                block
                size="large"
                rounded="lg"
              >
                Sign In
              </v-btn>
            </v-form>
          </v-window-item>

          <!-- Sign Up -->
          <v-window-item value="signup">
            <v-form ref="signupForm" @submit.prevent="handleSignUp">
              <v-text-field
                v-model="email"
                label="Email address"
                type="email"
                prepend-inner-icon="mdi-email-outline"
                :rules="emailRules"
                class="mb-2"
              />
              <v-text-field
                v-model="password"
                label="Password"
                :type="showPw ? 'text' : 'password'"
                prepend-inner-icon="mdi-lock-outline"
                :append-inner-icon="showPw ? 'mdi-eye-off' : 'mdi-eye'"
                @click:append-inner="showPw = !showPw"
                :rules="passwordRules"
                class="mb-4"
              />
              <v-alert v-if="authError" type="error" variant="tonal" rounded="lg" density="compact" class="mb-3">
                {{ authError }}
              </v-alert>
              <v-alert v-if="signupSuccess" type="success" variant="tonal" rounded="lg" density="compact" class="mb-3">
                Account created! Check your email to confirm, then sign in.
              </v-alert>
              <v-btn
                type="submit"
                color="secondary"
                variant="elevated"
                :loading="loading"
                block
                size="large"
                rounded="lg"
              >
                Create Account
              </v-btn>
            </v-form>
          </v-window-item>
        </v-window>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const tab = ref('signin')
const email = ref('')
const password = ref('')
const showPw = ref(false)
const loading = ref(false)
const authError = ref('')
const signupSuccess = ref(false)
const signinForm = ref(null)
const signupForm = ref(null)

const emailRules = [
  v => !!v || 'Email is required',
  v => /.+@.+\..+/.test(v) || 'Enter a valid email',
]
const passwordRules = [
  v => !!v || 'Password is required',
  v => v.length >= 6 || 'Password must be at least 6 characters',
]

// clear errors when switching tabs
watch(tab, () => { authError.value = ''; signupSuccess.value = false })

async function handleSignIn() {
  const { valid } = await signinForm.value.validate()
  if (!valid) return
  authError.value = ''
  loading.value = true
  try {
    await authStore.signIn(email.value, password.value)
    router.push('/')
  } catch (e) {
    authError.value = e.message
  } finally {
    loading.value = false
  }
}

async function handleSignUp() {
  const { valid } = await signupForm.value.validate()
  if (!valid) return
  authError.value = ''
  loading.value = true
  try {
    await authStore.signUp(email.value, password.value)
    signupSuccess.value = true
    password.value = ''
  } catch (e) {
    authError.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-bg {
  background: linear-gradient(135deg, rgb(var(--v-theme-primary-container)) 0%, rgb(var(--v-theme-background)) 60%);
}
</style>
