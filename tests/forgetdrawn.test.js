// Only the world the player is in stays loaded: what a place leaves behind when it is left (src/story/main.js, build)
import { expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { forgetDrawn } from '../src/world/material.js'
import RenderObjects from 'three/src/renderers/common/RenderObjects.js'
import RenderLists from 'three/src/renderers/common/RenderLists.js'

test('forgetDrawn lets go of every mesh the renderer has drawn', () => {
  // (three's own classes, so that a new version of three that keeps them elsewhere is noticed)
  const objects = new RenderObjects(), lists = new RenderLists()
  let gone = 0
  for (let i = 0; i < 3; i++) objects._renderObjects.add({ dispose() { gone++ } })
  const key = [{}, {}, { getNode: () => null }], list = lists.get(...key)
  forgetDrawn({ _objects: objects, _renderLists: lists })
  expect(gone).toBe(3)
  expect(objects._renderObjects.size).toBe(0)
  expect(lists.get(...key)).not.toBe(list)
})

test('forgetDrawn does nothing before the renderer has drawn', () => {
  expect(() => forgetDrawn({ _objects: null, _renderLists: null })).not.toThrow()
})

test('three still keeps its records where forgetDrawn looks for them', () => {
  const src = readFileSync('node_modules/three/src/renderers/common/Renderer.js', 'utf8')
  expect(src).toContain('this._objects = new RenderObjects(')
  expect(src).toContain('this._renderLists = new RenderLists(')
})

test('The roads of the view carry their length as a plain value, not a getter that keeps a former world', () => {
  for (const f of readdirSync('src/assets/vista').filter(f => f.endsWith('.js')))
    expect([f, /\bget \w+\(\) \{/.test(readFileSync(`src/assets/vista/${f}`, 'utf8'))]).toEqual([f, false])
})
