// Headless WebGPU + TSL verification tests:
// - WorldStandardMaterial identity, clone/copy safety with UniformNodes, and cache key composition
// - Real WGSL (WebGPU) and GLSL (WebGL 2 fallback) compilation of every TSL shader pipeline in src/
// - Projection depth guard inViewZ() across WebGL, WebGPU, and WebGPU reversedDepthBuffer
// - Tanker ClippingGroup setup, refinery flareFlame TSL nodes, and zero legacy WebGL/GLSL leaks in src/
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three/webgpu'
import { uniform, renderGroup, instancedBufferAttribute, vec3 } from 'three/tsl'
import { WorldStandardMaterial, standardMat, inViewZ } from '../src/world/material.js'
import { snowify, roadSnowify, buildWinter, snowUniforms } from '../src/world/winter.js'
import { buildSnowGlobe } from '../src/world/snowglobe.js'
import { clipUnderLots } from '../src/world/kit.js'
import { waterShader, waterNormals, waterTime, waterSky } from '../src/world/watershader.js'
import { createTerrain } from '../src/world/terrain.js'
import { buildRail } from '../src/world/infra.js'
import { sunGlass, carStreaks, carStreakMat } from '../src/world/glints.js'
import { buildWaterLights } from '../src/world/waterlights.js'
import { createUnseen } from '../src/world/unseen.js'
import { darkness } from '../src/story/regions.js'
import { createForest } from '../src/world/scenery.js'
import { createPlants } from '../src/world/plants.js'
import { createCrops } from '../src/world/crops.js'
import { pressedSlots } from '../src/world/pressed.js'
import { buildParticles } from '../src/world/particles.js'
import { buildSky } from '../src/world/sky.js'
import { rainField, mistField } from '../src/world/precipitation.js'
import { buildTanker } from '../src/world/tanker.js'
import { gravelMaterial, mats } from '../src/world/roadmesh.js'
import { laneMaterial } from '../src/world/lanemesh.js'
import { MAT } from '../src/world/kit.js'
import { mirrorSky } from '../src/world/skymirror.js'
import { ballastMaterial } from '../src/world/ballast.js'
import { detailed } from '../src/world/terrain.js'
import { carMaterials } from '../src/assets/vehicles/playercar.js'
import { bake as bakeRoads } from '../src/world/roads.js'
import { buildVehicles } from '../src/world/vehicles.js'
import { crownMat, chunkTreeMat, breeze } from '../src/assets/nature/tree.js'
import { flareFlame } from '../src/assets/buildings/refinery.js'
import { BOARD, setBoard } from '../src/world/geo.js'
import { amberGlow, beamMat, addBeams, beamPair, beamInstanced } from '../src/assets/vehicles/lights.js'
import { MODELS } from '../src/assets/vehicles/models.js'
import { createBackfire } from '../src/assets/vehicles/backfire.js'
import { sopbil } from '../src/assets/vehicles/rubbishTruck.js'
import { raggCar } from '../src/assets/vehicles/raggare.js'
import { cathedral } from '../src/assets/buildings/cathedral.js'
import { homeMats, homeModel } from '../src/assets/buildings/homes.js'
import { yard } from '../src/assets/buildings/upgrades/yardkit.js'
import { oldPorvooGeos, oldPorvooMats } from '../src/assets/buildings/oldporvoo.js'
import { dataCentre } from '../src/assets/buildings/dataCentre.js'
import { pitch } from '../src/assets/buildings/pitch.js'
import { rink } from '../src/assets/buildings/rink.js'
import { towerModel } from '../src/assets/buildings/tower.js'
import { fort } from '../src/assets/lovisa/fort.js'
import { plant } from '../src/assets/lovisa/plant.js'
import { crane } from '../src/assets/machines/crane.js'
import { sailboat, HULLS } from '../src/assets/nature/sailboat.js'
import { person } from '../src/assets/people/person.js'
import { dieFace } from '../src/assets/tabletop/die.js'
import { rng } from '../src/world/geo.js'
import { createAir } from '../src/assets/oil/air.js'
import { buildVehicleShades } from '../src/assets/oil/day.js'
import { buildFires, buildSmoke, buildSteam } from '../src/assets/oil/glows.js'
import { buildSigns } from '../src/assets/oil/panels.js'
import { lightSteps } from '../src/world/oil/oillight.js'
import { createSurfaces } from '../src/assets/home/surfaces.js'
import { piece } from '../src/assets/home/pieces.js'
import { buildHomeBackyard } from '../src/assets/home/backyard.js'
import { createBathSurfaces } from '../src/assets/bath/surfaces.js'

function stubRenderer(isWebGPU) {
  const cv = document.createElement('canvas')
  cv.width = 800; cv.height = 600; cv.style = {}
  const r = new THREE.WebGPURenderer({ canvas: cv, forceWebGL: !isWebGPU })
  r.backend = {
    isWebGPUBackend: isWebGPU,
    isWebGLBackend: !isWebGPU,
    coordinateSystem: isWebGPU ? THREE.WebGPUCoordinateSystem : THREE.WebGLCoordinateSystem,
    compatibilityMode: false,
    parameters: { reversedDepthBuffer: true },
    getMaxAnisotropy: () => 8,
    hasFeature: () => false,
    get: () => ({}),
    hasCompatibility: () => true,
    utils: {
      getCurrentColorSpace: () => THREE.SRGBColorSpace,
      getTextureSampleData: () => ({ primarySamples: 1, sampleType: 'float' }),
    },
  }
  r._initialized = true
  r._bindings = undefined
  return r
}

function compileShaders(object, isWebGPU, fogNode = null, around = null) {
  const renderer = stubRenderer(isWebGPU)
  const scene = new THREE.Scene()
  scene.add(new THREE.DirectionalLight(0xffffff, 1))
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x5d6b3a, 1))
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 1000)
  const Builder = isWebGPU ? THREE.WGSLNodeBuilder : THREE.GLSLNodeBuilder
  const builder = new Builder(object, renderer)
  builder.camera = camera
  builder.scene = scene
  builder.fogNode = fogNode
  if (around) builder.environmentNode = around
  builder.lightsNode = renderer.lighting.getNode(scene, camera)
  builder.build()
  return { vs: builder.vertexShader || '', fs: builder.fragmentShader || '', builder }
}

describe('WorldStandardMaterial', () => {
  test('is both a MeshStandardMaterial and a NodeMaterial, and clones cleanly with TSL UniformNodes', () => {
    const m = standardMat({ color: 0x336699, roughness: .7, metalness: .1 })
    expect(m).toBeInstanceOf(WorldStandardMaterial)
    expect(m.isMeshStandardMaterial).toBe(true)
    expect(m.isNodeMaterial).toBe(true)
    expect(m.isWorldStandardMaterial).toBe(true)

    const u = uniform(1)
    m.userData.uCustom = u
    snowify(m)

    const cloned = m.clone()
    expect(cloned).toBeInstanceOf(WorldStandardMaterial)
    expect(cloned.fx.snow?.key).toBe('snow2')
    expect(cloned.userData.uCustom).toBe(u)
    expect(cloned.customProgramCacheKey()).toBe(m.customProgramCacheKey())
  })

  test('customProgramCacheKey differentiates every shader feature combination', () => {
    const base = standardMat({ color: 0xffffff })
    const snowOnly = standardMat({ color: 0xffffff }); snowify(snowOnly)
    const lots = standardMat({ color: 0xffffff }); clipUnderLots(lots)
    const both = standardMat({ color: 0xffffff }); snowify(both); clipUnderLots(both)

    const keys = new Set([base, snowOnly, lots, both].map(m => m.customProgramCacheKey()))
    expect(keys.size).toBe(4)
  })
})

test('home colour and relief sample the nearest finish layer even when interpolation undershoots', () => {
  const S = createSurfaces({ size: 16 })
  const wall = new THREE.Mesh(piece(new THREE.BoxGeometry(), 0xffffff, {}, 'plaster'), S.mat())
  for (const gpu of [true, false]) {
    const { fs } = compileShaders(wall, gpu)
    // Both array reads must round before the backend converts the layer to an integer.
    const layer = fs.match(/(\w+)\s*=\s*round\(\s*\w+\.x\s*\)/)?.[1]
    expect(layer).toBeDefined()
    const reads = fs.split('\n').filter(line => /\btexture(?:Sample)?\(.*\b(?:i32|int)\(/.test(line))
    expect(reads).toHaveLength(2)
    for (const read of reads) expect(read).toContain(layer)
  }
  S.dispose()
})

describe('TSL shader compilation to WGSL (WebGPU) and GLSL (WebGL 2 fallback)', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1)
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3))
  geo.setAttribute('aSway', new THREE.BufferAttribute(new Uint16Array(geo.attributes.position.count * 2).fill(1), 2, true))

  for (const isWebGPU of [true, false]) {
    const lang = isWebGPU ? 'WGSL' : 'GLSL'

    test(`compiles the dark over what isn't found, in the fog and in what takes none, to ${lang}`, () => {
      const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 10, 100)
      createUnseen(scene, darkness(['vast']))
      const sample = isWebGPU ? 'textureSample' : 'texture('
      const land = compileShaders(new THREE.Mesh(geo, new THREE.MeshBasicNodeMaterial()), isWebGPU, scene.fogNode)
      expect(land.fs).toContain(sample); expect(land.fs).toContain('smoothstep')
      // (the cars' streaks, and the weather: none of it shines over the black)
      const noFog = () => {
        const winter = new THREE.Scene()
        buildWinter(winter, { water: new THREE.Mesh(geo, standardMat()), boats: [], quality: 'high', reduce: false })
        return [new THREE.InstancedMesh(carStreaks(), carStreakMat(), 1), rainField().drops,
          mistField({ x0: 0, z0: 0, x1: 800, z1: 800 }, () => 2, 1).mesh, winter.children.find(c => c.isSprite)]
      }
      for (const o of noFog()) expect(compileShaders(o, isWebGPU).fs).toContain(sample)
      createUnseen(new THREE.Scene(), null)
      for (const o of noFog()) expect(compileShaders(o, isWebGPU).fs).not.toContain(sample)
    })

    test(`compiles all world, nature, water, particle, sky and refinery TSL pipelines to ${lang}`, () => {
      // 1. Standard + snow (mesh & instanced)
      const mStd = standardMat({ vertexColors: true, roughness: .72 })
      snowify(mStd)
      const stdOut = compileShaders(new THREE.Mesh(geo, mStd), isWebGPU)
      expect(stdOut.vs.length).toBeGreaterThan(200)
      expect(stdOut.fs.length).toBeGreaterThan(200)
      expect(stdOut.fs).not.toContain('not supported')

      if (isWebGPU) {
        // Verify WGSL uses negated dpdy, and evaluates snow after vertexColor
        expect(stdOut.fs).toContain('- dpdy(')
        expect(stdOut.fs.indexOf('DiffuseColor =')).toBeLessThan(stdOut.fs.indexOf('dpdx('))
      }

      const instOut = compileShaders(new THREE.InstancedMesh(geo, mStd, 4), isWebGPU)
      expect(instOut.vs.length).toBeGreaterThan(200)
      expect(instOut.fs.length).toBeGreaterThan(200)

      // 2. Road + clipUnderLots
      const mRoad = standardMat({ color: 0x333333 })
      clipUnderLots(mRoad)
      const roadOut = compileShaders(new THREE.Mesh(geo, mRoad), isWebGPU)
      expect(roadOut.fs).toContain('discard')
      // (and the snow on the road that the ploughs clear: sampled from the board's snow texture)
      const mPaved = standardMat({ color: 0x333333 }); mPaved.userData.noSnow = true
      clipUnderLots(mPaved); roadSnowify(mPaved)
      expect(mPaved.customProgramCacheKey()).toContain('roadsnow')
      // (its lane's cell on each vertex: roadmesh.js snowTag)
      const pavedGeo = geo.clone(); pavedGeo.setAttribute('snowCell', new THREE.BufferAttribute(new Float32Array(pavedGeo.attributes.position.count * 2), 2))
      const pavedOut = compileShaders(new THREE.Mesh(pavedGeo, mPaved), isWebGPU)
      expect(pavedOut.fs.length).toBeGreaterThan(roadOut.fs.length)
      expect(pavedOut.fs).toMatch(/texture|textureSample/)
      expect(pavedOut.vs.length).toBeGreaterThan(roadOut.vs.length)

      // 3. Water
      const depthTex = new THREE.DataTexture(new Uint8Array(16), 4, 4, THREE.RedFormat, THREE.UnsignedByteType)
      const mWater = standardMat({ color: 0x2c86a0, normalMap: waterNormals(), transparent: true, opacity: .87 })
      waterShader(mWater, depthTex, 4, 4, { x0: 0, z0: 0, w: 100, d: 100 })
      const waterOut = compileShaders(new THREE.Mesh(geo, mWater), isWebGPU)
      expect(waterOut.fs.length).toBeGreaterThan(500)

      // (the reflections: on paved roads, window glass, under the cars and the shore lights' streaks)
      const wetOut = compileShaders(new THREE.Mesh(pavedGeo, mPaved), isWebGPU)
      expect(wetOut.fs.length).toBeGreaterThan(500)
      const mGlass = sunGlass(standardMat({ color: 0x3a4b56 }))
      expect(mGlass.customProgramCacheKey()).toContain('sunGlass')
      expect(compileShaders(new THREE.InstancedMesh(geo, mGlass, 4), isWebGPU).fs.length).toBeGreaterThan(500)
      expect(compileShaders(new THREE.InstancedMesh(carStreaks(), carStreakMat(), 4), isWebGPU).fs.length).toBeGreaterThan(100)
      const lamps = buildWaterLights([{ x: 0, y: 0, z: 0, dx: 1, dz: 0, color: 0xffffff, w: 1, len: 10 }], { depth: { tex: depthTex, nx: 4, nz: 4, frame: { x0: 0, z0: 0, w: 100, d: 100 } }, ripples: waterNormals() })
      expect(compileShaders(lamps.mesh, isWebGPU).fs.length).toBeGreaterThan(100)

      // 4. Instanced & chunk trees + snow
      const mTreeInst = crownMat(); snowify(mTreeInst)
      expect(compileShaders(new THREE.InstancedMesh(geo, mTreeInst, 4), isWebGPU).vs.length).toBeGreaterThan(200)
      const mTreeChunk = chunkTreeMat({ sway: true }); snowify(mTreeChunk)
      expect(compileShaders(new THREE.Mesh(geo, mTreeChunk), isWebGPU).vs.length).toBeGreaterThan(200)

      // 5. Terrain detail + snow
      const scT = new THREE.Scene()
      const cv = document.createElement('canvas'); cv.width = cv.height = 16
      const ter = createTerrain(scT, { rect: { x0: 0, x1: 64, z0: 0, z1: 64 }, tex: { image: cv, x0: 0, z0: 0, w: 64, h: 64 }, yAt: () => 0 })
      snowify(ter.material)
      expect(compileShaders(new THREE.Mesh(geo, ter.material), isWebGPU).fs.length).toBeGreaterThan(500)

      // 6. Particles (instanced Sprite + PointsNodeMaterial)
      const scP = new THREE.Scene()
      buildParticles(scP, 32)
      expect(compileShaders(scP.children[0], isWebGPU).fs.length).toBeGreaterThan(100)

      // 7. Winter snowfall, and Snäckviken's snow globe: every material on it
      const scW = new THREE.Scene()
      buildWinter(scW, { water: new THREE.Mesh(geo, standardMat()), boats: [], quality: 'high', reduce: false })
      const flakes = scW.children.find(c => c.isSprite)
      expect(compileShaders(flakes, isWebGPU).fs.length).toBeGreaterThan(100)
      const globe = buildSnowGlobe(new THREE.Scene(), [0, 0])
      const globeMats = new Map()
      globe.group.traverse(o => { if (o.material) { snowify(o.material); globeMats.set(o.material, o) } })
      expect(globeMats.size).toBeGreaterThan(8)
      for (const o of globeMats.values()) expect(compileShaders(o, isWebGPU).fs.length).toBeGreaterThan(100)

      // 8. Sky stars
      const scS = new THREE.Scene()
      const sky = buildSky(scS, { getPixelRatio: () => 2 }, { hemi: new THREE.HemisphereLight(), sun: new THREE.DirectionalLight(), bg: new THREE.Color(), quality: 'high' })
      expect(compileShaders(sky.stars, isWebGPU).fs.length).toBeGreaterThan(100)
      expect(compileShaders(sky.stars.children[0], isWebGPU).vs.length).toBeGreaterThan(200)
      const rain = rainField(), mist = mistField({ x0: 0, z0: 0, x1: 800, z1: 800 }, () => 2, 1)
      // A horizon and overhead sample for each weather layer, plus the moon.
      const dome = compileShaders(sky.dome, isWebGPU).fs
      expect(dome.match(/\btexture(?:Sample)?\s*\(/g)?.length).toBeGreaterThanOrEqual(5)
      for (const o of [rain.drops, mist.mesh]) expect(compileShaders(o, isWebGPU).fs.length).toBeGreaterThan(100)

      // the player's backfire: instanced sprites
      const fire = compileShaders(createBackfire([[0, 0, 0]]).mesh, isWebGPU)
      expect(fire.vs.length).toBeGreaterThan(100)
      expect(fire.fs).toMatch(/texture(?:Sample)?\s*\(/)

      // 9. Refinery flareFlame (MeshBasicNodeMaterial)
      const fl = flareFlame()
      expect(compileShaders(fl.group.children[0], isWebGPU).fs.length).toBeGreaterThan(100)

      // 10. 4-way terrain + infra.js tunnel cut + snow
      const prevBoard = { ...BOARD }
      setBoard({ x0: -200, x1: 200, z0: -200, z1: 200 })
      try {
        const scCut = new THREE.Scene()
        const cvCut = document.createElement('canvas'); cvCut.width = cvCut.height = 16
        const terCut = createTerrain(scCut, { rect: { x0: -200, x1: 200, z0: -200, z1: 200 }, tex: { image: cvCut, x0: -200, z0: -200, w: 400, h: 400 }, yAt: () => 12 })
        const L = {
          height: () => 12,
          roadD: () => 99,
          tunnel: true,
          tunnelAt: (x, z) => ({ s: x + 200, d: Math.abs(z) }),
          tunnelDrop: s => (s > 80 && s < 320 ? 10 : 0),
          inTunnel: s => s > 150 && s < 250,
          railY: (x) => (x + 200 > 80 && x + 200 < 320 ? 2 : 12),
          map: { RAIL: [[-200, 0], [-100, 0], [0, 0], [100, 0], [200, 0]] },
        }
        const rail = buildRail(L, scCut)
        rail.attachTerrain({ material: terCut.material, parent: scCut })
        snowify(terCut.material)
        expect(terCut.material.fx.cut?.key).toMatch(/^cut\d+$/)
        const key4 = terCut.material.customProgramCacheKey()
        expect(key4).toContain('terrain-detail')
        expect(key4).toContain('cut')
        expect(key4).toContain('snow2')
        const cutOut = compileShaders(new THREE.Mesh(geo, terCut.material), isWebGPU)
        expect(cutOut.fs).toContain('discard')
        expect(cutOut.fs).not.toContain('not supported')
      } finally {
        setBoard(prevBoard)
      }

      // 11. Night-cruise cr.glow additive PointsNodeMaterial sprite (sizeAttenuation: true + DynamicDrawUsage)
      const glowPos = new THREE.InstancedBufferAttribute(new Float32Array(12 * 3), 3).setUsage(THREE.DynamicDrawUsage)
      const glowMat = new THREE.PointsNodeMaterial({
        map: amberGlow(), size: 5.5, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1,
      })
      glowMat.positionNode = instancedBufferAttribute(glowPos)
      const glowSprite = new THREE.Sprite(glowMat)
      glowSprite.count = 12
      const glowOut = compileShaders(glowSprite, isWebGPU)
      expect(glowOut.vs.length).toBeGreaterThan(200)
      expect(glowOut.fs.length).toBeGreaterThan(100)
    })

    test(`headlight beams laid on the road: rows per model (uniforms) and per car (instanced attributes) compile to ${lang}`, () => {
      // (a model's beam: the rows' heights and darkness are uniforms; an instanced pair: attributes per car)
      const g = new THREE.Group(); addBeams(g, 2, .6, .7)
      const one = compileShaders(g.userData.beam[0], isWebGPU)
      expect(one.vs.length).toBeGreaterThan(200)
      const mat = beamMat(), cars = new THREE.InstancedMesh(beamInstanced(beamPair(2, .6), mat, 4), mat, 4)
      const many = compileShaders(cars, isWebGPU)
      expect(many.vs.length).toBeGreaterThan(200)
      // (four vec4s per car for the instance matrix, four more for the rows)
      expect(many.vs.match(/nodeAttribute\d+ : vec4|in vec4 nodeAttribute/g)?.length).toBe(4)
      for (const name of ['bH0', 'bH1', 'bD0', 'bD1']) {
        expect(many.vs).toContain(isWebGPU ? `${name} : vec4` : `in vec4 ${name}`)
        expect(cars.geometry.getAttribute(name).isInstancedBufferAttribute).toBe(true)
      }
      expect(many.fs.length).toBeGreaterThan(100)
      // (the pull towards the camera is in positionNode: three's own vertex stage, the instance matrix with it, stays)
      expect(mat.vertexNode).toBeFalsy()
      expect(g.userData.beam[0].material.vertexNode).toBeFalsy()
    })

    test(`tree sway needs no per-vertex trigonometry (${lang})`, () => {
      for (const mesh of [new THREE.Mesh(geo, chunkTreeMat()), new THREE.InstancedMesh(geo, crownMat(), 4)]) {
        const { vs } = compileShaders(mesh, isWebGPU)
        expect(vs).not.toMatch(/\b(?:sin|cos)\s*\(/)
      }
    })

    test(`places WorldStandardMaterial fx uniforms in shared renderGroup so static trees update live on season toggle (${lang})`, () => {
      const prevSnow = snowUniforms.uSnow.value
      try {
        // Static tree chunks (both near swaying and far non-swaying) have observer.hasNode === false,
        // so Three.js only refreshes shared uniform groups on subsequent frames (RenderObjectRefreshType.SHARED).
        for (const sway of [true, false]) {
          const mat = chunkTreeMat({ sway })
          snowify(mat)
          const { builder } = compileShaders(new THREE.Mesh(geo, mat), isWebGPU)
          expect(builder.observer.hasNode).toBe(false)
          expect(builder.updateNodes).toContain(renderGroup)

          const bgs = builder.getBindings()
          const renderBg = bgs.find(bg => bg.name === 'render')
          const objectBg = bgs.find(bg => bg.name === 'object')
          expect(renderBg).toBeDefined()

          const renderGroupUbo = renderBg.bindings.find(b => b.isNodeUniformsGroup)
          expect(renderGroupUbo).toBeDefined()
          expect(renderGroupUbo.groupNode).toBe(renderGroup)
          expect(renderGroupUbo.groupNode.shared).toBe(true)

          // uSnow, and (on swaying nearMat) breeze + uSway live in the shared render UBO, never per-object
          const renderNodes = new Set(renderGroupUbo.uniforms.map(u => u.nodeUniform.node))
          expect(renderNodes.has(snowUniforms.uSnow)).toBe(true)
          expect(renderNodes.has(breeze)).toBe(sway)
          if (sway) {
            expect(renderNodes.has(mat.userData.uSway)).toBe(true)
          }

          const objectUbo = objectBg?.bindings.find(b => b.isNodeUniformsGroup)
          const objectNodes = new Set((objectUbo?.uniforms ?? []).map(u => u.nodeUniform.node))
          expect(objectNodes.has(snowUniforms.uSnow)).toBe(false)
          expect(objectNodes.has(breeze)).toBe(false)
          expect(objectNodes.has(mat.userData.uSway)).toBe(false)

          // Simulate toggling summer -> winter -> summer and verify the shared UBO reflects every change
          const snowEntry = renderGroupUbo.uniforms.find(u => u.nodeUniform.node === snowUniforms.uSnow)
          snowUniforms.uSnow.value = 0
          renderGroupUbo.update()
          expect(renderGroupUbo.values[snowEntry.offset]).toBe(0)

          snowUniforms.uSnow.value = 1
          expect(renderGroupUbo.update()).toBe(true)
          expect(renderGroupUbo.values[snowEntry.offset]).toBe(1)

          snowUniforms.uSnow.value = 0
          expect(renderGroupUbo.update()).toBe(true)
          expect(renderGroupUbo.values[snowEntry.offset]).toBe(0)
        }

        // Gravel shares the season toggle with trees, with snow coverage from its opaque map's alpha.
        const gravel = gravelMaterial()
        snowify(gravel)
        expect(gravel.fx.snow.key).toBe('snow2-masked')
        const gravelShader = compileShaders(new THREE.Mesh(geo, gravel), isWebGPU)
        const gravelGroup = gravelShader.builder.getBindings().find(bg => bg.name === 'render')
        const uniforms = gravelGroup.bindings.find(b => b.isNodeUniformsGroup).uniforms
        expect(uniforms.some(u => u.nodeUniform.node === snowUniforms.uSnow)).toBe(true)

        // Road clipUnderLots (lotU, ringU) and water (waterTime, waterSky, uIce) also use shared renderGroup
        const mRoad = standardMat({ color: 0x333333 })
        clipUnderLots(mRoad)
        const roadRenderBg = compileShaders(new THREE.Mesh(geo, mRoad), isWebGPU).builder.getBindings().find(bg => bg.name === 'render')
        expect(roadRenderBg.bindings.filter(b => b.isNodeUniformBuffer && b.groupNode === renderGroup).length).toBeGreaterThanOrEqual(2)

        const depthTex = new THREE.DataTexture(new Uint8Array(16), 4, 4, THREE.RedFormat, THREE.UnsignedByteType)
        const mWater = standardMat({ color: 0x2c86a0, normalMap: waterNormals(), transparent: true, opacity: .87 })
        waterShader(mWater, depthTex, 4, 4, { x0: 0, z0: 0, w: 100, d: 100 })
        const waterRenderUbo = compileShaders(new THREE.Mesh(geo, mWater), isWebGPU).builder
          .getBindings().find(bg => bg.name === 'render')?.bindings.find(b => b.isNodeUniformsGroup)
        const waterNodes = new Set(waterRenderUbo.uniforms.map(u => u.nodeUniform.node))
        expect(waterNodes.has(waterTime)).toBe(true)
        expect(waterNodes.has(waterSky)).toBe(true)
        expect(waterNodes.has(mWater.userData.uIce)).toBe(true)
      } finally {
        snowUniforms.uSnow.value = prevSnow
      }
    })
  }
})

describe('reversed-depth frustum culling (scenery.js)', () => {
  test('Frustum and createForest prioritize in-front chunks over behind-camera chunks under WebGPU reversedDepthBuffer', () => {
    const cam = new THREE.PerspectiveCamera(45, 1, 1, 2000)
    cam.coordinateSystem = THREE.WebGPUCoordinateSystem
    cam._reversedDepth = true
    cam.position.set(0, 80, 0)
    cam.lookAt(0, 5, -300)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)

    const proj = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    const fr = new THREE.Frustum().setFromProjectionMatrix(proj, cam.coordinateSystem, cam.reversedDepth)
    const boxFront = new THREE.Box3(new THREE.Vector3(-64, 0, -400), new THREE.Vector3(64, 30, -200))
    const boxBehind = new THREE.Box3(new THREE.Vector3(-64, 0, 200), new THREE.Vector3(64, 30, 400))
    const boxBeyondFar = new THREE.Box3(new THREE.Vector3(-64, -200, -2600), new THREE.Vector3(64, 200, -2400))
    expect(fr.intersectsBox(boxFront)).toBe(true)
    expect(fr.intersectsBox(boxBehind)).toBe(false)
    expect(fr.intersectsBox(boxBeyondFar)).toBe(false)

    // Without coordinateSystem / reversedDepth, WebGL default frustum miscomputes near/far planes on reversed depth
    const wrongFr = new THREE.Frustum().setFromProjectionMatrix(proj)
    expect(wrongFr.intersectsBox(boxBeyondFar)).toBe(true)

    // createForest with two super-chunks: -1,-1 (z in [-512, 0], in front) and -1,0 (z in [0, 512], behind camera)
    const scene = new THREE.Scene()
    const built = []
    const forest = createForest(scene, {
      yAt: () => 5,
      rect: { x0: -512, x1: 0, z0: -512, z1: 512 },
      plant: (ci, cj) => {
        built.push(`${ci},${cj}`)
        return [{ x: (ci + .5) * 128, z: (cj + .5) * 128, kind: 0, s: 1, ry: 0 }]
      },
    })
    // Target at origin (equidistant from both super-chunks); in-front super-chunk (-1,-1, cj < 0) must be built first
    forest.update(new THREE.Vector3(-256, 5, 0), 200, cam)
    expect(built.length).toBeGreaterThan(0)
    const firstCj = +built[0].split(',')[1]
    expect(firstCj).toBeLessThan(0)
  })
})

describe('full-scene WorldStandardMaterial audit across asset families', () => {
  test('every MeshStandardMaterial built by src/assets/ families is a WorldStandardMaterial', () => {
    const samples = [
      MODELS.traktor(), MODELS.lastbil(0), MODELS.dumper(), MODELS.buss(), sopbil(),
      MODELS.dragbil(), MODELS.lavett(), MODELS.digger(), MODELS.ville(), MODELS.tagCar('lok', true), MODELS.tagCar('dv12', true),
      raggCar('yank', rng(3)), raggCar('volvo', rng(3)),
      cathedral(), dataCentre(0), pitch(), rink(), towerModel(),
      fort(), plant(), crane(), sailboat(HULLS[0]), person(0, true),
    ]
    expect(dieFace(1).isWorldStandardMaterial).toBe(true)
    let checked = 0
    for (const obj of samples) {
      obj.traverse(o => {
        if (!o.material) return
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m.isMeshStandardMaterial) {
            expect(m.isWorldStandardMaterial, `${obj.name || 'asset'} material must use standardMat()`).toBe(true)
            checked++
          }
        }
      })
    }
    expect(checked).toBeGreaterThan(20)
  })
})

describe('inViewZ projection depth guard', () => {
  test('handles WebGL [-1, 1], WebGPU [0, 1], and WebGPU reversed depth (behind camera z < 0)', () => {
    const cam = new THREE.PerspectiveCamera(45, 1, 1, 1000)
    cam.position.set(0, 10, 50)
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()

    const inFront = new THREE.Vector3(0, 0, 0)
    const behind = new THREE.Vector3(0, 10, 100)

    // Classic WebGL
    cam.coordinateSystem = THREE.WebGLCoordinateSystem
    cam._reversedDepth = false
    cam.updateProjectionMatrix()
    expect(inViewZ(inFront.clone().project(cam).z, cam)).toBe(true)
    expect(inViewZ(behind.clone().project(cam).z, cam)).toBe(false)

    // WebGPU standard depth
    cam.coordinateSystem = THREE.WebGPUCoordinateSystem
    cam._reversedDepth = false
    cam.updateProjectionMatrix()
    expect(inViewZ(inFront.clone().project(cam).z, cam)).toBe(true)
    expect(inViewZ(behind.clone().project(cam).z, cam)).toBe(false)

    // WebGPU reversed depth (behind camera projects to negative z!)
    cam.coordinateSystem = THREE.WebGPUCoordinateSystem
    cam._reversedDepth = true
    cam.updateProjectionMatrix()
    const behindZ = behind.clone().project(cam).z
    expect(behindZ).toBeLessThan(0)
    expect(inViewZ(inFront.clone().project(cam).z, cam)).toBe(true)
    expect(inViewZ(behindZ, cam)).toBe(false)
  })
})

describe('tanker ClippingGroup and refinery flareFlame TSL nodes', () => {
  test('buildTanker clips ship and ice lane with a WebGPU ClippingGroup at BOARD.z1 and hides empty floes', () => {
    const scene = new THREE.Scene()
    const emit = { add: () => ({ on: true, x: 0, y: 0, z: 0 }) }
    const tanker = buildTanker(scene, emit)
    const clipGroup = scene.children.find(c => c.isClippingGroup)
    expect(clipGroup).toBeDefined()
    expect(clipGroup.clipShadows).toBe(true)
    expect(clipGroup.clippingPlanes.length).toBe(1)
    expect(clipGroup.clippingPlanes[0].constant).toBeCloseTo(BOARD.z1, 5)
    expect(clipGroup.children).toContain(tanker.ship)
    const floes = clipGroup.children.find(c => c.isInstancedMesh)
    expect(floes).toBeDefined()
    expect(floes.count).toBe(0)
    expect(floes.visible).toBe(false)
    tanker.update(1, false, 0)
    expect(floes.visible).toBe(false)
  })

  test('flareFlame uses MeshBasicNodeMaterial and updates TSL uniforms cleanly', () => {
    const fl = flareFlame()
    const meshes = fl.group.children.filter(c => c.isMesh)
    expect(meshes.length).toBe(3)
    for (const m of meshes) expect(m.material.isMeshBasicNodeMaterial).toBe(true)

    fl.update({ flame: 0.8, flick: 1.1, lean: [2, -1], t: 4.5 })
    expect(fl.group.visible).toBe(true)
    const u = meshes[0].material.userData.uniforms
    expect(u.uTime.value).toBeCloseTo(4.5, 5)
    expect(u.uAlpha.value).toBeGreaterThan(0)
    expect(u.uLean.value.x).toBeCloseTo(2, 5)
  })
})

describe('WebGPU migration hygiene', () => {
  function walkJs(dir) {
    let out = []
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) out = out.concat(walkJs(p))
      else if (e.name.endsWith('.js')) out.push(p)
    }
    return out
  }

  test('src/ and the intro film import three from three/webgpu only, so that three is loaded once', () => {
    const film = path.join(import.meta.dir, '../cinematics/game-intro/film')
    for (const f of [...walkJs(path.join(import.meta.dir, '../src')), ...walkJs(film)]) {
      const text = fs.readFileSync(f, 'utf8')
      expect(text, f).not.toMatch(/from\s+['"]three['"]/)
    }
  })

  test('Lovisa remains strictly lazy-loaded (never statically imported by index.js or main.js)', () => {
    const worldIdx = fs.readFileSync(path.join(import.meta.dir, '../src/world/index.js'), 'utf8')
    const mainJs = fs.readFileSync(path.join(import.meta.dir, '../src/tycoon/main.js'), 'utf8')
    expect(worldIdx).not.toMatch(/^import\s+.*lovisa\.js/m)
    expect(worldIdx).toMatch(/import\(['"]\.\/lovisa\.js['"]\)/)
    expect(mainJs).not.toMatch(/lovisa\.js/)
  })

  test('bakeRoads skips empty zero-vertex and zero-index geometries', () => {
    const g = new THREE.Group()
    const mat = standardMat({ color: 0x333333 })
    const empty = new THREE.BufferGeometry()
    empty.setAttribute('position', new THREE.Float32BufferAttribute([], 3))
    g.add(new THREE.Mesh(empty, mat))
    const emptyIdx = new THREE.BufferGeometry()
    emptyIdx.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, 1], 3))
    emptyIdx.setIndex([])
    g.add(new THREE.Mesh(emptyIdx, mat))
    const valid = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 2), mat)
    g.add(valid)

    const baked = bakeRoads(g)
    expect(baked.children.length).toBe(1)
    expect(baked.children[0].geometry.attributes.position.count).toBeGreaterThan(0)
  })

  test('buildRail hides zero-draw-range meshes at early progress to avoid 0-index WebGPU draws', () => {
    const prevBoard = { ...BOARD }
    setBoard({ x0: -200, x1: 200, z0: -200, z1: 200 })
    try {
      const scene = new THREE.Scene()
      const L = {
        height: () => 12,
        roadD: () => 99,
        railY: () => 10,
        map: { railBankW: 8, RAIL: [[-100, 0], [-50, 0], [0, 0], [50, 0], [100, 0]] },
      }
      const rail = buildRail(L, scene)
      const railGroup = scene.children.find(c => c.isGroup && c.children.length > 5)
      expect(railGroup).toBeDefined()
      // Very small progress where floor(p * (S.length - 1)) === 0
      rail.show(0.0001)
      railGroup.traverse(o => {
        if (!o.visible || (!o.isMesh && !o.isLine)) return
        if (o.isInstancedMesh) expect(o.count).toBeGreaterThan(0)
        else if (o.geometry?.drawRange) expect(o.geometry.drawRange.count).toBeGreaterThan(0)
      })
      rail.show(1)
      const visibleParts = railGroup.children.filter(c => c.visible)
      expect(visibleParts.length).toBeGreaterThan(3)
    } finally {
      setBoard(prevBoard)
    }
  })

  test('background car body and taillight InstancedMeshes stay unculled after pre-update compileAsync pass (#220)', () => {
    const scene = new THREE.Scene()
    // Straight road far from world origin (0, 0, 0) so an origin-frozen boundingSphere fails frustum culling
    const road = { id: 'r1', kind: 'road', line: [[400, 500], [700, 500]], s: [0, 300], len: 300, stops: [], ends: ['edge', 'edge'] }
    const L = {
      height: () => 0,
      fields: [],
      map: { home: [550, 500], works: [], lights: [] },
      net: { graph: { roads: { r1: road }, nodes: [] }, surfaceY: () => 0.1 },
    }
    const infra = { routes: {}, closed: Object.assign(new Set(), { gen: 0 }) }
    const emit = new Proxy({}, { get: () => () => ({ set() {} }) })
    const hooks = new Proxy({}, { get: () => () => {} })
    const vehicles = buildVehicles(L, scene, infra, {}, emit, hooks)

    const dynamicInstanced = []
    scene.traverse(o => { if (o.isInstancedMesh && o.userData.dynamic) dynamicInstanced.push(o) })
    // carMesh + 4 carLampMs + carLampR + carBeam = 7 dynamic car instanced meshes
    expect(dynamicInstanced.length).toBeGreaterThanOrEqual(7)

    // Simulate compileAsync projecting the scene before vehicles.update() has placed any cars
    const cam = new THREE.PerspectiveCamera(45, 16 / 9, 1, 2000)
    cam.position.set(550, 120, 620)
    cam.lookAt(550, 0, 500)
    cam.updateMatrixWorld()
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      cam.coordinateSystem,
      cam.reversedDepth,
    )
    for (const im of dynamicInstanced) {
      if (im.frustumCulled) frustum.intersectsObject(im)
    }

    // Advance vehicles so cars are driving along (400..700, 0, 500) directly inside the camera view
    vehicles.update(1, 0.5, false, 0)

    // Every dynamic car InstancedMesh must not be culled (neither frustum-culled by a stale origin sphere nor opted into culling)
    for (const im of dynamicInstanced) {
      const culled = im.frustumCulled && !frustum.intersectsObject(im)
      expect(culled).toBe(false)
      expect(im.frustumCulled).toBe(false)
    }
  })
})

// Firefox's WebGPU (Naga) can't work out mix() or smoothstep() with nothing but numbers in it: it refuses the whole shader, and
// what is painted with it isn't drawn (the refinery's signs had no text, seen by a player in Firefox)
describe('no shader asks Firefox for a mix() or smoothstep() of numbers only', () => {
  const only = code => (code.match(/\b(?:mix|smoothstep)\((?:[^()]|\([^()]*\))*\)/g) ?? []).filter(c => !/[a-z_]/i.test(c.replace(/^\w+/, '').replace(/\d[\d.]*(?:e[-+]?\d+)?[fiu]?/gi, '')))
  test('the check itself knows them', () => {
    expect(only('let a = mix( 7.0, 110.0, ( 0.3 * 0.3 ) );')).toHaveLength(1)
    expect(only('x = mix( a, b, ( k * smoothstep( 0.62, 0.42, 0.05 ) ) );').length + only('smoothstep( 0.62, 0.42, 1e-3 )').length).toBeGreaterThan(0)
    expect(only('mix( 7.0, 110.0, gloss ) + smoothstep( 0.0, 1.0, v.x )')).toEqual([])
  })
  test("the refinery's signs", () => {
    const steps = lightSteps([{ x: 0, y: 3, z: 0, kind: 'warm', k: 1 }], { x0: -8, z0: -8, x1: 8, z1: 8, y0: 0, y1: 8 }); let s = steps.next(); while (!s.done) s = steps.next()
    const { mesh } = buildSigns(createAir({ light: s.value, flares: [{ x: 0, y: 50, z: 0 }, { x: 9, y: 50, z: 0 }], low: true }), [{ text: 'GASOL', x: 0, y: 1, z: 0, w: 1, h: .4, a: 0, bg: '#b8291f' }])
    const { fs } = compileShaders(mesh, true); expect(fs.length).toBeGreaterThan(500); expect(only(fs)).toEqual([])
  })
  test("the refinery's day: its steel in the sun, its flares' smoke and fire, its steam and what shades the ground under the trucks", () => {
    const steps = lightSteps([], { x0: -8, z0: -8, x1: 8, z1: 8, y0: 0, y1: 8 }); let s = steps.next(); while (!s.done) s = steps.next()
    const flares = [{ x: 0, y: 50, z: 0 }, { x: 9, y: 50, z: 0 }], g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count
    for (const k of ['nrm', 'col', 'aux']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 4), 4))
    for (const low of [true, false]) {
      const air = createAir({ light: s.value, flares, low, day: true })
      for (const mesh of [new THREE.Mesh(g, air.solid), buildSmoke(air, flares, { low }), buildFires(air, [{ x: 0, y: 1, z: 0, s: 1 }], flares), buildSteam(air, [{ x: 0, y: 1, z: 0, k: 1, rise: 2, size: 1 }]), buildVehicleShades(air, 1).mesh]) for (const isWebGPU of [true, false]) {
        const { vs, fs } = compileShaders(mesh, isWebGPU); expect(fs.length).toBeGreaterThan(300)
        if (isWebGPU) { expect(only(vs)).toEqual([]); expect(only(fs)).toEqual([]) }
      }
    }
  })
  test('the standing grass, grain and crops, which the cars press down (pressed.js)', () => {
    const free = () => true, yAt = () => 0, scene = new THREE.Scene(), at = { x: 0, z: 0 }
    const f = { x: 0, z: 0, w: 46, d: 30, a: 0 }, P = [[-15, -8], [15, -8], [15, 8], [-15, 8]]
    const crops = createCrops(scene, [{ f, crop: 'wheat', P }], { free, yAt })
    const plants = createPlants(scene, { grows: x => x < 0 ? 0 : 1, free, yAt, crops })
    for (let i = 0; i < 9; i++) plants.update(at, 50)
    const of = kind => plants.group.children.find(m => m.name === kind)
    for (const mesh of [of('grass'), of('grain'), crops.fields[0].mesh]) for (const isWebGPU of [true, false]) {
      const { vs, builder } = compileShaders(mesh, isWebGPU)
      const used = Object.values(builder.uniforms.vertex).map(u => u.node.value)
      for (const { at, plane } of pressedSlots) { expect(used).toContain(at.value); expect(used).toContain(plane.value) }
      if (isWebGPU) expect(only(vs)).toEqual([])
    }
  })
  test("what mirrors the simhall's rooms: its water and bubbles", () => {
    const S = createBathSurfaces({ size: 16 }); S.setRoom(new THREE.CubeTexture())
    for (const rough of [.05, .1, .5]) {
      const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = S.mirrored(vec3(0, 1, 0), rough)
      const { fs } = compileShaders(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m), true); expect(fs).toContain('texture_cube'); expect(only(fs)).toEqual([])
    }
  })
  test("the refinery's steel, rust and concrete: relief and metal on Hög, neither on Låg", () => {
    const steps = lightSteps([], { x0: -8, z0: -8, x1: 8, z1: 8, y0: 0, y1: 8 }); let s = steps.next(); while (!s.done) s = steps.next()
    const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count, flares = [{ x: 0, y: 50, z: 0 }, { x: 9, y: 50, z: 0 }]
    for (const k of ['nrm', 'col', 'aux']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 4), 4))
    for (const day of [false, true]) for (const isWebGPU of [true, false]) {
      const [low, high] = [true, false].map(low => compileShaders(new THREE.Mesh(g, createAir({ light: s.value, flares, low, day }).solid), isWebGPU).fs)
      const reads = fs => fs.match(isWebGPU ? /textureSample\w*\(/g : /\btexture(?:Lod|Grad)?\(/g).length
      // (two looks beside the noise for its slope, one into the lit air for what is mirrored; by day two more of the sun's shadow)
      expect(reads(high)).toBe(reads(low) + 3 + (day ? 2 : 0))
      if (isWebGPU) { expect(only(low)).toEqual([]); expect(only(high)).toEqual([]) }
    }
  })
  test("the houses' boards, tin, tiles, stone and brick (facade.js), and the homes', which have theirs in their paints", () => {
    const old = oldPorvooGeos({ x: 3, z: 4, w: 7, d: 6, h: 4, style: 'townhouse' }).solid, home = homeModel('stuga', [{ wall: 0x8c2a20, roof: 0x2e3032 }]).body
    const scene = new THREE.Scene()
    mirrorSky(scene, vec3(.2))
    // (and the upgrades' places, which have straw and gravel too)
    const K = yard(4, 4); K.ground(); K.bale(0, .1, 0); const place = K.done().children[0]
    for (const isWebGPU of [true, false]) for (const mesh of [new THREE.Mesh(old, oldPorvooMats().solid), new THREE.InstancedMesh(home, homeMats().body, 1), place]) {
      const { fs } = compileShaders(mesh, isWebGPU, null, scene.environmentNode)
      // (its reads stand in a branch, which has no derivatives: each at a given sharpness. Four, and no more when a kind is added)
      expect(fs.split(isWebGPU ? 'textureSampleGrad(' : 'textureGrad(').length - 1).toBe(4)
      if (isWebGPU) expect(only(fs)).toEqual([])
    }
  })
  test("the cars' glass and rubber, the railway's ballast and the ground's grit", () => {
    const scene = new THREE.Scene(), geo = new THREE.PlaneGeometry(1, 1)
    mirrorSky(scene, vec3(.2))
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3))
    const ground = detailed(standardMat({ roughness: .96 }), new THREE.Texture(), { w: 1, h: 1 }, uniform(1), uniform(new THREE.Vector3()))
    for (const isWebGPU of [true, false]) {
      const of = m => compileShaders(new THREE.Mesh(geo, m), isWebGPU, null, scene.environmentNode).fs
      const [car, shiny, stones, grass] = [MAT.vcCar, MAT.vcShiny, ballastMaterial(), ground].map(of)
      // (the coat reads no picture: it costs the cars none)
      const reads = fs => fs.match(isWebGPU ? /textureSample\w*\(/g : /\btexture(?:Lod|Grad)?\(/g)?.length ?? 0
      expect(reads(car)).toBe(reads(shiny)); expect(car).not.toBe(shiny)
      expect(stones).toMatch(/for\s*\(/)
      expect(grass).toContain(isWebGPU ? 'textureSampleGrad(' : 'textureGrad(')
      if (isWebGPU) for (const fs of [car, stones, grass]) expect(only(fs)).toEqual([])
    }
  })
  test("the drive at home is the map's gravel, deep too, and on Låg the plain surface it was", () => {
    const S = createSurfaces({ size: 16 }), driveOf = low => buildHomeBackyard(S, 0, false, low).group.getObjectByName('yard-drive')
    expect(driveOf(true)).toBeUndefined()
    const made = driveOf(false).children[0]
    for (const isWebGPU of [true, false]) {
      const { fs } = compileShaders(new THREE.Mesh(made.geometry, made.material), isWebGPU)
      expect(fs).toMatch(/for\s*\(/); if (isWebGPU) expect(only(fs)).toEqual([])
    }
  })
  test('the cobbles, deep as the eye nears them, and what mirrors the sky', () => {
    const geo = new THREE.PlaneGeometry(1, 1), n = geo.attributes.position.count, scene = new THREE.Scene(), around = vec3(.2)
    for (const [k, size] of [['snowCell', 2], ['wide', 1], ['tip', 1], ['feather', 1], ['soft', 1], ['gravelShare', 1], ['color', 3]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * size), size))
    mirrorSky(scene, around)
    for (const isWebGPU of [true, false]) {
      const of = m => compileShaders(new THREE.Mesh(geo, m), isWebGPU, null, scene.environmentNode).fs
      // (the march into them, and every read of a picture in it at a given sharpness: a branch has no derivatives)
      for (const m of [laneMaterial(), mats().cobble, mats().cobbleNode, mats().gravel, mats().approach]) {
        const fs = of(m); expect(fs).toMatch(/for\s*\(/); expect(fs).toContain(isWebGPU ? 'textureSampleGrad(' : 'textureGrad(')
        if (isWebGPU) expect(only(fs)).toEqual([])
      }
      const { paint } = carMaterials(), glass = standardMat({ roughness: .06 }), wall = standardMat({ roughness: .9 })
      for (const m of [paint, glass, wall]) { const fs = of(m); expect(fs.length).toBeGreaterThan(500); if (isWebGPU) expect(only(fs)).toEqual([]) }
      // (the glass reads the clouds' picture; a wall, too rough to show them, doesn't)
      const reads = m => of(m).split(isWebGPU ? 'textureSampleLevel(' : 'textureLod(').length
      expect(reads(glass)).toBe(reads(wall) + 1)
    }
  })
})
