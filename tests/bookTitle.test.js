const test = require('node:test')
const assert = require('node:assert/strict')
const loadModule = require('./loadModule')

const { shortTitle } = loadModule('utils/bookTitle.js')

test('drops a trailing (Unabridged) and nothing else', () => {
  assert.equal(shortTitle('Horus Rising (Unabridged)'), 'Horus Rising')
  assert.equal(shortTitle('Legion [unabridged] '), 'Legion')
  assert.equal(shortTitle('The Unabridged Journals'), 'The Unabridged Journals')
  assert.equal(shortTitle('(Unabridged)'), '(Unabridged)')
  assert.equal(shortTitle(null), '')
})
