<template>
  <v-container class="pa-4" style="max-width:600px;">
    <div v-if="!item" class="text-center pa-8">
      <v-icon size="64" color="outline" class="mb-3">mdi-package-variant-remove</v-icon>
      <div class="text-h6 mb-4">Item not found</div>
      <v-btn color="secondary" variant="tonal" prepend-icon="mdi-arrow-left" @click="router.push('/')">Back to Inventory</v-btn>
    </div>

    <template v-else>
      <!-- Header -->
      <div class="d-flex align-center ga-2 mb-4">
        <v-btn icon="mdi-arrow-left" variant="text" @click="router.push('/')" />
        <div>
          <div class="text-h5 font-weight-bold">{{ item.name }}</div>
          <v-chip size="small" color="secondary" variant="tonal" class="mt-1">{{ item.category }}</v-chip>
        </div>
      </div>

      <!-- Stock adjustment card -->
      <v-card rounded="xl" elevation="0" border class="mb-4">
        <v-card-text class="text-center pa-6">
          <div class="text-caption text-medium-emphasis text-uppercase font-weight-bold mb-2">
            Current Stock
          </div>
          <div
            class="text-h1 font-weight-black mb-2"
            :style="item.stock <= item.lowStock ? 'color: rgb(var(--v-theme-warning))' : 'color: rgb(var(--v-theme-secondary))'"
          >
            {{ item.stock }}
          </div>

          <v-chip v-if="item.stock <= item.lowStock" color="warning" variant="tonal" prepend-icon="mdi-alert" class="mb-4">
            Low stock — minimum is {{ item.lowStock }}
          </v-chip>
          <v-chip v-else color="success" variant="tonal" prepend-icon="mdi-check-circle" class="mb-4">
            In stock
          </v-chip>

          <div class="d-flex align-center justify-center ga-4 mt-2">
            <v-btn icon="mdi-minus" color="error" variant="tonal" size="x-large"
              :disabled="item.stock === 0" @click="adjust(-1)" style="width:64px;height:64px;" />
            <v-text-field v-model.number="step" type="number" label="Qty" min="1"
              hide-details style="max-width:90px;" density="compact" />
            <v-btn icon="mdi-plus" color="success" variant="tonal" size="x-large"
              @click="adjust(1)" style="width:64px;height:64px;" />
          </div>
        </v-card-text>

        <v-divider />

        <v-card-text>
          <div class="text-body-2 text-medium-emphasis mb-2">Set exact stock count:</div>
          <div class="d-flex ga-2">
            <v-text-field v-model.number="exactStock" type="number" label="Enter value" min="0" hide-details />
            <v-btn color="secondary" variant="tonal" height="48" min-width="72" @click="setExact">Set</v-btn>
          </div>
        </v-card-text>
      </v-card>

      <!-- Pricing card -->
      <v-card rounded="xl" elevation="0" border class="mb-4">
        <v-card-title class="pa-4 pb-0 d-flex align-center ga-2">
          <v-icon color="secondary">mdi-tag-text</v-icon>
          Pricing
        </v-card-title>

        <v-card-text class="pa-4">
          <!-- Current price display -->
          <div class="d-flex align-center justify-space-between mb-4">
            <div>
              <div class="text-caption text-medium-emphasis text-uppercase font-weight-bold">Current Price</div>
              <div class="text-h4 font-weight-black" style="color: rgb(var(--v-theme-secondary))">
                {{ item.price > 0 ? '$' + item.price.toFixed(2) : '—' }}
              </div>
            </div>
            <div v-if="item.priceHistory.length > 1" class="text-right">
              <div class="text-caption text-medium-emphasis">Previous</div>
              <div class="text-body-1 text-medium-emphasis line-through">
                ${{ item.priceHistory[1].price.toFixed(2) }}
              </div>
              <div class="text-caption" :style="priceDelta >= 0 ? 'color: rgb(var(--v-theme-error))' : 'color: rgb(var(--v-theme-success))'">
                {{ priceDelta >= 0 ? '▲' : '▼' }} ${{ Math.abs(priceDelta).toFixed(2) }}
              </div>
            </div>
          </div>

          <!-- Update price form -->
          <div class="text-body-2 font-weight-medium mb-2">Update Price</div>
          <v-text-field
            v-model="newPriceInput"
            type="number"
            label="New price"
            prefix="$"
            min="0"
            step="0.01"
            hide-details
            class="mb-2"
          />
          <v-text-field
            v-model="priceNote"
            label="Note (optional)"
            placeholder="e.g. New shipment from Walmart"
            prepend-inner-icon="mdi-note-text-outline"
            hide-details
            class="mb-3"
          />
          <v-btn color="secondary" variant="elevated" prepend-icon="mdi-tag-plus" @click="savePrice" block>
            Update Price
          </v-btn>
        </v-card-text>

        <!-- Price history -->
        <template v-if="item.priceHistory.length > 0">
          <v-divider />
          <v-card-title class="pa-4 pb-2 text-body-2 font-weight-bold text-medium-emphasis text-uppercase">
            Price History
          </v-card-title>
          <v-timeline side="end" density="compact" class="px-4 pb-4">
            <v-timeline-item
              v-for="(entry, i) in item.priceHistory"
              :key="i"
              :dot-color="i === 0 ? 'secondary' : 'outline'"
              size="small"
            >
              <div class="d-flex align-start justify-space-between">
                <div>
                  <div class="text-body-1 font-weight-bold">${{ entry.price.toFixed(2) }}</div>
                  <div v-if="entry.note" class="text-caption text-medium-emphasis">{{ entry.note }}</div>
                </div>
                <div class="text-caption text-medium-emphasis text-right ml-4 flex-shrink-0">
                  {{ formatDate(entry.date) }}
                </div>
              </div>
            </v-timeline-item>
          </v-timeline>
        </template>
      </v-card>

      <!-- Edit details card -->
      <v-card rounded="xl" elevation="0" border class="mb-4">
        <v-card-title class="pa-4 pb-2 text-body-1 font-weight-bold">Edit Details</v-card-title>
        <v-card-text>
          <v-row dense>
            <v-col cols="12">
              <v-text-field v-model="form.name" label="Product Name" />
            </v-col>
            <v-col cols="12" sm="6">
              <v-select v-model="form.category" :items="CATEGORIES" label="Category" />
            </v-col>
            <v-col cols="12" sm="6">
              <v-text-field v-model.number="form.lowStock" type="number" min="0" label="Low Stock Alert #" />
            </v-col>
            <v-col cols="12">
              <v-text-field v-model="form.barcode" label="Barcode" prepend-inner-icon="mdi-barcode" />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions class="pa-4 pt-0">
          <v-btn color="secondary" variant="elevated" prepend-icon="mdi-content-save" @click="saveEdits">
            Save Changes
          </v-btn>
          <v-spacer />
          <v-btn color="error" variant="text" prepend-icon="mdi-delete" @click="showDelete = true">
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </template>

    <!-- Delete confirmation dialog -->
    <v-dialog v-model="showDelete" max-width="340" rounded="xl">
      <v-card rounded="xl">
        <v-card-title class="pa-4">Delete item?</v-card-title>
        <v-card-text>
          <strong>{{ item?.name }}</strong> will be permanently removed from inventory.
        </v-card-text>
        <v-card-actions class="pa-4">
          <v-btn variant="text" @click="showDelete = false">Cancel</v-btn>
          <v-spacer />
          <v-btn color="error" variant="elevated" @click="deleteItem">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar v-model="saved" color="success" timeout="2000" location="bottom">
      <v-icon start>mdi-check-circle</v-icon> Changes saved
    </v-snackbar>
  </v-container>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useInventoryStore, CATEGORIES } from '../stores/inventory'

const route = useRoute()
const router = useRouter()
const store = useInventoryStore()

const item = computed(() => store.getById(route.params.id))
const step = ref(1)
const exactStock = ref('')
const saved = ref(false)
const showDelete = ref(false)
const newPriceInput = ref('')
const priceNote = ref('')

const form = ref({ name: '', category: '', lowStock: 0, barcode: '' })

watch(item, (v) => {
  if (v) form.value = { name: v.name, category: v.category, lowStock: v.lowStock, barcode: v.barcode }
}, { immediate: true })

const priceDelta = computed(() => {
  const h = item.value?.priceHistory
  if (!h || h.length < 2) return 0
  return h[0].price - h[1].price
})

function formatDate(iso) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function adjust(dir) {
  store.updateStock(item.value.id, dir * (step.value || 1))
}

function setExact() {
  if (exactStock.value === '' || exactStock.value === null) return
  store.setStock(item.value.id, exactStock.value)
  exactStock.value = ''
}

function savePrice() {
  if (newPriceInput.value === '' || newPriceInput.value === null) return
  store.updatePrice(item.value.id, newPriceInput.value, priceNote.value)
  newPriceInput.value = ''
  priceNote.value = ''
  saved.value = true
}

function saveEdits() {
  store.updateItem(item.value.id, form.value)
  saved.value = true
}

function deleteItem() {
  store.removeItem(item.value.id)
  router.push('/')
}
</script>

<style scoped>
.line-through {
  text-decoration: line-through;
}
</style>
