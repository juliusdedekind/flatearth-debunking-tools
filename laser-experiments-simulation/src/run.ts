import { calculate, sweep, type Request, type SweepSpec, type Result, type SweepRow } from './solver'
declare const WORKER: string
let thread: Worker | undefined
let rev = 0
export function cancel() {
  rev++
  thread?.terminate()
  thread = undefined
}
export function run(
  request: Request,
  spec: SweepSpec | undefined,
  ok: (data: Result | SweepRow[]) => void,
  fail: (msg: string) => void
) {
  cancel()
  const id = rev
  function fallback() {
    if (id !== rev) return
    thread?.terminate()
    thread = undefined
    const job = spec ? sweep(request, spec) : calculate(request)
    function step() {
      if (id !== rev) return
      const t = performance.now()
      try {
        do {
          const item = job.next()
          if (item.done) {
            ok(item.value)
            return
          }
        } while (performance.now() - t < 10)
        setTimeout(step, 0)
      } catch (err) {
        fail((err as Error).message)
      }
    }
    step()
  }
  if (!spec && request.s.model === 'arc' && !request.s.beam) {
    fallback()
    return
  }
  try {
    const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))
    try {
      thread = new Worker(url)
    } finally {
      URL.revokeObjectURL(url)
    }
    thread.onmessage = (e) => {
      if (rev !== id) return
      thread?.terminate()
      thread = undefined
      if (e.data.error) fail(e.data.error)
      else ok(e.data.data)
    }
    thread.onerror = (e) => {
      e.preventDefault()
      fallback()
    }
    thread.postMessage({ request, spec })
  } catch {
    fallback()
  }
}
