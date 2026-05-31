import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useProfileStore } from '../stores/profile'
import InventoryView from '../views/InventoryView.vue'
import ScanView from '../views/ScanView.vue'
import ItemView from '../views/ItemView.vue'
import AddItemView from '../views/AddItemView.vue'
import LoginView from '../views/LoginView.vue'
import UsersView from '../views/UsersView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/login', component: LoginView },
    { path: '/', component: InventoryView, meta: { requiresAuth: true } },
    { path: '/scan', component: ScanView, meta: { requiresAuth: true } },
    { path: '/item/:id', component: ItemView, meta: { requiresAuth: true } },
    { path: '/add', component: AddItemView, meta: { requiresAuth: true } },
    { path: '/add/:barcode', component: AddItemView, meta: { requiresAuth: true } },
    { path: '/users', component: UsersView, meta: { requiresAuth: true, adminOnly: true } },
  ],
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  const profileStore = useProfileStore()
  if (to.meta.requiresAuth && !authStore.user) return '/login'
  if (to.path === '/login' && authStore.user) return '/'
  if (to.meta.adminOnly && !profileStore.isAdmin) return '/'
})

export default router
