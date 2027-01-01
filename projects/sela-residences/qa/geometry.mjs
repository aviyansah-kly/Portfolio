import { homes, balcony } from '../src/homes.ts'
import assert from 'node:assert/strict'
const epsilon = 0.0001
for (const h of homes) {
  const total = h.width * (h.depth + balcony)
  assert.ok(Math.abs(h.area - total) < epsilon)
  const within = (x, z) => x >= 0 && x <= h.width + epsilon && z >= 0 && z <= h.depth + balcony + epsilon
  for (const a of h.rooms) {
    assert.ok(a.w > 0 && a.d > 0 && within(a.x, a.z) && within(a.x + a.w, a.z + a.d))
    for (const b of h.rooms) {
      if (a === b) continue
      const dx = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
      const dz = Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z)
      assert.ok(dx < epsilon || dz < epsilon, 'Overlapping rooms ' + h.code + ' ' + a.id + ' and ' + b.id)
    }
  }
  for (const s of h.walls) {
    assert.ok(within(s.x, s.z) && within(s.endX, s.endZ))
    const len = Math.hypot(s.endX - s.x, s.endZ - s.z)
    assert.ok(len > 0 && (s.x === s.endX || s.z === s.endZ))
    if (s.kind === 'door' || s.kind === 'slider') assert.ok(len >= 0.85)
  }
  for (const [key, cam] of Object.entries(h.cameras)) {
    const [x, y, z] = cam.eye
    const room = h.rooms.find((a) => x > a.x && x < a.x + a.w && z > a.z && z < a.z + a.d)
    assert.ok(y > 1.25 && y < 1.75)
    assert.equal(room?.id, { 'Living room': 'living', Balcony: 'terrace', Bedroom: 'bed1' }[key])
  }
  assert.equal(h.beds, h.rooms.filter((r) => r.id.startsWith('bed')).length)
  console.log(
    'PASS',
    h.code,
    total.toFixed(1),
    'm²',
    h.rooms.length,
    'regions',
    h.walls.length,
    'wall and opening segments',
  )
}
