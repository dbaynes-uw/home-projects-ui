export function groupCoinsByCollection(coins = []) {
  const groups = new Map()
  const ungrouped = []

  for (const coin of coins) {
    const collectionName = String(coin.collection_name ?? '').trim()
    if (!collectionName) {
      ungrouped.push(coin)
      continue
    }

    const key = `named:${collectionName.toLocaleLowerCase()}`
    if (!groups.has(key)) groups.set(key, { key, name: collectionName, coins: [] })
    groups.get(key).coins.push(coin)
  }

  const namedGroups = [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  )

  if (ungrouped.length) {
    namedGroups.push({ key: 'ungrouped', name: 'Ungrouped', coins: ungrouped })
  }

  return namedGroups
}

export function toggleCoinGroup(expandedGroups, key) {
  const next = new Set(expandedGroups)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  return next
}

export function coinSubgroupKey(collectionKey, subgroupKey) {
  return JSON.stringify([collectionKey, subgroupKey])
}

export function isValidCoinQuantity(quantity) {
  return /^[0-9]{1,3}$/.test(String(quantity ?? '')) && Number(quantity) >= 1 && Number(quantity) <= 100
}

export function groupCoinsByYearAndMint(coins = [], direction = 'asc') {
  const groups = new Map()
  for (const coin of coins) {
    const year = String(coin.year ?? '').trim()
    const mintMark = String(coin.mint_mark ?? '').trim()
    const key = JSON.stringify([year, mintMark.toLocaleLowerCase()])
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        year: year || 'Year not recorded',
        mintMark: mintMark || 'Mint mark not recorded',
        coins: [],
      })
    }
    groups.get(key).coins.push(coin)
  }
  return [...groups.values()].sort((a, b) => {
    const [yearA, mintA] = JSON.parse(a.key)
    const [yearB, mintB] = JSON.parse(b.key)
    if (!yearA || !yearB) {
      if (yearA !== yearB) return yearA ? -1 : 1
    } else {
      const byYear = Number(yearA) - Number(yearB)
      if (byYear) return direction === 'desc' ? -byYear : byYear
    }
    if (!mintA || !mintB) return mintA ? -1 : mintB ? 1 : 0
    return mintA.localeCompare(mintB, undefined, { sensitivity: 'base' })
  })
}

export function getCoinCollectionNames(coins = []) {
  const namesByKey = new Map()
  for (const coin of coins) {
    const name = String(coin.collection_name ?? '').trim()
    if (!name) continue
    const key = name.toLocaleLowerCase()
    if (!namesByKey.has(key)) namesByKey.set(key, name)
  }
  return [...namesByKey.values()].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  )
}

export function getCoinNames(coins = []) {
  return getCoinFieldValues(coins, 'name')
}

export function getCoinGrades(coins = [], currentGrade = '') {
  const standardGrades = ['Poor', 'Good', 'Fine', 'Extremely Fine']
  const standardKeys = new Set(standardGrades.map(grade => grade.toLocaleLowerCase()))
  const values = getCoinFieldValues([...coins, { grade: currentGrade }], 'grade')
  return [...standardGrades, ...values.filter(grade => !standardKeys.has(grade.toLocaleLowerCase()))]
}

export function getCoinFieldValues(coins = [], field) {
  const namesByKey = new Map()
  for (const coin of coins) {
    const name = String(coin[field] ?? '').trim()
    if (!name) continue
    const key = name.toLocaleLowerCase()
    if (!namesByKey.has(key)) namesByKey.set(key, name)
  }
  return [...namesByKey.values()].sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  )
}

export function getCollectionCoinDefaults(coins, collectionName) {
  const key = String(collectionName ?? '').trim().toLocaleLowerCase()
  if (!key) return {}
  const matches = coins.filter(coin =>
    String(coin.collection_name ?? '').trim().toLocaleLowerCase() === key
  )
  const defaults = {}
  for (const field of ['name', 'denomination', 'composition']) {
    const values = getCoinFieldValues(matches, field)
    if (values.length === 1) defaults[field] = values[0]
  }
  return defaults
}

export function applyCollectionCoinDefaults(currentValues, previousDefaults, nextDefaults) {
  const values = { ...currentValues }
  const applied = {}
  for (const field of ['name', 'denomination', 'composition']) {
    const current = String(values[field] ?? '')
    const wasAutomatic = previousDefaults[field] !== undefined && current === previousDefaults[field]
    if (!current.trim() || wasAutomatic) {
      values[field] = nextDefaults[field] ?? ''
      if (nextDefaults[field] !== undefined) applied[field] = nextDefaults[field]
    }
  }
  return { values, applied }
}
