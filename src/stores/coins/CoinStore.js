import { defineStore } from 'pinia'
import CoinService from '@/services/CoinService.js'

export const useCoinStore = defineStore('coins', {
  state: () => ({
    coins: [],
    loading: false,
    error: null,
  }),

  getters: {
    allCoins: state => state.coins,
    isLoading: state => state.loading,
    totalEstimatedValue: state => state.coins.reduce(
      (total, coin) => total + (Number(coin.estimated_value) || 0), 0
    ),
  },

  actions: {
    async fetchCoins() {
      this.loading = true
      this.error = null
      try {
        const { data } = await CoinService.getCoins()
        this.coins = data
        return data
      } catch (error) {
        this.error = error.response?.data?.errors?.join(', ') || error.message || 'Unable to load coins.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async fetchCoin(id) {
      const cached = this.coins.find(coin => String(coin.id) === String(id))
      if (cached) return cached

      this.loading = true
      this.error = null
      try {
        const { data } = await CoinService.getCoin(id)
        return data
      } catch (error) {
        this.error = error.response?.data?.errors?.join(', ') || error.message || 'Unable to load this coin.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async createCoin(coin) {
      this.loading = true
      this.error = null
      try {
        const { data } = await CoinService.createCoin(coin)
        this.coins.unshift(data)
        return data
      } catch (error) {
        this.error = error.response?.data?.errors?.join(', ') || error.message || 'Unable to save this coin.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async createCoins(coin, quantity) {
      this.loading = true
      this.error = null
      try {
        const { data } = await CoinService.createCoins(coin, quantity)
        this.coins.unshift(...data)
        return data
      } catch (error) {
        this.error = error.response?.data?.errors?.join(', ') || error.message || 'Unable to save these coins.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async updateCoin(coin) {
      this.loading = true
      this.error = null
      try {
        const { data } = await CoinService.updateCoin(coin)
        const index = this.coins.findIndex(item => String(item.id) === String(data.id))
        if (index >= 0) this.coins[index] = data
        return data
      } catch (error) {
        this.error = error.response?.data?.errors?.join(', ') || error.message || 'Unable to update this coin.'
        throw error
      } finally {
        this.loading = false
      }
    },

    async deleteCoin(id) {
      this.loading = true
      this.error = null
      try {
        await CoinService.deleteCoin(id)
        this.coins = this.coins.filter(coin => String(coin.id) !== String(id))
      } catch (error) {
        this.error = error.response?.data?.errors?.join(', ') || error.message || 'Unable to delete this coin.'
        throw error
      } finally {
        this.loading = false
      }
    },
  },
})
