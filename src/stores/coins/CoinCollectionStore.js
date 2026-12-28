import { defineStore } from 'pinia'
import CoinCollectionService from '@/services/CoinCollectionService.js'

export const useCoinCollectionStore = defineStore('coinCollections', {
  state: () => ({ collections: [], loading: false }),
  actions: {
    async fetchCollections() {
      this.loading = true
      try {
        const { data } = await CoinCollectionService.getCollections()
        this.collections = data
        return data
      } finally {
        this.loading = false
      }
    },
    async createCollection(collection) {
      const { data } = await CoinCollectionService.createCollection(collection)
      this.collections.push(data)
      return data
    },
    async updateCollection(id, collection) {
      const { data } = await CoinCollectionService.updateCollection(id, collection)
      const index = this.collections.findIndex(item => String(item.id) === String(id))
      if (index >= 0) this.collections[index] = data
      return data
    },
    async deleteCollection(id) {
      await CoinCollectionService.deleteCollection(id)
      this.collections = this.collections.filter(item => String(item.id) !== String(id))
    },
  },
})
