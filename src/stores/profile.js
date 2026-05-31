import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '../supabase'

export const useProfileStore = defineStore('profile', () => {
  const profile = ref(null)
  const loading = ref(false)
  let channel = null

  const isAdmin = computed(() => profile.value?.is_admin === true)
  const isAccessGranted = computed(() =>
    profile.value?.is_admin === true || profile.value?.status === 'approved'
  )

  async function fetchProfile(userId) {
    loading.value = true
    const { data } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .single()
    profile.value = data
    loading.value = false
  }

  // Real-time listener — auto-transitions PendingView when admin approves
  function subscribeToProfile(userId) {
    if (channel) return  // already subscribed
    channel = supabase
      .channel('own_profile_' + userId)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'user_profiles',
        filter: `id=eq.${userId}`,
      }, (payload) => {
        profile.value = { ...profile.value, ...payload.new }
      })
      .subscribe()
  }

  function unsubscribe() {
    if (channel) { supabase.removeChannel(channel); channel = null }
    profile.value = null
  }

  // Admin: fetch every user's profile
  async function fetchAllProfiles() {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data
  }

  async function setUserStatus(userId, status) {
    const { error } = await supabase
      .from('user_profiles')
      .update({ status })
      .eq('id', userId)
    if (error) throw error
  }

  async function setUserAdmin(userId, value) {
    const { error } = await supabase
      .from('user_profiles')
      .update({ is_admin: value })
      .eq('id', userId)
    if (error) throw error
  }

  return {
    profile, loading,
    isAdmin, isAccessGranted,
    fetchProfile, subscribeToProfile, unsubscribe,
    fetchAllProfiles, setUserStatus, setUserAdmin,
  }
})
