import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HOME_VIDEO } from '../src/features/zoo/home-video.ts'

test('video del Home: identificador, título y URLs coherentes del canal institucional', () => {
  assert.match(HOME_VIDEO.id, /^[\w-]{11}$/)
  assert.equal(HOME_VIDEO.watchUrl, `https://www.youtube.com/watch?v=${HOME_VIDEO.id}`)
  assert.equal(HOME_VIDEO.embedUrl, `https://www.youtube-nocookie.com/embed/${HOME_VIDEO.id}`)
  assert.ok(HOME_VIDEO.thumbnailUrl.includes(`/vi/${HOME_VIDEO.id}/`))
  assert.ok(HOME_VIDEO.title.trim().length > 10)
  assert.ok(HOME_VIDEO.channel.includes('Universidad Nacional de San Cristóbal de Huamanga'))
})
