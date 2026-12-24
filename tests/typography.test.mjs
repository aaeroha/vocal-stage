import test from 'node:test'
import assert from 'node:assert/strict'
import {russianText} from '../src/typography.js'

test('Russian short words and number groups stay together across line breaks',()=>{
  const phrase='В студии и онлайн — для детей от 6 лет'
  const result=russianText(phrase)
  assert.equal(result,'В\u00a0студии и\u00a0онлайн\u00a0— для\u00a0детей от\u00a06\u00a0лет')
  assert.equal(russianText(result),result)
})

test('Russian typography preserves explicit breaks, phone numbers and URLs',()=>{
  const text='Телефон +7 (919) 835-29-07\nhttps://example.org/a/b'
  assert.equal(russianText(text),text)
})

test('Place names and short particles do not break across lines',()=>{
  assert.equal(russianText('Можно ли? Новая Москва'), 'Можно\u00a0ли? Новая\u00a0Москва')
})
