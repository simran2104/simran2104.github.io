import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Rise per metre of track. Real cars have vertical ends and a floor that follows
// the hill, so every part is a box sheared by this slope rather than rotated.
export const SLOPE = 0.27

export function shear(geo) {
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + SLOPE * p.getZ(i))
  geo.computeVertexNormals()
  return geo
}

export function sign(text, w, h, { bg = null, fg = '#fff', size = 0.62 } = {}) {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = Math.round(1024 * h / w)
  const g = c.getContext('2d')
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height) }
  g.fillStyle = fg
  g.font = `800 ${c.height * size}px "Red Hat Display Variable", Arial, sans-serif`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, c.width / 2, c.height / 2, c.width * 0.94)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return new THREE.MeshStandardMaterial({ map: t, transparent: !bg, roughness: 0.6 })
}

export function makeCableCar() {
  const car = new THREE.Group()
  const L = 15, W = 3
  const red = new THREE.MeshStandardMaterial({ color: '#d4121f', roughness: 0.32, metalness: 0.05 })
  const deep = new THREE.MeshStandardMaterial({ color: '#8f0d18', roughness: 0.5 })
  const glass = new THREE.MeshStandardMaterial({ color: '#2d5462', roughness: 0.15, metalness: 0.1 })
  const dark = new THREE.MeshStandardMaterial({ color: '#1d2428', roughness: 0.8 })
  const steel = new THREE.MeshStandardMaterial({ color: '#c9d0d2', roughness: 0.4, metalness: 0.5 })
  const lamp = new THREE.MeshStandardMaterial({ color: '#fff6da', emissive: '#ffe9b0', emissiveIntensity: 1.4 })

  const box = (w, h, l, x, y, z, m, r = 0) => {
    const g = r ? new RoundedBoxGeometry(w, h, l, 4, r) : new THREE.BoxGeometry(w, h, l)
    g.translate(x, y, z)
    const mesh = new THREE.Mesh(shear(g), m)
    mesh.castShadow = mesh.receiveShadow = true
    car.add(mesh)
    return mesh
  }

  box(1.9, 0.5, L - 1.6, 0, 0.62, 0, dark)
  box(W, 1.35, L, 0, 1.45, 0, red, 0.22)                 // lower body
  box(W + 0.03, 0.14, L - 0.5, 0, 0.92, 0, deep)         // skirt line
  box(W - 0.14, 1.6, L - 0.16, 0, 2.75, 0, glass, 0.1)   // glazed saloon
  box(W, 0.5, L + 0.1, 0, 3.72, 0, red, 0.22)            // roof
  box(W - 1, 0.2, L - 3, 0, 4.03, 0, steel, 0.08)        // roof equipment
  // pillars between the windows, and doors
  const bays = 7
  for (let i = 0; i <= bays; i++) {
    const z = -L / 2 + 0.2 + i * (L - 0.4) / bays
    for (const s of [-1, 1]) box(0.14, 1.75, i % bays ? 0.2 : 0.4, s * (W / 2 - 0.07), 2.75, z, red)
  }
  for (const s of [-1, 1]) for (const z of [-3.2, 3.2]) {
    box(0.06, 2.35, 1.5, s * (W / 2 + 0.01), 2.28, z, deep)
    for (const d of [-0.36, 0.36]) box(0.08, 1.75, 0.6, s * (W / 2 + 0.02), 2.5, z + d, glass)
  }
  // both ends
  for (const e of [-1, 1]) {
    const z = e * L / 2
    for (const s of [-1, 1]) {
      box(0.2, 1.75, 0.16, s * (W / 2 - 0.1), 2.75, z - e * 0.05, red)
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20), lamp)
      l.rotation.x = Math.PI / 2
      l.position.set(s * 1.02, 1.36 + SLOPE * z, z + e * 0.02)
      car.add(l)
      box(0.025, 0.95, 0.04, s * 0.55, 2.55, z - e * 0.02, dark) // wiper
    }
    box(2.3, 0.2, 0.3, 0, 0.82, z, dark)                          // buffer
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.34), sign(e > 0 ? 'Kelburn' : 'Lambton Quay', 1.9, 0.34, { bg: '#10191d', fg: '#ffd469', size: 0.75 }))
    board.position.set(0, 3.36 + SLOPE * z, z + e * 0.04)
    if (e < 0) board.rotation.y = Math.PI
    car.add(board)
  }
  // lettering follows the slope of the body
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(4.6, 0.5)
    g.rotateY(s * Math.PI / 2)
    g.translate(s * (W / 2 + 0.012), 1.5, 0)
    car.add(new THREE.Mesh(shear(g), sign('Wellington Cable Car', 4.6, 0.5, { size: 0.8 })))
  }
  // wheels
  const wheel = new THREE.CylinderGeometry(0.36, 0.36, 0.16, 18).rotateZ(Math.PI / 2)
  for (const z of [-5.4, -4.2, 4.2, 5.4]) for (const x of [-0.75, 0.75]) {
    const w = new THREE.Mesh(wheel, steel)
    w.position.set(x, 0.4 + SLOPE * z, z)
    car.add(w)
  }
  return car
}

export function makePlane() {
  const g = new THREE.Group()
  const white = new THREE.MeshStandardMaterial({ color: '#fbfdfd', roughness: 0.45, flatShading: true })
  const red = new THREE.MeshStandardMaterial({ color: '#d4121f', roughness: 0.5, flatShading: true })
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o }
  add(new THREE.CapsuleGeometry(1, 12, 10, 24).rotateZ(Math.PI / 2), white)
  const fin = (pts, depth) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false })
  }
  for (const s of [-1, 1]) {
    add(fin([[2, 0], [-1, 0], [-4, 9 * s], [-2.8, 9 * s]], 0.22).rotateX(Math.PI / 2), white, 0, -0.2)
    add(fin([[-5, 0], [-6.6, 0], [-7.8, 3.4 * s], [-7, 3.4 * s]], 0.16).rotateX(Math.PI / 2), white, 0, 0.4)
    add(new THREE.CylinderGeometry(0.5, 0.42, 1.8, 12).rotateZ(Math.PI / 2), red, 0.4, -0.9, 3 * s)
  }
  const pane = new THREE.MeshStandardMaterial({ color: '#24424f', roughness: 0.3 })
  for (let i = 0; i < 15; i++) if (i !== 4) add(new THREE.BoxGeometry(0.3, 0.36, 1.97), pane, 4.9 - i * 0.68, 0.3)
  add(new THREE.BoxGeometry(0.7, 0.42, 1.5), pane, 6.2, 0.42).rotation.z = -0.4
  add(new THREE.CylinderGeometry(1.012, 1.012, 0.9, 24, 1, true).rotateZ(Math.PI / 2), red, -5.3)
  add(fin([[-4.6, 0.6], [-7, 0.6], [-8, 4], [-6.8, 4]], 0.2), red, 0, 0, -0.1)
  return g
}
