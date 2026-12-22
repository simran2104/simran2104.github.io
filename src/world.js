import * as THREE from 'three'
import { SLOPE, shear } from './cablecar.js'

// The track runs along z: uphill (Kelburn) is +z, downhill to the city is -z.
export const TUNNEL_Z = -104
const SEA = -41

let seed = 2104
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
export const between = (a, b) => a + rnd() * (b - a)
export const pick = a => a[Math.floor(rnd() * a.length)]
export const smooth = THREE.MathUtils.smoothstep
const lerp = THREE.MathUtils.lerp

function ground(x, z) {
  const bumps = Math.sin(x * 0.11 + z * 0.05) * 1.5 + Math.sin(z * 0.13 - x * 0.07) * 1.2 + Math.sin(x * 0.031 + 2) * 3
  // gentler beside the track on the left, where the camera travels
  let h = SLOPE * Math.max(z, -134) + bumps * (x < 0 ? smooth(-x, 10, 34) : 1)
  h -= x < 0 ? Math.min(-x * 0.14, 13) : 0                // falls away on the harbour side
  h += x > 0 ? Math.min(x * 0.26, 24) * smooth(z, -130, -30) : 0
  h = lerp(SEA + 2.2, h, smooth(z, -142, -100))           // flat waterfront for the city
  h += 13 * Math.exp(-((x / 17) ** 2)) * smooth(-z, -TUNNEL_Z, -TUNNEL_Z + 7) * smooth(z, -146, -124)
  h = lerp(SEA - 4, h, smooth(z, -236, -226 + Math.sin(x * 0.05) * 5))
  h -= SLOPE * Math.max(z - 2, 0) * 1.25 * smooth(-x, 2, 7) // level bank below the viewpoint
  // cutting for the track
  if (z > TUNNEL_Z) h = lerp(SLOPE * z - 0.25, h, smooth(Math.abs(x), 3.2, 11))
  return h
}

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o })
const tmp = new THREE.Object3D(), col = new THREE.Color()

export function instances(scene, geo, mat, items, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, items.length)
  items.forEach((t, i) => {
    tmp.position.set(t.x, t.y, t.z)
    tmp.rotation.set(0, t.r || 0, 0)
    tmp.scale.set(t.sx ?? t.s ?? 1, t.sy ?? t.s ?? 1, t.sz ?? t.s ?? 1)
    tmp.updateMatrix()
    m.setMatrixAt(i, tmp.matrix)
    if (t.c) m.setColorAt(i, col.set(t.c))
  })
  m.castShadow = m.receiveShadow = shadow
  m.frustumCulled = false
  scene.add(m)
  return m
}

function terrain(scene) {
  let g = new THREE.PlaneGeometry(460, 300, 138, 100).rotateX(-Math.PI / 2).translate(0, 0, -190 + 90)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const inner = Math.abs(p.getX(i)) > 14 ? 1 : 0        // keep the cutting crisp
    const x = p.getX(i) + inner * between(-1, 1), z = p.getZ(i) + inner * between(-1, 1)
    p.setXYZ(i, x, ground(x, z), z)
  }
  g = g.toNonIndexed()
  const q = g.attributes.position, c = new Float32Array(q.count * 3)
  for (let i = 0; i < q.count; i += 3) {
    const z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3
    const town = z < -141
    col.set(town ? pick(['#b9bdb2', '#aeb5ab', '#c4c5b8']) : pick(['#5f9e3f', '#6dac45', '#579339', '#77b44c']))
    for (let k = 0; k < 3; k++) col.toArray(c, (i + k) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  g.computeVertexNormals()
  const m = new THREE.Mesh(g, std('#fff', { vertexColors: true }))
  m.receiveShadow = true
  scene.add(m)
}

function track(scene) {
  const top = 46, FENCE_END = -24.7                       // near side stays open so the car is in clear view
  const strip = (w, h, x, y, mat, end = top) => {
    const m = new THREE.Mesh(shear(new THREE.BoxGeometry(w, h, end - TUNNEL_Z).translate(x, y, (end + TUNNEL_Z) / 2)), mat)
    m.receiveShadow = true
    scene.add(m)
  }
  strip(4.4, 0.5, 0, -0.2, std('#a9a498'))
  const rail = std('#dfe3e2', { metalness: 0.6, roughness: 0.35 })
  for (const x of [-0.75, 0.75]) strip(0.13, 0.2, x, 0.3, rail)
  strip(0.07, 0.07, 0, 0.3, std('#333a3c'))               // the haul cable
  const sleepers = [], posts = []
  for (let z = TUNNEL_Z; z < top; z += 1.5) sleepers.push({ x: 0, y: SLOPE * z + 0.1, z })
  instances(scene, new THREE.BoxGeometry(2.7, 0.2, 0.42), std('#6b5344'), sleepers)
  for (let z = TUNNEL_Z + 3; z < top; z += 4) for (const x of [-3.1, 3.1]) if (x > 0 || z < FENCE_END) posts.push({ x, y: SLOPE * z + 0.55, z })
  instances(scene, new THREE.BoxGeometry(0.14, 1.3, 0.14), std('#f4f2ea'), posts)
  for (const x of [-3.1, 3.1]) for (const y of [0.65, 1.1]) strip(0.07, 0.09, x, y, std('#f4f2ea'), x > 0 ? top : FENCE_END)

  // tunnel portal
  const y0 = SLOPE * TUNNEL_Z
  const face = new THREE.Shape([[-6, -2], [6, -2], [6, 8], [-6, 8]].map(a => new THREE.Vector2(...a)))
  const hole = new THREE.Path()
  hole.moveTo(-2.5, -1); hole.lineTo(2.5, -1); hole.lineTo(2.5, 3.4)
  hole.absarc(0, 3.4, 2.5, 0, Math.PI); hole.lineTo(-2.5, -1)
  face.holes.push(hole)
  const portal = new THREE.Mesh(new THREE.ExtrudeGeometry(face, { depth: 1.6, bevelEnabled: false, curveSegments: 16 }), std('#e6dfcf'))
  portal.position.set(0, y0, TUNNEL_Z)
  const black = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), new THREE.MeshBasicMaterial({ color: '#0a1418' }))
  black.position.set(0, y0 + 2.6, TUNNEL_Z + 0.1)
  scene.add(portal, black)
}

function houses(scene) {
  const walls = [], roofs = [], chimneys = [], wins = [], spots = []
  const paint = ['#fdf6e6', '#f6d98b', '#e98f73', '#8ec3c6', '#f7f7f2', '#d8e3c0', '#f0b9a4', '#6fa3b8']
  const roof = ['#a8372f', '#4b5a60', '#7d3b34', '#39525b', '#b8543c']
  for (let n = 0; n < 5000 && spots.length < 135; n++) {
    const x = between(-125, 125), z = between(-132, 6)
    if (Math.abs(x) < 13 || (x < 0 && x > -23) || (x < 0 && z > -22 && x > -42) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 9)) continue
    spots.push([x, z])
    const y = ground(x, z), w = between(5, 7), d = between(5.5, 8), h = between(3.6, 6.4), r = pick([0, 0, 0.25, -0.3, Math.PI / 2])
    walls.push({ x, y: y + h / 2 - 1.5, z, r, sx: w, sy: h + 3, sz: d, c: pick(paint) })
    roofs.push({ x, y: y + h, z, r, sx: w + 1, sy: between(2, 3), sz: d + 1, c: pick(roof) })
    chimneys.push({ x: x + w * 0.22, y: y + h + 1.6, z, r, sx: 0.8, sy: 2.6, sz: 0.8 })
    for (const s of [-1, 1]) {                             // windows on the uphill gable end
      const a = new THREE.Vector3(s * w * 0.23, 0, d / 2 + 0.03).applyAxisAngle(THREE.Object3D.DEFAULT_UP, r)
      wins.push({ x: x + a.x, y: y + h * 0.58, z: z + a.z, r, sx: 1.3, sy: 1.7, sz: 0.12 })
    }
  }
  const gable = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.5, 0], [0.5, 0], [0, 1]].map(a => new THREE.Vector2(...a))), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
  const cube = new THREE.BoxGeometry(1, 1, 1)
  instances(scene, cube, std('#fff'), walls)
  instances(scene, gable, std('#fff'), roofs)
  instances(scene, cube, std('#b5694f'), chimneys)
  instances(scene, cube, std('#29444f', { roughness: 0.3 }), wins, false)
  return spots
}

function trees(scene, spots) {
  const trunks = [], blobs = [], cones = []
  const put = (x, z, s) => {
    const y = ground(x, z)
    if (rnd() < 0.3) {
      for (let i = 0; i < 3; i++) cones.push({ x, y: y + (2.2 + i * 1.5) * s, z, r: between(0, 3), s: s * (1.25 - i * 0.3), c: pick(['#2f6b46', '#28603f', '#37754a']) })
    } else {
      // pohutukawa flower red around Christmas
      const c = rnd() < 0.2 ? ['#b8272f', '#c93a36', '#4f7f3a'] : ['#3f8040', '#4d8f43', '#357239']
      for (let i = 0; i < 3; i++) blobs.push({ x: x + between(-1.1, 1.1) * s, y: y + between(2.6, 3.9) * s, z: z + between(-1.1, 1.1) * s, r: between(0, 3), s: s * between(1.1, 1.7), c: c[i] })
    }
    trunks.push({ x, y: y + s, z, s })
  }
  for (let n = 0, k = 0; n < 6000 && k < 420; n++) {
    const x = between(-150, 150), z = between(-138, 14)
    if (Math.abs(x) < 8 || (x < 0 && x > -17) || (x < 0 && x > -26 && z > -14) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 5.6)) continue
    put(x, z, between(0.8, 1.5)); k++
  }
  const flowers = []
  for (let i = 0; i < 420; i++) {
    const x = between(-24, -4.6), z = between(-26, 17)
    flowers.push({ x, y: ground(x, z) + 0.08, z, r: between(0, 3), s: between(0.35, 0.75), c: pick(['#fff', '#fff', '#ffd95e', '#3f7d35', '#3f7d35', '#4b8c3c']) })
  }
  instances(scene, new THREE.OctahedronGeometry(0.16, 0), std('#fff'), flowers, false)
  instances(scene, new THREE.CylinderGeometry(0.22, 0.34, 3, 5), std('#6b4b38'), trunks)
  instances(scene, new THREE.IcosahedronGeometry(1.3, 0), std('#fff'), blobs)
  instances(scene, new THREE.ConeGeometry(1.8, 2.8, 6), std('#fff'), cones)
}

export function towerMaterials() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 128)
  for (let y = 5; y < 124; y += 10) for (let x = 4; x < 60; x += 10) { g.fillStyle = rnd() < 0.15 ? '#ffe2a0' : '#6b8c9b'; g.fillRect(x, y, 6, 6) }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const side = std('#fff', { map: tex }), top = std('#fff')
  return [side, side, top, top, side, side]
}

function city(scene) {
  const list = []
  for (let x = -190; x <= 190; x += 11) for (let z = -216; z <= -152; z += 13) {
    if (rnd() < 0.14) continue
    const core = Math.exp(-(((x + 25) / 75) ** 2))
    const h = between(7, 15) + core * between(4, 34)
    list.push({ x: x + between(-1, 1), y: SEA + 2 + h / 2, z, sx: between(7, 9), sy: h, sz: between(7, 10), c: pick(['#f3efe6', '#d9e3e6', '#b8ccd4', '#e7d3bb', '#9fb8c2', '#fff']) })
  }
  instances(scene, new THREE.BoxGeometry(1, 1, 1), towerMaterials(), list)
}

export function range(scene, y, z, h, color, s, { cap = 0, x0 = 0 } = {}) {
  const r = new THREE.PlaneGeometry(2600, 260, 52, 5).rotateX(-Math.PI / 2), p = r.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), d = 1 - Math.abs(p.getZ(i)) / 130
    const ridge = 0.5 + 0.28 * Math.sin(x * 0.008 * (1 + s * 0.13) + s * 2) + 0.16 * Math.sin(x * 0.023 + s) + 0.1 * rnd()
    p.setY(i, d * h * ridge - 3)
  }
  const geo = r.toNonIndexed(), q = geo.attributes.position, c = new Float32Array(q.count * 3)
  for (let i = 0; i < q.count; i += 3) {
    const top = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3
    col.set(cap && top > cap ? '#ffffff' : color)
    for (let k = 0; k < 3; k++) col.toArray(c, (i + k) * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3))
  geo.computeVertexNormals()
  const m = new THREE.Mesh(geo, std('#fff', { vertexColors: true })); m.position.set(x0, y, z)
  scene.add(m)
}

function harbour(scene) {
  const g = new THREE.PlaneGeometry(2600, 1500, 60, 40).rotateX(-Math.PI / 2).toNonIndexed()
  const n = g.attributes.position.count, c = new Float32Array(n * 3)
  for (let i = 0; i < n; i += 3) { col.set(pick(['#2a94a8', '#2d9aad', '#278ea3'])); for (let k = 0; k < 3; k++) col.toArray(c, (i + k) * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  const sea = new THREE.Mesh(g, std('#fff', { vertexColors: true, roughness: 0.5 }))
  sea.position.set(0, SEA, -900)
  scene.add(sea)

  // ranges on the far side of the harbour
  range(scene, SEA, -620, 62, '#4f8a78', 1)
  range(scene, SEA, -800, 105, '#6c9fa0', 2)
  range(scene, SEA, -1000, 150, '#8fb6bf', 3)

  // yachts and the Cook Strait ferry
  const sail = new THREE.Shape([[0, 0], [5, 0], [0, 11]].map(a => new THREE.Vector2(...a)))
  const boats = []
  for (let i = 0; i < 14; i++) boats.push({ x: between(-260, 170), y: SEA, z: between(-500, -262), s: between(0.8, 1.3), r: between(-0.4, 0.4) })
  instances(scene, new THREE.ShapeGeometry(sail).translate(0, 1.5, 0), new THREE.MeshStandardMaterial({ color: '#fff', side: THREE.DoubleSide, emissive: '#555' }), boats, false)
  instances(scene, new THREE.BoxGeometry(8, 1.6, 2.4).translate(0.5, 0.6, 0), std('#f5f3ee'), boats, false)
  const ferry = new THREE.Group()
  for (const [w, h, d, x, y, color] of [[62, 6, 12, 0, 3, '#12506b'], [58, 7, 11, 0, 9, '#fff'], [34, 5, 10, -6, 15, '#fff'], [6, 7, 5, 12, 16, '#d4121f']]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color)); b.position.set(x, y, 0); ferry.add(b)
  }
  ferry.position.set(-120, SEA, -400); ferry.rotation.y = 0.2
  scene.add(ferry)
  return ferry
}

export function sky(scene, tones, spots) {
  const g = new THREE.SphereGeometry(1900, 32, 40), p = g.attributes.position, c = new Float32Array(p.count * 3)
  const a = new THREE.Color(tones[0]), b = new THREE.Color(tones[1]), d = new THREE.Color(tones[2])
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 1900
    col.copy(a).lerp(b, smooth(t, 0.01, 0.17)).lerp(d, smooth(t, 0.13, 0.6)).toArray(c, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })))

  const clouds = new THREE.Group(), puff = new THREE.IcosahedronGeometry(1, 1)
  const mat = std('#fff', { fog: false, emissive: '#9fb9c4', emissiveIntensity: 0.45 })
  for (const [x, y, z, s] of spots) {
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(puff, mat)
      m.position.set(x + (i - 2.5) * s * 0.95, y + between(-0.15, 0.3) * s, z + between(-0.4, 0.4) * s)
      m.scale.setScalar(s * (1.05 - Math.abs(i - 2.5) * 0.24)); m.scale.y *= 0.75
      clouds.add(m)
    }
  }
  scene.add(clouds)
  return clouds
}

export function makeWorld(scene) {
  scene.fog = new THREE.Fog('#d5e6e3', 260, 1700)
  const clouds = sky(scene, ['#ffe2bd', '#a9dbea', '#3f9fce'], [[150, 118, -640, 20], [330, 60, -620, 15], [-420, 150, -700, 19], [40, 190, -760, 15], [480, 170, -760, 24]])
  terrain(scene)
  track(scene)
  trees(scene, houses(scene))
  city(scene)
  return { clouds, ferry: harbour(scene) }
}
