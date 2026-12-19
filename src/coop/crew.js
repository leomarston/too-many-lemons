import { shirtPanel, finishShirt, sleeve, denimPanel, raisedSleeve } from './garments.js'
import { press } from './pulp.js'
import { loft, stroke, finish, bell, cutHair, accessories } from './tailor.js'
import { portrait, casting, costume, characterDesign, restyled, gameAmount } from './portrait.js'
import {
  T,
  V,
  canvas,
  group,
  ball,
  box,
  cyl,
  rod,
  ring,
  tube,
  mesh,
  bake,
  blob,
  PI,
  TAU,
  clamp,
  ease,
} from '../core.js'
import { joint, bindRig, animator, proportions } from './motion.js'
import { fruit } from '../citrus.js'
import { paperCup } from '../props.js'
import { uniforms, validGear, defaults, palette, readGear, tints, pantsColors } from './looks.js'

const { unit, thighLength, shinLength, upperLength, foreLength, rise } = proportions
const cream = 0xfff1d9,
  jeans = 0x386195,
  cuff = 0x486fa5,
  brown = 0x673721
// The pupil is painted on the curved opening. As the lids meet the opening
// crops the pupil in place, including when seen from the side.
let iris
function eyeSurface(parent) {
  if (!iris) {
    iris = canvas(128, 128, (ctx) => {
      ctx.fillStyle = '#fff4e0'
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = '#2c1b19'
      ctx.beginPath()
      ctx.ellipse(64, 64, 13.5, 18, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = '#ffffffcc'
      ctx.beginPath()
      ctx.arc(58, 55, 2.2, 0, TAU)
      ctx.fill()
    })
    iris.wrapS = iris.wrapT = T.ClampToEdgeWrapping
  }
  const shape = new T.PlaneGeometry(2, 2, 24, 10)
  const lens = mesh(parent, shape, new T.MeshLambertMaterial({ map: iris }), 0, 0, 0, false)
  lens.receiveShadow = false
  const line = stroke(
    parent,
    [
      [-18, 1, -4, 0.12],
      [-12, -1, -1, 1.5],
      [0, -2, 0, 1.9],
      [12, -1, -1, 1.5],
      [18, 1, -4, 0.12],
    ],
    0x542921,
  )
  const { position, uv, normal } = shape.attributes
  const samples = []
  for (let i = 0; i < position.count; i++) {
    const a = (position.getX(i) * PI) / 2
    samples.push([Math.sin(a), Math.cos(a), (1 + position.getY(i)) / 2])
  }
  return (blink, dx, dy) => {
    const upper = 8 + dy * 0.3
    lens.visible = blink < 0.995
    line.position.set(0, upper + 1 - (upper + 10) * blink, 10 - 3 * blink)
    line.scale.y = 0.85 + blink * 0.75
    if (!lens.visible) return
    for (let i = 0; i < samples.length; i++) {
      const [u, c, f] = samples[i]
      const x = u * 18.8
      const y = (1 - blink) * T.MathUtils.lerp(-18 * c - 1, upper - 7 * u ** 6, f) - blink * (8 + 3 * c)
      const z = 4 + 7 * c - 3 * blink * c - 0.009 * y * y
      position.setXYZ(i, x, y, z)
      normal.setXYZ(i, 0.45 * u, y * 0.022, 1)
      uv.setXY(i, 0.5 + (x - dx) / 64, 0.5 + (y - dy) / 64)
    }
    position.needsUpdate = uv.needsUpdate = normal.needsUpdate = true
  }
}

function originalHead(head, skin, style, plus) {
  const projection = [26, 22, 21, 19][style]
  const width = [15, 19, 13, 16][style]
  const face = group(head)
  const sculpt = loft(
    face,
    [
      [-107, 0, 0, 0, 25],
      [-104, 31, 38, 0, 20],
      [-93, style === 1 ? 62 : 49, 62, 0, 12],
      [-75, style === 1 ? 72 : 63, 76, 0, 8],
      [-48, 73, 83, 0, 3],
      [-26, 82, 86],
      [-8, 83, 89],
      [25, 82, 87],
      [56, 71, 75],
      [78, 49, 54],
      [89, 22, 30],
      [92, 0],
    ],
    skin,
    {
      round: 0.98,
      // Concentrate the rings at the bridge. A single continuous surface
      // rolls back under the tip and meets the upper lip.
      focus: 0.65,
      segments: 104,
      steps: 9,
      warp: (p) => {
        if (p.z <= 50) return
        if (plus) {
          // Push the cheek out slightly below the new lower eyelid.
          p.z += 2 * bell(Math.abs(p.x) - 42, 20) * bell(p.y + 34, 12)
        }
        p.z -= (plus ? 3.2 : 6) * bell(Math.abs(p.x) - 30, 20) * bell(p.y, 22)
        const h = p.y + 21
        const depth = projection * bell(h, h > 0 ? 23 : 8.5)
        const span = width * (0.72 + 0.28 * bell(h, 14))
        const edge = Math.abs(p.x) / span
        p.z += depth * Math.exp(-(edge ** 3))
      },
    },
  )
  for (const s of [-1, 1]) {
    const ear = group(face, s * 81, -17, -8)
    ear.rotation.z = -s * 0.27
    ball(ear, 0, 0, 0, 19, 25, 14, skin)
    ball(ear, s * 4, 1, 7, 11, 15, 7, new T.Color(skin).multiplyScalar(0.7))
    ball(ear, -s * 1, -4, 12, 7, 9, 4, skin)
  }
  return { face, geometry: sculpt.geometry, width }
}

function features(head, { skin, dye, hair = brown }, style, plus) {
  const { face, geometry, width } = originalHead(head, skin, style, plus)
  if (style === 2 || style === 3)
    for (const side of [-1, 1])
      for (const [x, y, z, r] of [
        [38, -29, 77, 2.8],
        [49, -26, 69, 2.3],
        [44, -35, 73, 2.2],
      ])
        ball(face, side * x, y, z, r, r, r, new T.Color(skin).multiplyScalar(0.49))
  finish(
    face,
    (x, y, z) =>
      1 -
      (z > 48 ? 0.27 * bell(Math.abs(x) - 31, 22) * bell(y - 4, 25) + 0.22 * bell(y - 58, 14) : 0) -
      0.13 * bell(y + 88, 13),
  )
  // Cool the jaw under the mouth, warm the cheeks and ear tips.
  const { position: coords, color: skinTone } = face.children[0].geometry.attributes
  for (let i = 0; i < coords.count; i++) {
    const x = Math.abs(coords.getX(i)),
      y = coords.getY(i),
      z = coords.getZ(i)
    const cheek = bell(x - 56, 22) * bell(y + 31, 17) * clamp(z / 40)
    const nose = bell(x, width) * bell(y + 20, 16) * clamp((z - 86) / 14)
    const beard = style < 2 ? clamp((-y - 52 + x * 0.44) / 27) * clamp((z + 23) / 45) * 0.2 : 0
    skinTone.setXYZ(
      i,
      skinTone.getX(i) * (1 - beard),
      skinTone.getY(i) * (1 - 0.23 * cheek - 0.6 * beard - 0.31 * nose),
      skinTone.getZ(i) * (1 - 0.12 * cheek + 0.08 * beard - 0.34 * nose),
    )
  }
  if (plus) return portrait(head, plus, geometry)
  const eyes = []
  for (const s of [-1, 1]) {
    const eye = group(head, s * 32, 0, 80)
    eye.rotation.y = s * 0.35
    eye.rotation.z = s * (style === 2 ? 0.08 : -0.045)
    const animateEye = eyeSurface(eye)
    const brow = group(head, s * 33, 24, 78)
    brow.rotation.y = s * 0.286
    stroke(
      brow,
      [
        [-s * 21, -1, 3, 1.2],
        [-s * 17, 0, 3, 6],
        [s * 5, 3, 1, 5.6],
        [s * 17, 3, -2, 4.2],
        [s * 26, -2, -6, 0.45],
      ],
      hair,
    )
    brow.children[0].material = brow.children[0].material.clone()
    eyes.push({ animateEye, brow, s })
  }
  const whiskers = group(head)
  if (style === 1)
    for (const side of [-1, 1])
      stroke(
        whiskers,
        [
          [0, -40, 90, 6],
          [side * 10, -40, 91, 11],
          [side * 24, -42, 86, 10],
          [side * 35, -47, 79, 7],
          [side * 42, -55, 72, 1],
        ],
        0xffffff,
        0.78,
      )
  finish(whiskers)
  const mouth = stroke(
    head,
    [
      [-28, -55, 79, 0.4],
      [-21, -57, 83, 2.9],
      [1, -58, 86, 3.2],
      [19, -56, 83, 2.9],
      [26, -52, 80, 0.4],
    ],
    0x281715,
  )
  const lips = mouth.geometry.attributes.position
  const rest = lips.clone()
  let currentCut
  const cuts = new Map(),
    glasses = accessories(head, dye)
  return {
    dress(gear) {
      if (!cuts.has(gear.hair)) cuts.set(gear.hair, cutHair(head, gear.hair))
      for (const [cut, groups] of cuts) for (const g of groups) g.visible = cut === gear.hair
      currentCut = cuts.get(gear.hair)
      const groups = currentCut,
        [base, top] = groups
      const tint = tints[gear.tint][1]
      for (const g of groups) for (const child of g.children) child.material.color.setHex(tint)
      for (const { brow } of eyes) {
        const m = brow.children[0]
        m.material.color.setHex(tint).lerp(new T.Color(0x301a19), 0.61)
      }
      for (const child of whiskers.children) child.material.color.setHex(tint).multiplyScalar(0.64)
      const bare = gear.hat === 3
      top.visible = bare || gear.hat === 0
      top.position.y = bare ? 0 : gear.hair === 1 ? 29 : 11
      top.scale.setScalar(bare ? 1 : gear.hair === 1 ? 0.81 : 0.93)
      base.scale.set(bare ? 1 : 0.94, bare ? 1 : 0.83, bare ? 1 : 0.9)
      glasses(gear)
    },
    gaze(t, check, run, blink, wave, impact, sour = 0, sip = 0) {
      const smile = wave * 0.97 + check * 0.26 - sour * 1.28
      mouth.scale.x = 1 - 0.5 * sip - 0.46 * sour
      for (let i = 0; i < lips.count; i++) {
        const x = rest.getX(i) / 26
        lips.setY(i, rest.getY(i) + smile * (9 * x * x + 3 * x - 1.5) + x * [1, -2, 2, -4][style])
      }
      lips.needsUpdate = true
      const [, crown, tails] = currentCut
      crown.rotation.x = 0.028 * impact
      if (tails) {
        tails.rotation.x = 0.054 * impact + 0.014 * Math.sin(3 * t)
        tails.rotation.y = 0.045 * Math.sin(t * 3.2) * wave
      }
      for (const { animateEye, brow, s } of eyes) {
        animateEye(blink, -s * 3.7 + 2 * Math.sin(t * 2.2) + check * 5, -3 * check + run * 1.4 - 2.8)
        brow.rotation.z = s * (0.13 * check + 0.12 * run) + [0.17, -0.09, -0.16, 0.11][style]
        brow.position.y =
          24 +
          (s > 0 ? 3 : -2) +
          2 * Math.sin(t * 2.4) +
          check * (s > 0 ? 7 : -2) -
          blink * 4 -
          sour * 5 +
          wave * (s > 0 ? 6 : 2)
      }
    },
  }
}
// A symmetric flat pattern wraps from the center front to the back seam.
// Leave a white gutter for the sculpted collar, hardware and embroidery.
function printFabric({ body, arms, stripe, shirt, pants, role }) {
  return canvas(512, 512, (c) => {
    const hex = (n) => '#' + new T.Color(n).getHexString()
    const fill = (color, x, y, w, h) => {
      c.fillStyle = hex(color)
      c.fillRect(x, y, w, h)
    }
    const shape = (color, points) => {
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.closePath()
      c.fillStyle = hex(color)
      c.fill()
    }
    fill(0xffffff, 0, 0, 512, 512)
    c.translate(12, 452)
    c.scale(1.8, -1.8)
    fill(body, -6, -22, 266, 271)
    if (shirt < 3 || shirt === 7) {
      shape(arms, [
        [34, 242],
        [55, 178],
        [76, 148],
        [119, 125],
        [133, 125],
        [176, 148],
        [197, 178],
        [218, 242],
      ])
    }
    if (shirt === 3) {
      shape(0x108372, [
        [-2, 7],
        [73, 7],
        [73, 49],
        [43, 85],
        [-2, 85],
      ])
      shape(0x19b19a, [
        [-2, 13],
        [69, 13],
        [69, 51],
        [41, 81],
        [-2, 81],
      ])
      shape(0x0c675f, [
        [70, 47],
        [73, 50],
        [44, 85],
        [40, 82],
      ])
    }
    if (shirt === 4 || shirt === 7) {
      if (shirt === 7) {
        shape(0xffbe45, [
          [-3, 107],
          [128, 158],
          [257, 107],
          [257, 139],
          [128, 190],
          [-3, 139],
        ])
        shape(cream, [
          [-3, 95],
          [128, 146],
          [257, 95],
          [257, 103],
          [128, 154],
          [-3, 103],
        ])
      }
      fill(shirt === 4 ? 0x342938 : 0x562046, -4, -20, shirt === 4 ? 12 : 9, 265)
      if (shirt === 7) fill(cream, -2, -20, 4, 265)
      for (const y of [4, 15]) fill(stripe, 7, y, 250, 5)
      shape(0x302138, [
        [39, 42],
        [46, 36],
        [85, 75],
        [79, 82],
      ])
      shape(cream, [
        [40, 42],
        [43, 39],
        [82, 78],
        [79, 81],
      ])
    }
    if (shirt === 5) {
      for (let y = 10; y < 190; y += 36) fill(arms, -6, y, 265, 16)
      fill(0xf44d2c, -6, 168, 265, 9)
    }
    if (shirt === 6) {
      fill(pants, -6, -22, 265, 65)
      for (const back of [false, true]) {
        c.save()
        if (back) {
          c.translate(251.33, 0)
          c.scale(-1, 1)
        }
        shape(pants, [
          [-3, 40],
          [96, 40],
          [62, 97],
          [54, 152],
          [39, 152],
          [39, 247],
          [18, 247],
          [26, 152],
          [-3, 152],
        ])
        fill(0xe2b176, -3, 146, 54, 2)
        if (!back) {
          shape(0x152139, [
            [-3, 61],
            [32, 73],
            [32, 115],
            [-3, 115],
          ])
          shape(pants, [
            [-3, 64],
            [29, 75],
            [29, 112],
            [-3, 112],
          ])
          fill(0xe2b176, -3, 106, 29, 2)
        }
        c.restore()
      }
    }
    if (role?.id === 1 || role?.id === 4 || role?.id === 7) {
      // Bowling league stripes, a printed vacation shirt and a flannel.
      fill(body, -6, -18, 266, 262)
      if (role.id === 1) {
        for (const offset of [42, 194]) {
          fill(arms, offset, -18, 28, 260)
          fill(arms, offset - 10, -18, 5, 260)
          fill(arms, offset + 33, -18, 5, 260)
        }
      } else if (role.id === 4) {
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 4; i++) {
            c.save()
            c.translate(i * 66 + 18 + 25 * (j % 2), j * 57)
            c.rotate(i * 21 + j * 9)
            for (let k = 0; k < 5; k++) {
              c.rotate(Math.PI * 0.4)
              c.fillStyle = hex((i + j) % 2 === 0 ? 0xffb943 : 0xf87942)
              c.beginPath()
              c.ellipse(0, 9, 5.5, 10, 0, 0, TAU)
              c.fill()
            }
            c.fillStyle = hex(cream)
            c.beginPath()
            c.arc(0, 0, 4, 0, TAU)
            c.fill()
            c.restore()
          }
      } else {
        for (let i = 0; i < 6; i++) {
          c.globalAlpha = 0.7
          fill(arms, i * 48, -16, 17, 255)
          fill(arms, -6, i * 48, 266, 17)
          c.globalAlpha = 0.45
          fill(stripe, i * 48 + 30, -16, 2, 255)
          fill(stripe, -6, i * 48 + 30, 266, 2)
          c.globalAlpha = 1
        }
      }
      fill(arms, -3, -16, 9, 250)
      shape(cream, [
        [-4, 224],
        [39, 237],
        [-4, 147],
      ])
      shape(arms, [
        [-4, 148],
        [39, 232],
        [64, 195],
        [45, 161],
        [34, 179],
      ])
      for (let y = 20; y < 165; y += 34) {
        c.fillStyle = hex(role.id === 1 ? 0x46232b : cream)
        c.beginPath()
        c.arc(1, y, 4, 0, TAU)
        c.fill()
      }
    }
    // Ribbing and the dip under the chin follow the real collar.
    c.beginPath()
    c.moveTo(-4, 211)
    c.quadraticCurveTo(46, 211, 79, 235)
    c.lineTo(261, 228)
    c.lineTo(261, 248)
    c.lineTo(-4, 248)
    c.fillStyle = hex(arms)
    c.fill()
  })
}
function fabric(parent, part, color) {
  const batch = group(parent)
  const panel = part(batch, color)
  finish(batch)
  if (panel) {
    const shirt = batch.children[0]
    const { position: v, color: rgb, uv } = shirt.geometry.attributes
    shirt.material.map = printFabric(color)
    const count = panel.geometry.attributes.position.count
    for (let i = 0; i < v.count; i++) {
      if (i >= count) {
        uv.setXY(i, 0.998, 0.002)
        continue
      }
      const x = Math.abs(v.getX(i)),
        y = v.getY(i),
        z = v.getZ(i)
      uv.setXY(i, (12 + 144 * Math.atan2(x, z * 1.18)) / 512, (60 + 1.8 * y) / 512)
      const ao = 1 - 0.26 * bell(y - 237, 20) - 0.11 * bell(y - 12 - 5 * Math.cos(0.06 * x), 5)
      rgb.setXYZ(i, ao, ao, ao)
    }
  }
  return batch
}
function trim(p, { body, arms, shirt, stripe, role }) {
  const raised = shirt === 7
  loft(
    p,
    [
      [224, 45, 47],
      [229, 54, 52],
      [236, 49, 48],
      [raised ? 256 : 241, 43, 44],
      [raised ? 257 : 242, 33, 32],
      [222, 29, 29],
    ],
    arms,
    {
      warp: (v, a) => (v.y -= (raised ? 9 : 14) * Math.max(0, Math.cos(a)) ** 2),
    },
  )
  if (shirt === 3) {
    loft(
      p,
      [
        [139, 0],
        [151, 55, 38],
        [193, 81, 51],
        [225, 78, 48],
        [251, 63, 38],
        [257, 51, 32],
        [230, 0],
      ],
      body,
      { warp: (v) => (v.z -= 61) },
    )
    for (const s of [-1, 1]) {
      stroke(
        p,
        [
          [s * 10, 209, 56, 8],
          [s * 55, 231, 23, 19],
          [s * 63, 227, -43, 23],
          [s * 19, 214, -66, 18],
        ],
        body,
      )
      tube(
        p,
        [
          [s * 23, 216, 58],
          [s * 22, 194, 73],
          [s * 20, 162, 78],
          [s * 26, 140 + s * 6, 73],
        ],
        3,
        cream,
      )
      ball(p, s * 26, 139 + s * 6, 73, 4, 6, 4, 0xffc653)
    }
  }
  if (shirt === 4) {
    for (const [y, z] of [
      [31, 80],
      [71, 70],
      [111, 70],
      [151, 74],
      [191, 73],
    ])
      ball(p, 0, y, z, 5.6, 5.6, 4, cream)
    for (const y of [231, 236])
      loft(
        p,
        [
          [y, 54 - (y - 231), 53 - (y - 231)],
          [y + 2.8, 52 - (y - 231), 51 - (y - 231)],
        ],
        stripe,
        { warp: (v, a) => (v.y -= 14 * Math.max(0, Math.cos(a)) ** 2) },
      )
  }
  if (role?.id === 2) {
    for (let i = -9; i <= 9; i++) {
      const a = i * 0.154
      ball(p, 53 * Math.sin(a), 192 + 39 * (1 - Math.cos(a)), 78 * Math.cos(a), 5, 5, 5, cream)
    }
    ball(p, 0, 182, 78, 9, 12, 5, 0xedb53e)
    ball(p, 0, 182, 82, 6, 9, 4, 0x1c756f)
  }
  if (shirt === 6) for (const s of [-1, 1]) ball(p, s * 36, 145, 65, 6, 6, 5, 0xffb434)
  if (shirt === 7) box(p, 0, 219, 62, 10, 21, 7, cream, 3)
  if (role ? role.player : shirt < 3 || shirt === 4 || shirt === 6) {
    const bib = shirt === 6
    const print = group(p, bib ? 0 : 43, bib ? 87 : 172, bib ? 70 : 66)
    print.rotation.set(-0.13, bib ? 0 : 0.46, 0.03)
    if (role) {
      if (shirt === 3) print.position.set(57, 161, 59)
      print.position.z += 5
      print.scale.setScalar(1.32)
      ball(print, 0, 0, -2, 17, 17, 3, 0x552327)
      ball(print, 0, 0, 0, 15.5, 15.5, 2, cream)
    }
    ball(print, 0, -3, 0, 10.5, 13, 2.9, 0xffc30c).rotation.z = -0.67
    ball(print, 7, 10, 0, 9, 4, 2, 0x328b35).rotation.z = -0.46
    ball(print, 14, 9, 0, 5, 2, 2, 0x55a231).rotation.z = 0.32
  }
}

function tee(p, color) {
  const { body } = color
  const panel = shirtPanel(
    p,
    [
      [-14, 0],
      [-13, 92, 75],
      [-9, 104, 83],
      [4, 104, 83],
      [14, 101, 79],
      [25, 102, 80],
      [49, 92, 73],
      [83, 88, 69],
      [133, 86, 71],
      [174, 87, 76],
      [202, 90, 69],
      [224, 72, 56],
      [235, 44, 43],
      [240, 0],
    ],
    body,
  )
  trim(p, color)
  return panel
}
function hands(lower, s, skin) {
  const hand = joint(lower, 'Wrist', 0, -foreLength, 0),
    free = group(hand),
    grip = group(hand),
    open = group(hand)
  for (const [g, closed, spread] of [
    [free, false],
    [grip, true],
    [open, false, true],
  ]) {
    loft(
      g,
      [
        [-52, 0],
        [-48, 14, 24],
        [-36, 21, 31],
        [-18, 23, 29],
        [2, 22, 21],
        [12, 0],
      ],
      skin,
    )
    for (let j = 0; j < 4; j++) {
      const z = 14 * j - 21,
        len = [23, 32, 34, 30][j],
        fan = (j - 1.5) * 7
      stroke(
        g,
        spread
          ? [
              [s * 7, -28, z, 9],
              [s * 8, -43, z + fan * 0.26, 8.7],
              [s * 7, -45 - len * 0.6, z + fan * 0.75, 8],
              [s * 4, -44 - len, z + fan, 6.9],
              [s, -50 - len, z + fan, 1],
            ]
          : [
              [s * 7, -28, z, 9],
              [s * 8, -44, z, 9],
              [s * 2, -46 - len * 0.6, z, 8.5],
              [-s * (closed ? 24 : 11), -44 - len * 0.84, z, 7],
              [-s * (closed ? 31 : 18), -41 - len * 0.83, z, 0.5],
            ],
        skin,
      )
    }
    stroke(
      g,
      spread
        ? [
            [0, -12, 14, 11],
            [-s * 6, -21, 25, 12],
            [-s * 10, -27, 36, 10],
            [-s * 12, -34, 47, 8],
            [-s * 13, -39, 51, 1],
          ]
        : [
            [0, -12, 14, 11],
            [-s * 12, -22, 21, 13],
            [-s * 23, -34, 24, 10],
            [-s * 28, -46, 25, 8],
            [-s * 29, -50, 24, 0.5],
          ],
      skin,
    )
    finish(g)
  }
  // Corresponding control points in the relaxed hand and grip let the
  // fingers close continuously instead of replacing the entire hand.
  const palm = free.children[0]
  const closed = grip.children[0].geometry
  for (const key of ['position', 'normal'])
    palm.geometry.morphAttributes[key] = [
      closed.attributes[key],
      open.children[0].geometry.attributes[key],
    ]
  palm.updateMorphTargets()
  hand.remove(grip, open)
  const curl = (value, spread) => {
    palm.morphTargetInfluences[0] = value * (1 - spread)
    palm.morphTargetInfluences[1] = spread
  }
  const lemon = fruit(hand, -s * 43, -39, 13, true)
  lemon.scale.setScalar(0.82 / unit)
  lemon.rotation.set(0.26, 0.22 * s, 0.23 * s)
  const cup = paperCup(hand, -s * 45, -31, 5)
  cup.scale.setScalar(0.91 / unit)
  return { hand, curl, lemon, cup }
}
function pants(hips, s, dye) {
  const thigh = joint(hips, 'Hip', s * 40, -48, 0),
    top = group(thigh)
  denimPanel(top, s, jeans)
  finish(top, (x, y) => 0.98 - 0.21 * bell(y - 38, 15))
  const shin = joint(thigh, 'Knee', 0, -thighLength, 0),
    calf = group(shin)
  loft(
    calf,
    [
      [-145, 39, 46],
      [-142, 46, 51],
      [-134, 47, 51],
      [-131, 43, 49],
    ],
    cuff,
    { warp: (p, a) => (p.y += 7 * Math.cos(a)) },
  )
  finish(calf)
  const ankle = joint(shin, 'Ankle', 0, -shinLength, 0),
    foot = group(ankle),
    rubber = 0xffebce
  loft(
    foot,
    [
      [-51, 0],
      [-50, 44, 78, 0, 17],
      [-47, 48, 83, 0, 17],
      [-32, 48, 83, 0, 17],
      [-29, 45, 79, 0, 17],
      [-29, 0],
    ],
    rubber,
    { round: 0.59 },
  )
  loft(
    foot,
    [
      [-32, 0],
      [-31, 44, 79, 0, 16],
      [-21, 44, 77, 0, 15],
      [-11, 42, 70, 0, 10],
      [5, 41, 53, 0, -5],
      [21, 40, 42, 0, -13],
      [29, 0],
    ],
    dye,
    { round: 0.67 },
  )
  for (let j = 0; j < 3; j++) {
    const h = 12 - 9 * j,
      z = 35 + 16 * j
    tube(
      foot,
      [
        [-25, h - 7, z],
        [-15, h, z + 5],
        [0, h + 2, z + 6],
        [15, h, z + 5],
        [25, h - 7, z],
      ],
      3.6,
      rubber,
    )
  }
  finish(foot, (x, y, z) => 1 - 0.34 * bell(y - 11, 16) * bell(z, 35))
  calf.children[0].geometry.scale(0.7, 1, 0.73)
  foot.children[0].geometry.scale(0.81, 1, 0.92)
  return { thigh, shin, foot: ankle, top, calf }
}
// Endpoints for the live proportion control. Each row gives body width,
// height, head size, torso length and shoe width, relative to the same actor.
// Keep the original face, hair, materials and joint rotations at every setting.
const crewBuilds = [
  [0.8, 0.96, 1.38, 0.65, 1.24],
  [0.94, 0.86, 1.31, 0.79, 1.22],
  [0.84, 1.035, 1.22, 0.88, 1.21],
  [0.87, 0.87, 1.38, 0.72, 1.23],
]
const localBuilds = [
  [0.82, 0.99, 1.3, 0.78, 1.23],
  [0.96, 0.9, 1.32, 0.86, 1.18],
  [0.88, 0.92, 1.34, 0.74, 1.2],
  [0.87, 0.94, 1.32, 0.8, 1.24],
  [0.81, 1.01, 1.26, 0.85, 1.24],
  [0.88, 0.9, 1.36, 0.76, 1.22],
  [0.91, 0.95, 1.27, 0.8, 1.23],
  [0.8, 1.005, 1.24, 0.72, 1.22],
  [0.84, 0.95, 1.35, 0.79, 1.22],
  [0.87, 0.98, 1.3, 0.81, 1.18],
]

export function crewMember(style = 0, gear = defaults, resident = -1, revised = characterDesign) {
  const root = new T.Group(),
    shadow = blob(root, 0, 0.005, 0, 0.96, 0.74)
  const role = restyled(revised) ? casting(style, resident, revised) : null
  const uniform = role || uniforms[style],
    { skin, dye } = uniform
  const model = group(root)
  // Small variations in build keep a group legible in silhouette.
  model.scale.set([1, 1.075, 0.95, 0.98][style], [1, 0.975, 1.027, 0.965][style], 1).multiplyScalar(unit)
  const originalWidth = model.scale.x
  const originalHeight = model.scale.y
  if (role) model.scale.set(role.build, role.height, 1).multiplyScalar(unit)
  const hips = joint(model, 'Pelvis', 0, 300 + rise, 0)
  const spine = joint(hips, 'Spine', 0, 36, 0)
  const chest = joint(spine, 'Chest', 0, 104, 0)
  const neck = joint(chest, 'Neck', 0, 91, 0)
  const head = joint(neck, 'Head', 0, 37, 0)
  const skull = group(head, 0, 74, 4)
  const headHeight = [0.86, 0.84, 0.88, 0.83][style]
  skull.scale.set([0.81, 0.88, 0.78, 0.8][style], headHeight, 0.85)
  if (role) {
    skull.scale.set(role.width, role.length, role.depth)
    skull.position.set(0, role.center, 0)
  }
  const face = role && !role.classic ? portrait(skull, role) : features(skull, uniform, style, role)
  const throat = group(neck)
  loft(
    throat,
    [
      [-22, 0],
      [-16, 41, 41],
      [-5, 35, 34],
      [6, 32, 32],
      [21, 34, 35],
      [42, 42, 43],
      [56, 0],
    ],
    skin,
  )
  finish(throat, (x, y) => 0.96 - 0.32 * bell(y - 16, 10))
  throat.children[0].geometry.scale(0.86, 1, 0.84)
  const limbs = [-1, 1].map((s) => {
    const shoulder = joint(chest, 'Clavicle', s * 24, 51, 0)
    const upper = joint(shoulder, 'Shoulder', s * 65, -10, 0)
    const lower = joint(upper, 'Elbow', 0, -upperLength, 0)
    const cap = joint(
      chest,
      'Sleeve',
      upper.position.x + shoulder.position.x,
      upper.position.y + shoulder.position.y,
      0,
    )
    const limb = { s, shoulder, cap, upper, lower, ...hands(lower, s, skin), ...pants(hips, s, dye) }
    for (const bone of Object.values(limb)) if (bone.isBone) bone.name += s < 0 ? '.R' : '.L'
    // Enlarge the toe box around the ankle without lifting the outsole.
    if (role?.classic) limb.foot.scale.set(1.12, 1, 1.06)
    return limb
  })
  const build = resident < 0 ? crewBuilds[style] : localBuilds[resident]
  const headRest = skull.scale.clone()
  let lastAmount
  function setProportions(amount) {
    if (revised !== 'proportions' || lastAmount === amount) return
    lastAmount = amount
    const t = clamp(amount / 100)
    const ratio = (i) => 1 + (build[i] - 1) * t
    const width = ratio(0),
      height = ratio(1),
      size = ratio(2)
    model.scale.set(originalWidth * width, originalHeight * height, unit)
    // Move the whole upper body with the shirt, leaving the leg IK intact.
    chest.position.y = 104 * ratio(3)
    // Counter the body scale before turning the head. The eyes and smile
    // keep the same proportions even when looking sideways.
    neck.scale.set(1 / width, 1 / height, 1)
    head.position.y = 37 * height
    skull.scale.copy(headRest).multiplyScalar(size)
    skull.position.y = 74 + (size - 1) * headHeight * 77
    for (const limb of limbs) limb.foot.scale.set(ratio(4), 1, 1 + t * 0.19)
    if (!head.userData.straw) head.userData.straw = V()
    head.userData.straw.set(0, -58, 88).multiply(skull.scale).add(skull.position)
  }
  const { skinBatch, skinPanel, skeleton } = bindRig(model)
  const denim = []
  for (const { thigh, shin, top, calf, s } of limbs) {
    skinPanel(top, [hips, thigh, shin], (i, p, weights) => {
      const h = p.getY(i)
      const inner = 1 - ease((s * p.getX(i) + 40) / 26)
      const belt = ease((h + 52) / 85)
      const seat = T.MathUtils.lerp(belt, 1, inner * ease((h + 63) / 40))
      const knee = ease((-h - thighLength + 44) / 88)
      weights.setXYZW(i, seat, (1 - seat) * (1 - knee), (1 - seat) * knee, 0)
    })
    skinBatch(calf, thigh, shin, 0, 37)
    denim.push(top, calf)
  }
  const sets = new Map()
  let activeSleeves
  function dress(gear) {
    if (!validGear(gear)) return
    const look = readGear(gear),
      { shirt, pants } = look
    face.dress(look)
    const wash = pantsColors[pants][1]
    const blue = new T.Color(jeans)
    for (const g of denim) {
      const c = g.children[0].material.color.setHex(wash)
      c.setRGB(c.r / blue.r, c.g / blue.g, c.b / blue.b)
    }
    const key = shirt === 6 ? shirt + '-' + pants : shirt
    if (!sets.has(key)) {
      const pal = { ...palette(style, shirt), shirt, pants: wash, role }
      if (role) costume(pal)
      const torso = fabric(hips, tee, pal)
      const cloth = torso.children[0].geometry
      const pos = cloth.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i)
        // Narrow through the belt, with more ease in the chest and shoulders.
        const cut =
          (role?.id === 1 || role?.id === 4 || role?.id === 7 ? 0.9 : 0.83) +
          0.15 * clamp((y - 74) / 87) -
          (role?.classic ? 0.094 : 0.048) * bell(y - 65, 36)
        pos.setXYZ(i, pos.getX(i) * cut, y, pos.getZ(i) * (0.84 + 0.035 * clamp(y / 200)))
      }
      finishShirt(cloth)
      skinBatch(torso, hips, spine, 46, 52, chest, 140, 64)
      const set = [torso]
      for (const { upper, lower, cap } of limbs) {
        const pattern = sleeve(upper, cloth, pal)
        const { batch, blend } = pattern
        skinPanel(batch, [spine, chest, upper, cap, lower], (i, p, weights, index, ids) => {
          const h = p.getY(i)
          const arm = blend[i] ?? 1
          if (arm === 1) {
            const elbow = ease(0.5 - (h + upperLength) / 80)
            index.setW(i, ids[4])
            weights.setXYZW(i, 0, 0, 1 - elbow, elbow)
            return
          }
          const shoulder = ease(0.5 + (h + 181 - 140) / 128)
          const roll = 0.91 * Math.sin(PI * arm)
          const trunk = (1 - roll) * (1 - arm)
          weights.setXYZW(i, trunk * (1 - shoulder), trunk * shoulder, (1 - roll) * arm, roll)
        })
        raisedSleeve(pattern, Math.sign(upper.position.x))
        set.push(batch)
      }
      sets.set(key, set)
    }
    activeSleeves = sets
      .get(key)
      .slice(1)
      .map((g) => g.children[0])
    if (role?.print) press(model)
    for (const [id, set] of sets) for (const o of set) o.visible = id === key
  }
  const animate = animator({ hips, spine, chest, neck, head, face, limbs, shadow, style, unit })
  function pose(time, options, timeline) {
    if (role?.classic && role.player) {
      const rest = options?.motion === 'run' || options?.motion === 'walk' ? 0.22 : 1
      animate(
        time,
        {
          ...options,
          manner: rest * ([0.047, -0.062, 0.023, -0.042][style] + 0.023 * Math.sin(2.8 * time)),
        },
        timeline,
      )
    } else if (role && !role.player) {
      const beat = Math.sin(time * 4.8 + resident)
      const amount = options?.sip || 0
      const tilt = [0.054, -0.064, 0.082, -0.052, 0.042, -0.041, 0.04, 0.085, 0.024, 0][resident] ?? 0
      // Keep the cup target on the live skeleton when adding a list or a nod.
      animate(
        time,
        {
          ...options,
          manner: (tilt + (role.headphones ? 0.051 * beat : 0.014 * beat)) * (1 - amount),
          pitch:
            (options?.pitch ?? 0) +
            (role.headphones ? 0.047 * beat : role.old ? 0.036 : 0) * (1 - amount),
          recoil: (options?.sour ?? 0) * (role.old ? 0.57 : role.headphones ? 1.31 : 1),
          look:
            (options?.look ?? 0) +
            (options?.sour ?? 0) * ([0.12, -0.18, 0.28, -0.12, 0.23, 0.02, -0.27, 0.11][resident] ?? 0),
        },
        timeline,
      )
    } else animate(time, options, timeline)
    for (let j = 0; j < limbs.length; j++) {
      activeSleeves[j].morphTargetInfluences[0] = limbs[j].sleeveLift
    }
    // A manual render loop can draw several poses before Three advances
    // its frame ID. Publish the bone palette in the same frame as the props.
    model.updateWorldMatrix(true, true)
    skeleton.update()
  }
  dress(validGear(gear) ? gear : defaults)
  setProportions(gameAmount)
  pose(0)
  return { root, pose, dress, skeleton, setProportions }
}
