import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { whiteBlueWhite } from '../src/novostroyekPlan.js'

const files = readdirSync('src').filter(name => name.endsWith('.js')).map(name => [name, readFileSync('src/' + name, 'utf8')])

test('no Ozon or state company names are painted on the town', () => {
  const banned = /ozon|озон|(?<![а-яё])ржд(?![а-яё])|\brzd\b|(?<![а-яё])мчс(?![а-яё])|единая росси|газпром|роснефт|сбербанк|ростех|госуслуг/i
  for (const [name, text] of files) {
    const found = text.split('\n').findIndex(line => banned.test(line))
    assert.equal(found, -1, `${name}:${found + 1}`)
  }
})

test('the only Russian flag is white, blue and white', () => {
  assert.equal(whiteBlueWhite.length, 3)
  const [top, middle, bottom] = whiteBlueWhite
  assert.ok(top === 0xffffff && bottom === top)
  assert.ok((middle & 255) > 180 && middle >> 16 < 40, middle.toString(16))
  // Stripe colours of the state flag and its common variants.
  for (const [name, text] of files) assert.doesNotMatch(text, /(#|0x)(0039a6|0033a0|d52b1e|da291c|1c3578|e4181c)/i, name)
})
