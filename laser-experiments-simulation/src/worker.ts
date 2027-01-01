import { calculate, sweep, type Request, type SweepSpec } from './solver'
onmessage = (e: MessageEvent<{ request: Request; spec?: SweepSpec }>) => {
  try {
    const { request, spec } = e.data
    const job = spec ? sweep(request, spec) : calculate(request)
    let result = job.next()
    while (!result.done) result = job.next()
    postMessage({ data: result.value })
  } catch (err) {
    postMessage({ error: (err as Error).message })
  }
}
