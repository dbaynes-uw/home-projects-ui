import api from './api'

const resourceUrl = '/coin_collections'

export default {
  getCollections() { return api.get(resourceUrl) },
  createCollection(collection) { return api.post(resourceUrl, { coin_collection: collection }) },
  updateCollection(id, collection) { return api.patch(`${resourceUrl}/${id}`, { coin_collection: collection }) },
  deleteCollection(id) { return api.delete(`${resourceUrl}/${id}`) },
}
