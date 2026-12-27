// Used in standalone test processes only. No notification reaches the desktop.
import childProcess from 'node:child_process'
import { EventEmitter } from 'node:events'
import { syncBuiltinESMExports } from 'node:module'
import { PassThrough } from 'node:stream'
import { mock } from 'node:test'

export function captureSpawns() {
  const calls = []
  mock.method(childProcess, 'spawn', (command, args, options) => {
    const proc = new EventEmitter()
    const messages = []
    calls.push({ command, args, options, proc, messages })
    if (options.stdio !== 'ignore') {
      proc.stdout = new PassThrough()
      proc.stderr = new PassThrough()
      proc.stdin = { write: line => { messages.push(JSON.parse(line)); return true } }
      proc.kill = () => { proc.emit('exit', 0); return true }
      setImmediate(() => proc.stdout.write('{"op":"ready"}\n'))
    }
    return proc
  })
  syncBuiltinESMExports()
  return calls
}
