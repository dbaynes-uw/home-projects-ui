import test from 'node:test'
import assert from 'node:assert/strict'
import { applyCollectionCoinDefaults, coinCollectionAssignment, coinSubgroupKey, getCollectionCoinDefaults, getCollectionCoinDefaultsById, getCoinCollectionNames, getCoinFieldValues, getCoinGrades, getCoinNames, groupCoinsByCollection, groupCoinsByYearAndMint, isValidCoinQuantity, parseCoinCollectionLinks, toggleCoinGroup } from '../src/utils/coinGroups.js'

test('groups coins by named collection without losing individual coins', () => {
  const coins = [
    { id: 1, name: 'Wheat penny', collection_name: 'Wheat Pennies' },
    { id: 2, name: 'Lincoln cent', collection_name: 'Wheat Pennies' },
    { id: 3, name: 'Buffalo nickel', collection_name: 'Nickels' },
  ]

  const groups = groupCoinsByCollection(coins)

  assert.deepEqual(groups.map(group => group.name), ['Nickels', 'Wheat Pennies'])
  assert.deepEqual(groups[1].coins.map(coin => coin.id), [1, 2])
  assert.equal(coins.length, 3)
})

test('shows empty collections and groups coins by collection ID', () => {
  const collections = [{ id: 1, name: 'Renamed' }, { id: 2, name: 'Empty' }]
  const coins = [{ id: 11, coin_collection_id: 1, collection_name: 'Old Name' }, { id: 12, coin_collection_id: null }]
  const groups = groupCoinsByCollection(coins, collections)
  assert.deepEqual(groups.map(group => [group.name, group.coins.length]), [['Empty', 0], ['Renamed', 1], ['Ungrouped', 1]])
  assert.equal(groups[1].key, 'collection:1')
  assert.deepEqual(groupCoinsByCollection([], collections, 'empty').map(group => group.name), ['Empty'])
  assert.deepEqual(groupCoinsByCollection([], collections, 'no match'), [])
  assert.deepEqual(getCollectionCoinDefaultsById([{ coin_collection_id: 1, name: 'Penny' }, { coin_collection_id: 2, name: 'Dime' }], '1'), { name: 'Penny' })
  assert.deepEqual(getCollectionCoinDefaultsById(coins, null), {})
})

test('parses collection reference links and rejects unsafe URLs', () => {
  assert.deepEqual(parseCoinCollectionLinks(' https://example.com/a \n\nhttp://example.org '), { links: ['https://example.com/a', 'http://example.org'], error: null })
  assert.deepEqual(parseCoinCollectionLinks(''), { links: [], error: null })
  assert.ok(parseCoinCollectionLinks('javascript:alert(1)').error)
  assert.ok(parseCoinCollectionLinks('not a link').error)
  assert.ok(parseCoinCollectionLinks(null).error)
})

test('coin assignment uses an ID, a new name, or null without mixing them', () => {
  assert.deepEqual(coinCollectionAssignment('existing:42', 'Stale name'), { coin_collection_id: '42' })
  assert.deepEqual(coinCollectionAssignment('', 'Stale name'), { coin_collection_id: null })
  assert.deepEqual(coinCollectionAssignment('__create_new_collection__', '  New name  '), { collection_name: 'New name' })
})

test('groups coins by year and mint within each collection', () => {
  const coins = [
    { id: 1, year: 1951, mint_mark: ' D ' },
    { id: 2, year: 1951, mint_mark: 'd' },
    { id: 3, year: 1951, mint_mark: 'S' },
    { id: 4, year: 1952, mint_mark: 'D' },
  ]
  const groups = groupCoinsByYearAndMint(coins)
  assert.deepEqual(groups.map(group => group.coins.map(coin => coin.id)), [[1, 2], [3], [4]])
  assert.deepEqual(groups.map(group => [group.year, group.mintMark]), [['1951', 'D'], ['1951', 'S'], ['1952', 'D']])
  assert.deepEqual(coins.map(coin => coin.id), [1, 2, 3, 4])
})

test('keeps unspecified year and mint distinct from recorded values', () => {
  const groups = groupCoinsByYearAndMint([
    { id: 1, year: null, mint_mark: '' },
    { id: 2, mint_mark: null },
    { id: 3, year: 1951, mint_mark: null },
    { id: 4, year: 1951, mint_mark: 'P' },
  ])
  assert.deepEqual(groups.map(group => group.coins.map(coin => coin.id)), [[4], [3], [1, 2]])
  assert.equal(groups[2].year, 'Year not recorded')
  assert.equal(groups[2].mintMark, 'Mint mark not recorded')
  assert.deepEqual(groupCoinsByYearAndMint([]), [])
})

test('orders year and mint subgroups chronologically with missing years last', () => {
  const coins = [
    { id: 1, year: 2001, mint_mark: 'S' },
    { id: 2, year: null, mint_mark: null },
    { id: 3, year: 1909, mint_mark: 'S' },
    { id: 4, year: 1909, mint_mark: 'D' },
    { id: 5, year: 1909, mint_mark: null },
    { id: 6, year: 2001, mint_mark: 's' },
  ]
  const ascending = groupCoinsByYearAndMint(coins)
  assert.deepEqual(ascending.map(group => group.coins.map(coin => coin.id)), [[4], [3], [5], [1, 6], [2]])
  const descending = groupCoinsByYearAndMint(coins, 'desc')
  assert.deepEqual(descending.map(group => group.coins.map(coin => coin.id)), [[1, 6], [4], [3], [5], [2]])
  assert.deepEqual(coins.map(coin => coin.id), [1, 2, 3, 4, 5, 6])
})

test('normalizes group-name whitespace and case and puts ungrouped coins last', () => {
  const groups = groupCoinsByCollection([
    { id: 1, collection_name: '  wheat pennies ' },
    { id: 2, collection_name: 'WHEAT PENNIES' },
    { id: 3, collection_name: '   ' },
  ])

  assert.deepEqual(groups.map(group => group.name), ['wheat pennies', 'Ungrouped'])
  assert.deepEqual(groups[0].coins.map(coin => coin.id), [1, 2])
  assert.deepEqual(groups[1].coins.map(coin => coin.id), [3])
})

test('returns no groups for an empty collection', () => {
  assert.deepEqual(groupCoinsByCollection([]), [])
})

test('quantity permits only whole numbers between 1 and 100', () => {
  for (const value of ['1', '50', '100', 3]) assert.equal(isValidCoinQuantity(value), true)
  for (const value of ['', null, '0', '-1', '101', '1.5', '1e2', ' 3 ', '1000']) assert.equal(isValidCoinQuantity(value), false)
})

test('provides unique collection dropdown options, ignoring case and whitespace', () => {
  assert.deepEqual(getCoinCollectionNames([
    { collection_name: ' Wheat Pennies ' },
    { collection_name: 'wheat pennies' },
    { collection_name: 'Liberty Nickels' },
    { collection_name: '' },
    { collection_name: null },
  ]), ['Liberty Nickels', 'Wheat Pennies'])
})

test('provides alphabetized unique coin names without changing stored names', () => {
  const coins = [
    { name: ' Wheat Penny ' },
    { name: 'wheat penny' },
    { name: 'Morgan Dollar' },
    { name: '' },
    { name: null },
    {},
  ]
  assert.deepEqual(getCoinNames(coins), ['Morgan Dollar', 'Wheat Penny'])
  assert.equal(coins[0].name, ' Wheat Penny ')
  assert.deepEqual(getCoinNames([]), [])
})

test('provides distinct denomination and grade choices from existing coins', () => {
  const coins = [
    { denomination: ' One Dollar ', grade: 'MS-65' },
    { denomination: 'one dollar', grade: 'ms-65' },
    { denomination: '25 cents', grade: 'AU-50' },
    { denomination: null, grade: '' },
    {},
  ]
  assert.deepEqual(getCoinFieldValues(coins, 'denomination'), ['25 cents', 'One Dollar'])
  assert.deepEqual(getCoinFieldValues(coins, 'grade'), ['AU-50', 'MS-65'])
  assert.deepEqual(getCoinFieldValues([], 'grade'), [])
  assert.equal(coins[0].denomination, ' One Dollar ')
})

test('lists standard coin grades first and other grades alphabetically', () => {
  const coins = [{ grade: 'MS-65' }, { grade: ' good ' }, { grade: 'AU-50' }, { grade: 'GOOD' }, { grade: null }]
  assert.deepEqual(getCoinGrades(coins, 'Very Fine'), ['Poor', 'Good', 'Fine', 'Extremely Fine', 'AU-50', 'MS-65', 'Very Fine'])
  assert.deepEqual(getCoinGrades([]), ['Poor', 'Good', 'Fine', 'Extremely Fine'])
  assert.equal(coins[1].grade, ' good ')
})

test('provides distinct composition choices from existing coins', () => {
  const coins = [
    { composition: ' 90% Silver ' },
    { composition: '90% silver' },
    { composition: 'Copper' },
    { composition: null },
    {},
  ]
  assert.deepEqual(getCoinFieldValues(coins, 'composition'), ['90% Silver', 'Copper'])
  assert.equal(coins[0].composition, ' 90% Silver ')
  assert.deepEqual(getCoinFieldValues([], 'composition'), [])
})

test('expands and collapses groups independently without mutating previous state', () => {
  const initial = new Set()
  const first = toggleCoinGroup(initial, 'named:wheat pennies')
  const both = toggleCoinGroup(first, 'ungrouped')
  const last = toggleCoinGroup(both, 'named:wheat pennies')

  assert.equal(initial.size, 0)
  assert.deepEqual([...first], ['named:wheat pennies'])
  assert.deepEqual([...both], ['named:wheat pennies', 'ungrouped'])
  assert.deepEqual([...last], ['ungrouped'])
})

test('year and mint subgroup expansion is scoped to its collection', () => {
  const yearMint = groupCoinsByYearAndMint([{ year: 1951, mint_mark: 'D' }])[0].key
  const wheat = coinSubgroupKey('named:wheat', yearMint)
  const nickels = coinSubgroupKey('named:nickels', yearMint)
  const expanded = toggleCoinGroup(new Set(), wheat)
  assert.notEqual(wheat, nickels)
  assert.equal(expanded.has(wheat), true)
  assert.equal(expanded.has(nickels), false)
  assert.equal(toggleCoinGroup(expanded, wheat).has(wheat), false)
})

test('keeps a collection named ungrouped separate from unassigned coins', () => {
  const groups = groupCoinsByCollection([
    { id: 1, collection_name: 'ungrouped' },
    { id: 2, collection_name: null },
  ])
  assert.equal(new Set(groups.map(group => group.key)).size, 2)
  assert.deepEqual(groups.map(group => group.coins[0].id), [1, 2])
})

test('prefills only consistent nonblank details from the chosen collection', () => {
  const coins = [
    { collection_name: ' Wheat ', name: 'Penny', denomination: 'One cent', composition: 'Copper' },
    { collection_name: 'wheat', name: 'penny', denomination: 'one cent', composition: 'Steel' },
    { collection_name: 'Wheat', name: 'PENNY', denomination: null },
    { collection_name: 'Other', name: 'Dime', denomination: 'Ten cents', composition: 'Silver' },
  ]
  assert.deepEqual(getCollectionCoinDefaults(coins, 'WHEAT'), { name: 'Penny', denomination: 'One cent' })
  assert.deepEqual(getCollectionCoinDefaults(coins, ''), {})
  assert.deepEqual(getCollectionCoinDefaults(coins, 'missing'), {})
})

test('updates previous automatic values but preserves manually entered values', () => {
  const initial = { name: '', denomination: '', composition: 'My alloy', grade: 'MS-65' }
  const first = applyCollectionCoinDefaults(initial, {}, { name: 'Penny', denomination: 'One cent', composition: 'Copper' })
  assert.deepEqual(first.values, { name: 'Penny', denomination: 'One cent', composition: 'My alloy', grade: 'MS-65' })
  const next = applyCollectionCoinDefaults({ ...first.values, name: 'Custom' }, first.applied, { name: 'Dime', composition: 'Silver' })
  assert.deepEqual(next.values, { name: 'Custom', denomination: '', composition: 'My alloy', grade: 'MS-65' })
  assert.deepEqual(next.applied, {})
  assert.equal(initial.name, '')
})
