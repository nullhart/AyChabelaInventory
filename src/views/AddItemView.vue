<template>
  <v-container class="pa-4" style="max-width:560px;">
    <div class="d-flex align-center ga-2 mb-4">
      <v-btn icon="mdi-arrow-left" variant="text" @click="router.push('/')" />
      <div>
        <div class="text-h5 font-weight-bold">Add Item</div>
        <div v-if="prefillBarcode" class="text-body-2 text-medium-emphasis mt-0.5">
          Barcode: <strong>{{ prefillBarcode }}</strong>
        </div>
      </div>
    </div>

    <v-card rounded="xl" elevation="0" border>
      <v-card-text class="pa-4">
        <v-form @submit.prevent="submit" ref="formRef">
          <v-text-field
            v-model="form.name"
            label="Product Name"
            prepend-inner-icon="mdi-package-variant"
            :rules="[v => !!v || 'Name is required']"
            class="mb-2"
            autofocus
          />

          <v-select
            v-model="form.category"
            :items="CATEGORIES"
            label="Category"
            prepend-inner-icon="mdi-tag"
            :rules="[v => !!v || 'Category is required']"
            class="mb-2"
          />

          <v-row dense class="mb-2">
            <v-col cols="6">
              <v-text-field
                v-model.number="form.stock"
                type="number"
                label="Stock Count"
                prepend-inner-icon="mdi-counter"
                min="0"
                hide-details
              />
            </v-col>
            <v-col cols="6">
              <v-text-field
                v-model.number="form.lowStock"
                type="number"
                label="Low Stock Alert #"
                prepend-inner-icon="mdi-alert-circle-outline"
                min="0"
                hide-details
              />
            </v-col>
            <v-col cols="6">
              <v-text-field
                v-model.number="form.price"
                type="number"
                label="Price"
                prepend-inner-icon="mdi-currency-usd"
                prefix="$"
                min="0"
                step="0.01"
                hide-details
              />
            </v-col>
          </v-row>

          <v-text-field
            v-model="form.barcode"
            label="Barcode"
            prepend-inner-icon="mdi-barcode"
            hint="Filled automatically when scanning"
            persistent-hint
          />
        </v-form>
      </v-card-text>

      <v-card-actions class="pa-4 pt-0 ga-2">
        <v-btn variant="text" @click="router.push('/')">Cancel</v-btn>
        <v-spacer />
        <v-btn color="secondary" variant="elevated" prepend-icon="mdi-plus" @click="submit">
          Add Item
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useInventoryStore, CATEGORIES } from '../stores/inventory'

const route = useRoute()
const router = useRouter()
const store = useInventoryStore()
const formRef = ref(null)

const prefillBarcode = computed(() =>
  route.params.barcode ? decodeURIComponent(route.params.barcode) : ''
)

const form = ref({ name: '', category: '', stock: 0, lowStock: 0, price: 0, barcode: '' })

onMounted(() => {
  if (prefillBarcode.value) form.value.barcode = prefillBarcode.value
})

async function submit() {
  const { valid } = await formRef.value.validate()
  if (!valid) return
  const newItem = store.addItem(form.value)
  router.push('/item/' + newItem.id)
}
</script>
