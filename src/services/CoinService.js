import api from './api'

const resourceUrl = '/coins'

export default {
  getCoins() {
    return api.get(resourceUrl)
  },
  getCoin(id) {
    return api.get(`${resourceUrl}/${id}`)
  },
  createCoin(coin) {
    return api.post(resourceUrl, { coin })
  },
  createCoins(coin, quantity) {
    return api.post(`${resourceUrl}/batch_create`, { coin, quantity })
  },
  updateCoin(coin) {
    return api.put(`${resourceUrl}/${coin.id}`, { coin })
  },
  deleteCoin(id) {
    return api.delete(`${resourceUrl}/${id}`)
  },
}
