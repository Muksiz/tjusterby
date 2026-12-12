// The roads' snow texture reaches the GPU each time it changes (winter.js buildWinter's renderer): three refreshes a
// static mesh's textures only when something else about it changes, so without this the levels ran ahead of the
// texture on the GPU and the roads cleared or filled as the camera moved
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildWinter } from '../src/world/winter.js'
import { standardMat } from '../src/world/material.js'

test('each new road snow texture is sent to the GPU with its level', () => {
  const sent = []
  const renderer = { initTexture: t => sent.push(t.version) }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), standardMat())
  const w = buildWinter(new THREE.Scene(), { water, boats: [], quality: 'low', reduce: true, roads: true, renderer })
  w.set(true, true)
  const field = w.roadSnow
  for (let i = 0; i < 40; i++) {
    if (i === 10) field.clear?.(1)
    w.update(.1, new THREE.PerspectiveCamera(), 100, 1, 0)
  }
  // (one upload a quarter second at most, and each a newer texture than the last)
  expect(sent.length).toBeGreaterThan(0)
  for (let i = 1; i < sent.length; i++) expect(sent[i]).toBeGreaterThan(sent[i - 1])
})
