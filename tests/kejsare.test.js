// The emperor's statue (p_kejsare): the purchase's rule, its story in Borgåbladet, where it stands, and its model.
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { fresh, project, visibleProjects, PROJECTS } from '../src/game.js'
import { freshPaper, note, publish } from '../src/paper.js'
import { buildLand, MAIN, SITES } from '../src/world/land.js'
import { BORGA } from '../src/data.js'
import { inPoly } from '../src/world/geo.js'
import { kejsare } from '../src/assets/buildings/kejsare.js'

const P = PROJECTS.find(p => p.id === 'p_kejsare')

describe('the emperor statue rule', () => {
  test('a joke the simulator skips, offered once a million has been earned', () => {
    expect(P.useless).toBe(true)
    const S = fresh()
    S.earned = 999999
    expect(visibleProjects(S).some(p => p.id === 'p_kejsare')).toBe(false)
    S.earned = 1e6
    expect(visibleProjects(S).some(p => p.id === 'p_kejsare')).toBe(true)
  })

  test('buying it costs its price, calms Borgåbladet and angers the village', () => {
    const S = fresh()
    S.earned = 1e6; S.money = P.m - 1; S.susp = 50
    expect(project(S, 'p_kejsare')).toBe(false)
    S.money = P.m
    expect(project(S, 'p_kejsare')).toBe(true)
    expect(S.money).toBe(0)
    expect(S.susp).toBe(20)
    expect(S.ang).toBeGreaterThan(0)
    expect(visibleProjects(S).some(p => p.id === 'p_kejsare')).toBe(false)
    expect(project(S, 'p_kejsare')).toBe(false) // only once
  })

  test('after the election the council applauds instead', () => {
    const S = fresh()
    S.council = true; S.cm = S.cm.map(() => 40); S.money = P.m; S.earned = 1e6
    project(S, 'p_kejsare')
    for (const m of S.cm) expect(m).not.toBe(40)
  })

  test('Borgåbladet prints its story', () => {
    const paper = freshPaper()
    note(paper, 'proj', 'p_kejsare')
    const ed = publish(fresh(), paper)
    expect(JSON.stringify(ed)).toContain('Kejsaren')
  })
})

describe('where the emperor stands', () => {
  const L = buildLand(MAIN)
  test('on dry land in Borgå old town, clear of roads, river and rail, and kept free of houses', () => {
    const [x, z] = SITES.kejsare
    expect(inPoly(x, z, BORGA)).toBe(true)
    expect(L.isWater(x, z)).toBe(false)
    expect(L.roadD(x, z)).toBeGreaterThan(6)
    expect(L.riverD(x, z)).toBeGreaterThan(14)
    expect(L.railD(x, z)).toBeGreaterThan(14)
    expect(L.nearSite(x, z)).toBe(true)
    expect(Math.hypot(x - SITES.cathedral[0], z - SITES.cathedral[1])).toBeLessThan(25)
  })
})

describe('the emperor model', () => {
  test('stands on the ground at the origin, a statue on its plinth', () => {
    const b = new THREE.Box3().setFromObject(kejsare().group)
    expect(b.min.y).toBeGreaterThanOrEqual(-.01)
    expect(b.max.y).toBeGreaterThan(9)
    expect(b.max.y).toBeLessThan(14)
    expect(Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z)).toBeLessThan(4)
  })
})
