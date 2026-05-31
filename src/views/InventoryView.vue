<template>
  <v-container fluid class="pa-4">
    <!-- Low stock alert banner -->
    <v-alert
      v-if="lowStockCount > 0"
      type="warning"
      variant="tonal"
      rounded="xl"
      class="mb-4"
      icon="mdi-alert-circle"
      :title="`${lowStockCount} item${lowStockCount > 1 ? 's' : ''} low on stock`"
      density="compact"
    />

    <!-- Filters -->
    <v-card rounded="xl" class="mb-4" elevation="0" border>
      <v-card-text class="pb-3">
        <v-row density="compact">
          <v-col cols="12" sm="5">
            <v-text-field
              v-model="search"
              prepend-inner-icon="mdi-magnify"
              label="Search items..."
              clearable
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="4">
            <v-select
              v-model="filterCategory"
              :items="['All Categories', ...CATEGORIES]"
              label="Category"
              hide-details
            />
          </v-col>
          <v-col cols="12" sm="3" class="d-flex align-center">
            <v-switch
              v-model="showLowOnly"
              color="warning"
              label="Low stock only"
              hide-details
              density="compact"
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Loading -->
    <div v-if="store.loading" class="d-flex justify-center pa-8">
      <v-progress-circular indeterminate color="secondary" size="48" />
    </div>

    <!-- Mobile: card list -->
    <template v-else-if="mobile">
      <div v-if="tableItems.length === 0" class="text-center pa-8">
        <v-icon size="64" color="outline" class="mb-4">mdi-package-variant</v-icon>
        <div class="text-h6 text-medium-emphasis mb-2">No items yet</div>
        <div class="text-body-2 text-medium-emphasis mb-4">Add items manually or scan a barcode</div>
        <v-btn color="secondary" variant="tonal" prepend-icon="mdi-plus" @click="router.push('/add')">
          Add First Item
        </v-btn>
      </div>

      <!-- Sort bar -->
      <div v-else class="d-flex align-center ga-2 mb-3 overflow-x-auto pb-1">
        <span class="text-caption text-medium-emphasis flex-shrink-0">Sort:</span>
        <v-chip
          v-for="opt in sortOptions"
          :key="opt.key"
          size="small"
          :variant="mobileSort.key === opt.key ? 'elevated' : 'tonal'"
          :color="mobileSort.key === opt.key ? 'secondary' : 'default'"
          @click="setMobileSort(opt.key)"
          class="flex-shrink-0"
        >
          {{ opt.label }}
          <v-icon
            v-if="mobileSort.key === opt.key"
            end
            size="14"
            :icon="mobileSort.order === 'asc' ? 'mdi-arrow-up' : 'mdi-arrow-down'"
          />
        </v-chip>
      </div>

      <v-card
        v-for="item in sortedMobileItems"
        :key="item.id"
        rounded="xl"
        elevation="0"
        border
        class="mb-3"
        :class="item.stock <= item.lowStock ? 'low-stock-card' : ''"
        @click="router.push('/item/' + item.id)"
        ripple
      >
        <v-card-text class="pa-4">
          <div class="d-flex align-start justify-space-between mb-2">
            <div class="flex-grow-1 mr-3">
              <div class="text-body-1 font-weight-bold">{{ item.name }}</div>
              <v-chip size="x-small" color="secondary" variant="tonal" class="mt-1">
                {{ item.category }}
              </v-chip>
            </div>
            <div class="text-right flex-shrink-0">
              <div
                class="text-h4 font-weight-black leading-none"
                :style="item.stock <= item.lowStock
                  ? 'color: rgb(var(--v-theme-warning))'
                  : 'color: rgb(var(--v-theme-secondary))'"
              >
                {{ item.stock }}
              </div>
              <div class="text-caption text-medium-emphasis">in stock</div>
            </div>
          </div>

          <v-divider class="mb-2" />

          <div class="d-flex align-center justify-space-between">
            <div class="d-flex align-center ga-3">
              <div class="d-flex align-center ga-1 text-caption text-medium-emphasis">
                <v-icon size="14">mdi-alert-circle-outline</v-icon>
                Min: {{ item.lowStock }}
              </div>
              <div class="d-flex align-center ga-1 text-caption font-weight-medium">
                <v-icon size="14" color="secondary">mdi-tag</v-icon>
                {{ item.price > 0 ? '$' + item.price.toFixed(2) : '—' }}
              </div>
            </div>
            <div class="d-flex align-center ga-2">
              <v-chip
                size="small"
                :color="item.stock <= item.lowStock ? 'warning' : 'success'"
                variant="tonal"
              >
                <v-icon start :icon="item.stock <= item.lowStock ? 'mdi-alert' : 'mdi-check-circle'" size="13" />
                {{ item.stock <= item.lowStock ? 'Low Stock' : 'OK' }}
              </v-chip>
              <v-icon color="outline" size="18">mdi-chevron-right</v-icon>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </template>

    <!-- Desktop: data table -->
    <v-card v-else-if="!store.loading" rounded="xl" elevation="0" border>
      <v-data-table
        :headers="headers"
        :items="tableItems"
        :search="search"
        :sort-by="sortBy"
        item-value="id"
        hover
        :row-props="getRowProps"
        @click:row="(_, { item }) => router.push('/item/' + item.id)"
      >
        <template #item.category="{ item }">
          <v-chip size="small" variant="tonal" color="secondary">{{ item.category }}</v-chip>
        </template>

        <template #item.price="{ item }">
          <span class="font-weight-medium">{{ item.price > 0 ? '$' + item.price.toFixed(2) : '—' }}</span>
        </template>

        <template #item._status="{ item }">
          <v-chip
            size="small"
            :color="item.stock <= item.lowStock ? 'warning' : 'success'"
            variant="tonal"
          >
            <v-icon start :icon="item.stock <= item.lowStock ? 'mdi-alert' : 'mdi-check-circle'" size="14" />
            {{ item.stock <= item.lowStock ? 'Low' : 'OK' }}
          </v-chip>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            icon="mdi-chevron-right"
            variant="text"
            size="small"
            @click.stop="router.push('/item/' + item.id)"
          />
        </template>

        <template #no-data>
          <div class="text-center pa-8">
            <v-icon size="64" color="outline" class="mb-4">mdi-package-variant</v-icon>
            <div class="text-h6 text-medium-emphasis mb-2">No items yet</div>
            <div class="text-body-2 text-medium-emphasis mb-4">Add items manually or scan a barcode to get started</div>
            <v-btn color="secondary" variant="tonal" prepend-icon="mdi-plus" @click="router.push('/add')">
              Add First Item
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useInventoryStore, CATEGORIES } from '../stores/inventory'

const router = useRouter()
const store = useInventoryStore()
const { mobile } = useDisplay()

const search = ref('')
const filterCategory = ref('All Categories')
const showLowOnly = ref(false)
const sortBy = ref([{ key: '_status', order: 'asc' }])
const mobileSort = ref({ key: '_status', order: 'asc' })

const lowStockCount = computed(() => store.lowStockItems.length)

const sortOptions = [
  { key: '_status', label: 'Status' },
  { key: 'name', label: 'Name' },
  { key: 'stock', label: 'Stock' },
  { key: 'price', label: 'Price' },
  { key: 'category', label: 'Category' },
]

function setMobileSort(key) {
  if (mobileSort.value.key === key) {
    mobileSort.value.order = mobileSort.value.order === 'asc' ? 'desc' : 'asc'
  } else {
    mobileSort.value = { key, order: 'asc' }
  }
}

const headers = [
  { title: 'Name', key: 'name', sortable: true },
  { title: 'Category', key: 'category', sortable: true },
  { title: 'Price', key: 'price', sortable: true, align: 'end' },
  { title: 'In Stock', key: 'stock', sortable: true, align: 'end' },
  { title: 'Min Stock', key: 'lowStock', sortable: true, align: 'end' },
  { title: 'Status', key: '_status', sortable: true },
  { title: '', key: 'actions', sortable: false, align: 'end', width: '48px' },
]

const tableItems = computed(() => {
  let list = store.items

  if (filterCategory.value && filterCategory.value !== 'All Categories') {
    list = list.filter(i => i.category === filterCategory.value)
  }
  if (showLowOnly.value) {
    list = list.filter(i => i.stock <= i.lowStock)
  }
  if (search.value) {
    const q = search.value.toLowerCase()
    list = list.filter(i => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q))
  }

  return list.map(i => ({ ...i, _status: i.stock <= i.lowStock ? 0 : 1 }))
})

const sortedMobileItems = computed(() => {
  const { key, order } = mobileSort.value
  return [...tableItems.value].sort((a, b) => {
    let av = a[key], bv = b[key]
    if (typeof av === 'string') av = av.toLowerCase()
    if (typeof bv === 'string') bv = bv.toLowerCase()
    if (av < bv) return order === 'asc' ? -1 : 1
    if (av > bv) return order === 'asc' ? 1 : -1
    return 0
  })
})

function getRowProps({ item }) {
  return { class: item.stock <= item.lowStock ? 'low-stock-row' : '' }
}
</script>

<style scoped>
.low-stock-card {
  border-color: rgb(var(--v-theme-warning)) !important;
  background: rgba(var(--v-theme-warning), 0.05) !important;
}
</style>
