import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '../supabase'
import { useAuthStore } from './auth'

export const CATEGORIES = ['Walmart', 'City Market', 'Shamrock', 'Sams Club', 'Delatorre']

function mapRow(row) {
  return {
    id: row.id,
    barcode: row.barcode || '',
    name: row.name,
    stock: row.stock,
    lowStock: row.low_stock,
    category: row.category,
    price: Number(row.price) || 0,
    priceHistory: row.price_history || [],
  }
}

export const useInventoryStore = defineStore('inventory', () => {
  const items = ref([])
  const loading = ref(false)
  const error = ref(null)

  const lowStockItems = computed(() =>
    items.value.filter(i => i.stock <= i.lowStock)
  )

  function getByBarcode(barcode) {
    return items.value.find(i => i.barcode === barcode) || null
  }

  function getById(id) {
    return items.value.find(i => i.id === id) || null
  }

  async function fetchItems() {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('inventory_items')
        .select('*')
        .order('created_at', { ascending: true })
      if (err) throw err
      items.value = data.map(mapRow)
    } catch (e) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  async function addItem(item) {
    const authStore = useAuthStore()
    const price = Number(item.price) || 0
    const priceHistory = price > 0
      ? [{ price, date: new Date().toISOString(), note: 'Initial price' }]
      : []

    const { data, error: err } = await supabase
      .from('inventory_items')
      .insert({
        user_id: authStore.user.id,
        barcode: item.barcode || '',
        name: item.name,
        stock: Number(item.stock) || 0,
        low_stock: Number(item.lowStock) || 0,
        category: item.category,
        price,
        price_history: priceHistory,
      })
      .select()
      .single()
    if (err) throw err
    const newItem = mapRow(data)
    items.value.push(newItem)
    return newItem
  }

  async function updateStock(id, delta) {
    const item = items.value.find(i => i.id === id)
    if (!item) return
    const prev = item.stock
    const newStock = Math.max(0, item.stock + delta)
    item.stock = newStock // optimistic
    const { error: err } = await supabase
      .from('inventory_items')
      .update({ stock: newStock })
      .eq('id', id)
    if (err) { item.stock = prev; throw err }
  }

  async function setStock(id, value) {
    const item = items.value.find(i => i.id === id)
    if (!item) return
    const prev = item.stock
    const newStock = Math.max(0, Number(value))
    item.stock = newStock // optimistic
    const { error: err } = await supabase
      .from('inventory_items')
      .update({ stock: newStock })
      .eq('id', id)
    if (err) { item.stock = prev; throw err }
  }

  async function updateItem(id, fields) {
    const item = items.value.find(i => i.id === id)
    if (!item) return
    const updates = {
      name: fields.name ?? item.name,
      stock: fields.stock !== undefined ? Math.max(0, Number(fields.stock)) : item.stock,
      low_stock: fields.lowStock !== undefined ? Math.max(0, Number(fields.lowStock)) : item.lowStock,
      category: fields.category ?? item.category,
      barcode: fields.barcode ?? item.barcode,
    }
    const { error: err } = await supabase
      .from('inventory_items')
      .update(updates)
      .eq('id', id)
    if (err) throw err
    Object.assign(item, {
      name: updates.name,
      stock: updates.stock,
      lowStock: updates.low_stock,
      category: updates.category,
      barcode: updates.barcode,
    })
  }

  async function updatePrice(id, newPrice, note = '') {
    const item = items.value.find(i => i.id === id)
    if (!item) return
    const price = Math.max(0, Number(newPrice))
    const newHistory = [
      { price, date: new Date().toISOString(), note: note.trim() },
      ...(item.priceHistory || []),
    ]
    const { error: err } = await supabase
      .from('inventory_items')
      .update({ price, price_history: newHistory })
      .eq('id', id)
    if (err) throw err
    item.price = price
    item.priceHistory = newHistory
  }

  async function removeItem(id) {
    const { error: err } = await supabase
      .from('inventory_items')
      .delete()
      .eq('id', id)
    if (err) throw err
    items.value = items.value.filter(i => i.id !== id)
  }

  return {
    items, loading, error,
    lowStockItems,
    getByBarcode, getById,
    fetchItems, addItem,
    updateStock, setStock, updateItem, updatePrice, removeItem,
  }
})
