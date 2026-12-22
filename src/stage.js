import * as THREE from 'three'
import { makeCableCar, makePlane, SLOPE } from './cablecar.js'
import { makeIndia, PLACES } from './india.js'
import { makeWorld, TUNNEL_Z } from './world.js'

/* The whole journey is one number, u. Whole numbers are stops; between them is travel.
     0 home · 1 about · [tunnel, flight to India] · 2 education · 3 Red Hat · 4 Yamaha
     5 KlearNow · [flight home, tunnel] · 6 Wellington · 7 projects · 8 skills · 9 community · 10 contact */
const TOP = -2
const CAR = { 0: TOP, 1: -38, 6: -74, 7: -56, 8: -38, 9: -20, 10: TOP }     // position on the track
const PLANE = { 2: PLACES.kurukshetra, 3: PLACES.bangalore, 4: PLACES.noida, 5: PLACES.gurugram }
const OUT = 1, BACK = 5                                                     // the two long legs
const CUT_A = 0.3, CUT_B = 0.62                                             // where those legs change scene

const { lerp, clamp, smoothstep } = THREE.MathUtils
const ease = t => t * t * (3 - 2 * t)
const V = (...a) => new THREE.Vector3(...a)

export async function createStage(canvas, fade) {
  // the car's lettering is painted to a texture, so the font has to be ready
  await Promise.race([document.fonts.load('800 40px "Red Hat Display Variable"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {})
  const calm = matchMedia('(prefers-reduced-motion: reduce)')

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 2500)

  function light(scene, ground) {
    scene.add(new THREE.HemisphereLight('#dff1fa', ground, 1.7))
    const sun = new THREE.DirectionalLight('#ffe3b8', 3.4)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 75, bottom: -75, near: 1, far: 280 })
    sun.shadow.normalBias = 0.12
    scene.add(sun, sun.target)
    return sun
  }

  const nz = new THREE.Scene()
  const { clouds, ferry } = makeWorld(nz)
  const sun = light(nz, '#8a9b62')
  sun.position.set(-70, 75, 55); sun.target.position.set(0, -14, -45)
  const car = makeCableCar(), nzPlane = makePlane()
  nz.add(car, nzPlane)

  let india = null
  function getIndia() {
    if (india) return india
    india = makeIndia()
    india.sun = light(india.scene, '#c9b070')
    india.plane = makePlane()
    india.plane.scale.setScalar(1.75)
    india.plane.traverse(o => { o.castShadow = true })
    india.scene.add(india.plane)
    return india
  }

  const view = { w: 1, h: 1, tall: false }
  const pos = V(), look = V(), a = V(), b = V()
  let paused = false, u = 0, trip = null, jump = null, idle = 0, homeZ = TOP, dir = 1, last = performance.now(), shown = nz

  // ---- shots ----
  const besideCar = (z, p, l) => {
    p.set(view.tall ? -8 : -10.5, SLOPE * z + 8.2, z + (view.tall ? 27 : 23))
    l.set(0.5, SLOPE * z + 1.1, z - 6)
  }
  function shootCar(z, camZ = z, chase = 0) {
    shown = nz
    car.position.set(0, SLOPE * z, z)
    besideCar(camZ, pos, look)
    if (chase) {
      pos.lerp(a.set(-0.2, SLOPE * z + 8.6, z + 17), chase)
      look.lerp(b.set(0, SLOPE * z - 1, z - 16), chase)
    }
  }
  function shootIndia(x, s) {
    const i = getIndia()
    shown = i.scene
    const bob = calm.matches ? 0 : Math.sin(s * 1.1)
    i.plane.position.set(x, 31 + bob * 0.7, 2)
    i.plane.rotation.set(0.34 + bob * 0.03, dir < 0 ? Math.PI : 0, 0.03)
    i.sun.position.set(x - 60, 95, 60); i.sun.target.position.set(x, 0, -35)
    pos.set(x - 4, 37, view.tall ? 82 : 68); look.set(x, 19, -34)
  }
  // Over the harbour: away towards the hills, or home towards the city
  function shootHarbour(q, outbound) {
    shown = nz
    const from = outbound ? V(70, -6, -280) : V(-330, 70, -600), to = outbound ? V(-270, 95, -640) : V(45, 4, -300)
    nzPlane.position.lerpVectors(from, to, q)
    const d = to.sub(from).multiplyScalar(dir)
    nzPlane.rotation.set(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.7, 'YZX')
    nzPlane.scale.setScalar(2)
    pos.copy(nzPlane.position).add(outbound ? a.set(58, 5 - q * 8, 36) : a.set(-52, 13, -40))
    look.copy(nzPlane.position).add(outbound ? b.set(-14, 2, -10) : b.set(12, -5, 14))
  }

  // Returns true while the Wellington plane is the subject of the shot
  function pose(s) {
    const i = Math.min(Math.floor(u + 1e-6), 10), t = clamp(u - i, 0, 1)
    const long = t > 0 && (i === OUT || i === BACK)
    let veil = 0, dark = false, open = 0
    if (long) {
      const out = i === OUT
      if (t < CUT_A) {
        const q = t / CUT_A
        if (out) shootCar(lerp(CAR[1], TUNNEL_Z - 13, q * q * (2 - q)), CAR[1], ease(Math.min(q / 0.45, 1)))
        else shootIndia(lerp(PLANE[5], 800, q * q), s)
      } else if (t < CUT_B) {
        shootHarbour((t - CUT_A) / (CUT_B - CUT_A), out)
      } else {
        const q = 1 - (t - CUT_B) / (1 - CUT_B)
        if (out) shootIndia(lerp(PLANE[2], -210, q * q), s)
        else shootCar(lerp(CAR[6], TUNNEL_Z - 10, q * q))
      }
      dark = out === t < (CUT_A + CUT_B) / 2
      veil = Math.max(0, 1 - Math.min(Math.abs(t - CUT_A), Math.abs(t - CUT_B)) / 0.035)
      open = smoothstep(Math.min(t, 1 - t), 0, 0.13)
    } else if (i >= 2 && i <= 5) {
      shootIndia(t ? lerp(PLANE[i], PLANE[i + 1], ease(t)) : PLANE[i], s)
    } else {
      const z = i === 0 ? homeZ : CAR[i]
      if (t) shootCar(lerp(z, CAR[i + 1], ease(t)), lerp(CAR[i], CAR[i + 1], ease(t)))
      else shootCar(z, CAR[i])
    }
    if (jump) { veil = 1 - Math.abs(jump.t - 1); dark = false }
    fade.style.background = dark ? '#081a22' : '#eef7f9'
    fade.style.opacity = veil

    // Slide the picture so the vehicle sits clear of the text, and centre it mid-journey
    const { w, h, tall } = view, home = 1 - Math.min(u, 1), k = 1 - open
    const x = tall ? 0 : -0.21, y = tall ? lerp(0.2, -0.2, home) : lerp(-0.07, -0.2, home)
    camera.setViewOffset(w, h, w * x * k, h * y * k, w, h)
    return long && t >= CUT_A && t < CUT_B
  }

  function resize() {
    const w = view.w = innerWidth, h = view.h = innerHeight
    view.tall = w / h < 0.9
    camera.aspect = w / h
    camera.fov = view.tall ? 52 : 40
    renderer.setSize(w, h, false)
  }
  addEventListener('resize', resize)
  resize()

  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || calm.matches) return
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5
  })

  function frame(now) {
    if (paused && !trip && !jump) { last = now; requestAnimationFrame(frame); return }
    const dt = Math.min((now - last) / 1000, 0.05), s = now / 1000; last = now
    let arrived = null
    if (trip) {
      trip.t = Math.min(trip.t + dt / trip.time, 1)
      u = lerp(trip.from, trip.to, trip.t)
      if (trip.t === 1) { arrived = trip.done; u = trip.to; trip = null; dir = 1 }
    } else if (jump) {
      jump.t += dt / 0.4
      if (jump.t >= 1) u = jump.to
      if (jump.t >= 2) { arrived = jump.done; jump = null }
    }
    if (u === 0 && !trip && !jump && !calm.matches) {
      // at home the car waits, rolls down the hill and climbs back
      idle = (idle + dt) % 44
      const t = idle < 5 ? 0 : idle < 22 ? ease((idle - 5) / 17) : idle < 25 ? 1 : idle < 42 ? 1 - ease((idle - 25) / 17) : 0
      homeZ = lerp(TOP, -62, t)
    }
    if (!pose(s)) {
      const p = calm.matches ? 0.35 : (s / 60 + 0.22) % 1
      nzPlane.position.set(lerp(300, -330, p), 27 + p * 4, -420)
      nzPlane.rotation.set(0.12, Math.PI, 0.07); nzPlane.scale.setScalar(2.6)
    }
    if (!calm.matches) {
      clouds.position.x = Math.sin(s / 90) * 60; ferry.position.x = -120 + Math.sin(s / 60) * 70
      if (india) { india.clouds.position.x = Math.sin(s / 40) * 90; for (const m of india.traffic) m.position.x = (s * 7) % 200 }
    }
    mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05
    camera.position.copy(pos); camera.position.x += mouse.sx * 3; camera.position.y -= mouse.sy * 1.6
    camera.lookAt(look)
    renderer.render(shown, camera)
    arrived?.()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  // Build India quietly once the homepage is up, so the first flight doesn't stutter
  setTimeout(() => renderer.compile(getIndia().scene, camera), 1800)

  return {
    travel(to, done) {
      const from = Math.round(u), step = to - from
      if (to === 0) idle = 0
      if (from !== 0) homeZ = TOP
      if (Math.abs(step) !== 1 || calm.matches) { jump = { t: 0, to, done }; return }
      dir = step
      const leg = Math.min(from, to), long = leg === OUT || leg === BACK
      trip = { t: 0, from, to, done, time: long ? (step > 0 ? 11 : 7) : 4 }
    },
    // land straight away at the stop we were heading for
    skip() { if (trip) trip.t = 1 },
    place(to) { u = to },
    // rest the 3D while the 30-second page covers it
    pause(on) { paused = on },
  }
}
