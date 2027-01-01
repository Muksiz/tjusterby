// Composable WebGPU / TSL standard material and renderer helpers for Tjusterby Tycoon.
//
// WorldStandardMaterial subclasses THREE.MeshStandardNodeMaterial (isMeshStandardMaterial === true,
// isNodeMaterial === true) so every material in src/world/ and src/assets/ keeps its object identity
// (NIGHT_MATS, windowMats, water.material, MAT.*) while composing all world shader layers in a
// guaranteed order:
//   vertex:   sway.pre -> instancedMesh -> sway.post / plants.post
//   fragment: cut/lots discard -> diffuse (terrain / water / standard * vertexColor * instanceColor)
//             -> snow -> variants (roughness/metalness) -> lighting -> water Fresnel -> fog
//
// Important: because fx hooks inject TSL nodes in setup*() rather than setting material.*Node,
// Three.js NodeMaterialObserver treats static meshes as hasNode === false and only refreshes shared
// uniform groups on subsequent frames (RenderObjectRefreshType.SHARED). All dynamic uniforms read
// by fx hooks (snow, sway, lots, water, cut) must therefore use .setGroup(renderGroup).
import { foliage, seasonalGround, wetSurface } from './seasons.js'
import { wetRoad } from './glints.js'
import { skyMirror } from './skymirror.js'
import * as THREE from 'three/webgpu'

const FX_ORDER = ['plants', 'sway', 'terrain', 'cut', 'lots', 'water', 'cracks', 'facade', 'coat', 'snow', 'roadSnow', 'sunGlass']

// Per-NodeBuilder scratch map so fragment stages (setupDiffuseColor -> setupVariants ->
// setupLighting -> setupOutput) can share TSL Var nodes (waterD) within a single build
// without leaking state across materials or rebuilds.
const buildStates = new WeakMap()
function stateOf(builder) {
  let s = buildStates.get(builder)
  if (!s) { s = {}; buildStates.set(builder, s) }
  return s
}

export class WorldStandardMaterial extends THREE.MeshStandardNodeMaterial {
  static get type() { return 'WorldStandardMaterial' }

  constructor(parameters) {
    super(parameters)
    this.isWorldStandardMaterial = true
    this.fx = {}
  }

  copy(source) {
    // Guard against Material.copy's JSON.parse(JSON.stringify(userData)) choking on TSL UniformNodes
    const saved = source.userData
    const plain = {}
    if (saved) {
      for (const [k, v] of Object.entries(saved)) {
        if (!v || !v.isNode) plain[k] = v
      }
      source.userData = plain
    }
    try {
      super.copy(source)
    } finally {
      if (saved) source.userData = saved
    }
    if (saved) {
      for (const [k, v] of Object.entries(saved)) {
        if (v && v.isNode) this.userData[k] = v
      }
    }
    this.fx = source.fx ? { ...source.fx } : {}
    return this
  }

  customProgramCacheKey() {
    let key = super.customProgramCacheKey()
    for (const name of FX_ORDER) {
      const f = this.fx[name]
      if (f) key += '|' + (f.key || name)
    }
    return key
  }

  setupPosition(builder) {
    this.fx.sway?.pre?.(builder)
    const pos = super.setupPosition(builder)
    this.fx.sway?.post?.(builder)
    this.fx.plants?.post(builder)
    return pos
  }

  setupDiffuseColor(builder) {
    const st = stateOf(builder)
    this.fx.cut?.discard?.(builder)
    this.fx.lots?.discard?.(builder)
    super.setupDiffuseColor(builder)
    this.fx.cracks?.apply?.()
    this.fx.facade?.apply(builder, st)
    if (this.fx.sway) foliage()
    if (this.fx.terrain || this.fx.roadSnow || this.userData.snowMask) seasonalGround(!!this.fx.terrain)
    // (standing grass turns and darkens with the ground it grows on)
    this.fx.plants?.tint?.(builder)
    if (this.fx.plants) seasonalGround(true)
    this.fx.water?.diffuse?.(builder, st)
    this.fx.snow?.apply?.(builder, st)
    this.fx.roadSnow?.apply?.(builder, st)
  }

  setupVariants(builder) {
    super.setupVariants(builder)
    this.fx.facade?.variants(stateOf(builder))
    this.fx.coat?.variants()
    if (this.fx.terrain || this.fx.roadSnow || this.userData.snowMask) wetSurface(!!this.fx.terrain)
  }

  setupNormal(builder) {
    if (this.fx.water?.normal) return this.fx.water.normal(builder)
    if (this.fx.facade) return this.fx.facade.normal(stateOf(builder))
    if (this.fx.terrain?.normal) return this.fx.terrain.normal()
    return super.setupNormal(builder)
  }

  // (the map's things mirror its sky, not a picture: skymirror.js)
  setupEnvironment(builder) {
    return skyMirror(this, builder) ?? super.setupEnvironment(builder)
  }

  setupOutput(builder, outputNode) {
    if (this.fx.water?.fresnel) {
      outputNode = this.fx.water.fresnel(builder, outputNode, stateOf(builder))
    }
    if (this.fx.roadSnow) outputNode = wetRoad(outputNode)
    if (this.fx.sunGlass) outputNode = this.fx.sunGlass.output(builder, outputNode)
    return super.setupOutput(builder, outputNode)
  }
}

export const standardMat = params => new WorldStandardMaterial(params)

// Projection depth visibility check after Vector3.project(camera):
// - Classic WebGL: NDC z in [-1, 1] (behind camera -> z > 1)
// - WebGPU normal: NDC z in [0, 1] (behind camera -> z > 1)
// - WebGPU reversed depth: NDC z in [0, 1] (near = 1, far = 0; behind camera -> z < 0)
export function inViewZ(z, camera) {
  return camera.coordinateSystem === THREE.WebGPUCoordinateSystem || camera.reversedDepth
    ? z >= 0 && z <= 1
    : z >= -1 && z <= 1
}

// Create and initialise a Three.js WebGPURenderer (automatically falls back to WebGL 2 if WebGPU is unavailable).
// MSAA (antialias) on Hög, chosen at load: three can't switch it on a running renderer (main.js offers the reload).
export async function createWorldRenderer({ antialias = true, forceWebGL = false, reversedDepthBuffer = true, preserveDrawingBuffer = false } = {}) {
  const renderer = new THREE.WebGPURenderer({
    antialias,
    powerPreference: 'high-performance',
    reversedDepthBuffer,
    forceWebGL,
    preserveDrawingBuffer,
  })
  await renderer.init()
  const backend = renderer.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2'
  return { renderer, backend }
}

// Let go of all the renderer remembers of a world that has been disposed of and is not drawn again. three keeps one
// record for each mesh and pass drawn, with its scene, until the material is disposed of; the materials a world shares or
// makes for its shadows never are, and one such record held the whole world in memory. What is drawn next is recorded again
export function forgetDrawn(renderer) {
  renderer._objects?.dispose()
  renderer._renderLists?.dispose()
}
