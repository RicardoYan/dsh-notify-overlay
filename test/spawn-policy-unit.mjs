// Verify Host launch policy without starting the real Windows overlay.
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import { captureSpawns } from './capture-spawns.mjs'

const calls = captureSpawns()
process.env.DSH_NOTIFY_OVERLAY_TRACE = join(tmpdir(), 'dsh-notify-overlay-test-launch.log')
const plugin = await import('../lib/index.js')
const routes = new Map()
const ctx = new Context()
ctx.provide('connection', { fetch: { register: route => {
  routes.set(route.path, route.fetch)
  return () => routes.delete(route.path)
} } })
const post = (action, body) => {
  const path = `/api/notify-overlay/${action}`
  return routes.get(path)(new Request(`http://localhost${path}`, { method: 'POST', body: JSON.stringify(body) }))
}
try {
  await ctx.plugin(plugin, { overlay: true }).await()
  for (let i = 0; i < 6; i++) await post('active', { sessionId: `s${i}`, focused: i % 2 === 0 })
  await post('theme', { dark: true })
  await post('active', { sessionId: 'target', focused: false })
  assert.equal(calls.length, 0, 'active/theme/withdraw must not launch an overlay')
  await ctx.waterfall('approval/request', { agent: { id: 'target' }, toolName: 'read' }, async () => ({ outcome: 'allow' }))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls.length, 1)
  const [{ command, messages }] = calls
  if (process.platform === 'win32') {
    assert.equal(basename(command), 'dsh-notify-overlay.exe')
    assert(messages.some(m => m.op === 'notify' && m.items[0]?.sessionId === 'target'))
    assert(messages.some(m => m.op === 'remove' && m.kind === 'approval'))
  } else {
    assert.equal(command, process.platform === 'darwin' ? 'osascript' : 'notify-send')
  }
  console.log('ok   撤下和主题更新不启动进程；后台审批只启动一次并投递')
} finally {
  await ctx.fiber.dispose()
}
