import * as THREE from 'three'
import { sign } from './cablecar.js'
import { between, instances, pick, range, rnd, sky, std, towerMaterials } from './world.js'

// The plane flies along +x. Each place sits below its stop.
export const PLACES = { kurukshetra: 0, bangalore: 190, noida: 380, gurugram: 570 }
const CUBE = new THREE.BoxGeometry(1, 1, 1)

function kit(scene, x) {
  const g = new THREE.Group()
  g.position.set(x, 0, -46)
  scene.add(g)
  const put = (geo, color, px, py, pz) => {
    const m = new THREE.Mesh(geo, typeof color === 'string' ? std(color) : color)
    m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true
    g.add(m)
    return m
  }
  return {
    put,
    box: (w, h, d, px, base, pz, color) => put(new THREE.BoxGeometry(w, h, d), color, px, base + h / 2, pz),
    tower: (w, h, d, px, pz, color, mats) => {
      const m = mats.map(a => { const b = a.clone(); b.color.set(color); return b })
      return put(new THREE.BoxGeometry(w, h, d), m, px, h / 2, pz)
    },
    dome: (r, px, y, pz, color) => {
      put(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), color, px, y, pz)
      put(new THREE.ConeGeometry(r * 0.12, r * 0.8, 6), '#e0b04a', px, y + r * 1.3, pz)
    },
    board: (text, w) => {
      for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.6, 5, 0.6), '#4a4f50', s * w * 0.4, 2.5, 27)
      put(new THREE.BoxGeometry(w + 1, 5, 0.5), '#ffd23f', 0, 6.5, 27)
      put(new THREE.PlaneGeometry(w, 4), sign(text, w, 4, { bg: '#ffd23f', fg: '#14181a', size: 0.72 }), 0, 6.5, 27.3).castShadow = false
    },
  }
}

function kurukshetra(scene) {
  const k = kit(scene, PLACES.kurukshetra), stone = '#c4654a', cream = '#f5e6cc'
  // campus block
  k.box(52, 9, 11, 0, 0, -12, stone)
  k.box(54, 1.2, 12.5, 0, 9, -12, cream)
  for (let i = 0; i < 12; i++) if (i < 5 || i > 6) k.box(2.2, 5.4, 0.4, -24.2 + i * 4.4, 1.6, -6.4, '#3c2a2c')
  k.box(12, 14, 13, 0, 0, -11.5, cream)
  k.box(5, 9, 0.6, 0, 0, -4.9, '#3c2a2c')
  k.dome(4.6, 0, 14, -11.5, '#fff6e3')
  for (const x of [-25, 25, -8, 8]) { k.box(3.4, 3, 3.4, x, 10.2, -12, cream); k.dome(2, x, 13.2, -12, stone) }
  // sacred tank with a pavilion
  k.box(48, 0.8, 24, 0, 0, 12, '#e3c9a2'); k.box(44, 0.2, 20, 0, 0.7, 12, '#3f9fb4')
  k.box(5, 1, 5, 12, 0.8, 11, cream)
  for (const a of [-1.8, 1.8]) for (const b of [-1.8, 1.8]) k.box(0.5, 3.4, 0.5, 12 + a, 1.8, 11 + b, cream)
  k.box(5.4, 0.6, 5.4, 12, 5.2, 11, cream); k.dome(2.3, 12, 5.8, 11, stone)
  k.board('Kurukshetra', 26)
}

function bangalore(scene, mats) {
  const k = kit(scene, PLACES.bangalore), granite = '#ece2cf'
  k.box(50, 3, 16, 0, 0, 4, granite)
  k.box(46, 9, 12, 0, 3, 2, granite)
  for (let i = 0; i < 14; i++) k.box(0.9, 8, 0.9, -22 + i * 3.385, 3, 9, '#fffaf0')
  k.box(48, 1.4, 15, 0, 12, 3, '#fffaf0')
  k.box(13, 5, 10, 0, 13, 2, granite); k.dome(5, 0, 18, 2, '#fff6e3')
  for (const x of [-21, 21]) { k.box(5, 2, 5, x, 13.4, 2, granite); k.dome(2.3, x, 15.4, 2, '#fff6e3') }
  k.tower(11, 38, 11, -20, -26, '#9fc3cf', mats); k.tower(10, 50, 10, -4, -32, '#cfe0e4', mats)
  k.tower(13, 32, 11, 14, -27, '#e7d3bb', mats); k.tower(9, 43, 9, 28, -34, '#8fb3c4', mats)
  k.box(9.4, 3, 9.4, 28, 43, -34, '#d4121f')
  k.board('Bengaluru', 23)
}

function noida(scene) {
  const k = kit(scene, PLACES.noida), blue = '#1f4fa8'
  k.box(50, 11, 24, 0, 0, -6, '#eef1f0'); k.box(50.4, 2, 24.4, 0, 8, -6, blue)
  const tooth = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [8.33, 0], [0, 4.5]].map(a => new THREE.Vector2(...a))), { depth: 24, bevelEnabled: false })
  for (let i = 0; i < 6; i++) k.put(tooth, '#9eb0b8', -25 + i * 8.33, 11, -18)
  for (const x of [-18, 0, 18]) k.box(8, 6, 0.4, x, 0, 6.2, '#3d4f59')
  for (const x of [17, 22]) {
    k.put(new THREE.CylinderGeometry(1.3, 1.7, 24, 12), '#e7e3da', x, 12, -23)
    k.put(new THREE.CylinderGeometry(1.45, 1.45, 2.5, 12), '#d4121f', x, 21, -23)
  }
  // finished motorcycles lined up outside
  const wheel = new THREE.TorusGeometry(0.85, 0.24, 6, 14)
  for (let i = 0; i < 9; i++) {
    const x = -22 + i * 5.5
    for (const s of [-1.25, 1.25]) k.put(wheel, '#22282b', x + s, 1.1, 14)
    k.box(2.1, 0.8, 0.6, x, 1.4, 14, blue); k.box(1.2, 0.35, 0.7, x - 0.8, 2.2, 14, '#22282b')
    k.box(0.2, 1.4, 1.1, x + 1, 1.6, 14, '#c9d0d2')
  }
  k.board('Noida', 14)
}

function gurugram(scene, mats) {
  const k = kit(scene, PLACES.gurugram)
  k.tower(12, 54, 12, -19, -22, '#8fc0d4', mats); k.tower(11, 42, 12, -4, -27, '#d9e6ea', mats)
  k.tower(13, 60, 11, 12, -26, '#a9c9d6', mats); k.tower(10, 36, 10, 27, -20, '#f0dcc2', mats)
  // metro viaduct
  k.box(150, 1.2, 4.6, 0, 8, -3, '#cfcabd')
  for (let i = -4; i < 5; i++) k.box(2, 8, 2, i * 17, 0, -3, '#bdb8ab')
  for (let i = 0; i < 4; i++) {
    const x = -12 + i * 11.4
    k.box(11, 3.4, 3, x, 9.2, -3, '#e9edef'); k.box(10, 1.2, 3.1, x, 10.8, -3, '#24424f'); k.box(11.1, 0.5, 3.15, x, 9.7, -3, '#e2a91e')
  }
  // freight, for the shipping platform built here
  const paint = ['#d4121f', '#1f6f9f', '#e2912b', '#2f8a6b', '#f1ede2']
  for (let i = 0; i < 6; i++) for (let j = 0; j < (i % 3) + 1; j++) k.box(6.4, 2.7, 2.8, -20 + i * 7.8, j * 2.75, 12, paint[(i + j * 2) % 5])
  k.board('Gurugram', 22)
}

export function makeIndia() {
  const scene = new THREE.Scene()
  scene.fog = new THREE.Fog('#f3dcb8', 240, 1300)
  const spots = []
  for (let i = 0; i < 12; i++) spots.push([-500 + i * 150, between(95, 210), between(-720, -600), between(12, 22)])
  const clouds = sky(scene, ['#ffd9a0', '#f9e3c0', '#6db9d4'], spots)
  range(scene, 0, -560, 60, '#9aa878', 1, { x0: 200 })
  range(scene, 0, -720, 150, '#a9b0a8', 2, { x0: 200 })
  range(scene, 0, -900, 270, '#b9c0c8', 3, { x0: 200, cap: 92 })

  // patchwork fields
  const g = new THREE.PlaneGeometry(2000, 800, 80, 32).rotateX(-Math.PI / 2).toNonIndexed()
  const n = g.attributes.position.count, c = new Float32Array(n * 3), col = new THREE.Color()
  for (let i = 0; i < n; i += 6) {
    col.set(pick(['#8fb04a', '#a5bd54', '#d9bd55', '#e6c95f', '#7aa343', '#c9a75a', '#95b84e']))
    for (let k = 0; k < 6; k++) col.toArray(c, (i + k) * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3))
  const land = new THREE.Mesh(g, std('#fff', { vertexColors: true }))
  land.position.set(285, 0, -290); land.receiveShadow = true
  scene.add(land)

  // the river behind the towns, and the highway in front
  const bend = x => -128 + Math.sin(x * 0.014) * 16
  const r = new THREE.PlaneGeometry(1900, 16, 120, 1).rotateX(-Math.PI / 2), p = r.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend(p.getX(i) + 285))
  const river = new THREE.Mesh(r, std('#3f9fb4', { roughness: 0.5 })); river.position.set(285, 0.2, 0)
  const road = new THREE.Mesh(new THREE.BoxGeometry(1900, 0.3, 9), std('#6f7272')); road.position.set(285, 0.1, -8)
  road.receiveShadow = true
  scene.add(river, road)
  const dashes = [], bodies = [], tops = []
  for (let x = -400; x < 1000; x += 12) dashes.push({ x, y: 0.3, z: -8, sx: 5, sy: 0.1, sz: 0.4 })
  instances(scene, CUBE, std('#fff'), dashes, false)
  for (let x = -600; x < 1000; x += between(16, 44)) {      // auto-rickshaws
    const z = -10.2
    bodies.push({ x, y: 1.3, z, sx: 3.6, sy: 1.6, sz: 2, c: '#2f8a4b' })
    tops.push({ x: x - 0.2, y: 2.6, z, sx: 3, sy: 1.2, sz: 2, c: '#ffcf33' })
  }
  const traffic = [instances(scene, CUBE, std('#fff'), bodies), instances(scene, CUBE, std('#fff'), tops)]

  for (const f of [kurukshetra, noida]) f(scene)
  const mats = towerMaterials()
  for (const f of [bangalore, gurugram]) f(scene, mats)

  // villages and trees between the landmarks
  const near = x => Object.values(PLACES).some(a => Math.abs(a - x) < 40)
  const homes = [], roofs = [], trunks = [], leaves = []
  for (let i = 0; i < 520; i++) {
    const x = between(-380, 980), z = between(-250, -20)
    if ((near(x) && z > -94) || Math.abs(z - bend(x)) < 15) continue
    if (rnd() < 0.36) {
      const w = between(5, 9), d = between(5, 8), h = pick([4, 4, 7.5, 10.5])
      homes.push({ x, y: h / 2, z, sx: w, sy: h, sz: d, c: pick(['#f7efe0', '#f2b98c', '#8fc7c4', '#f3d27a', '#e88f84', '#b9cfe6', '#fff']) })
      roofs.push({ x: x + w * 0.2, y: h + 0.9, z, sx: w * 0.4, sy: 1.8, sz: d * 0.5, c: '#e9dcc6' })
    } else {
      const s = between(0.9, 1.7)
      trunks.push({ x, y: 1.8 * s, z, s })
      for (let k = 0; k < 2; k++) leaves.push({ x: x + between(-1, 1) * s, y: between(4, 5.4) * s, z: z + between(-1, 1) * s, r: between(0, 3), s: s * between(1.3, 2), c: pick(['#4d8a3a', '#5d9a40', '#3f7a38']) })
    }
  }
  instances(scene, CUBE, std('#fff'), homes)
  instances(scene, CUBE, std('#fff'), roofs)
  instances(scene, new THREE.CylinderGeometry(0.25, 0.4, 3.6, 5), std('#7a5a40'), trunks)
  instances(scene, new THREE.IcosahedronGeometry(1.4, 0), std('#fff'), leaves)
  return { scene, clouds, traffic }
}
