import { inspectionBitmap } from './inspectModel.js'
import { game } from './gameMode.js'
import { english } from './language.js'

// There is only one active view at a time. Keep at most one request in
// flight and the most recent input, even during a long pinch or a slow shader.
export function mailbox(hire) {
  let worker, running, next, lastItem
  async function send() {
    if (running || !next) return
    const job = running = next
    next = null
    try {
      if (!worker) {
        worker = await hire()
        worker.onmessage = ({ data }) => data?.bitmap ? finish(data.bitmap, data.visible, data.tag) : finish(data)
        worker.onerror = worker.onmessageerror = () => {
          worker.terminate()
          worker = lastItem = null
          finish()
        }
      }
      if (job.cancelled) return finish()
      const { kind, subject } = job.frame
      if (kind === 'item' && subject !== lastItem) {
        const image = await inspectionBitmap(subject, job.image)
        if (job !== running || job.cancelled) {
          image?.close()
          if (job === running) finish()
          return
        }
        if (image) job.frame.image = image
        lastItem = subject
      }
      worker.postMessage(job.frame, job.frame.image ? [job.frame.image] : [])
    } catch {
      job.frame.image?.close()
      if (job === running) finish()
    }
  }
  function finish(picture, visible = false, tag = null) {
    const job = running
    running = null
    if (!job || job.cancelled) picture?.close()
    else job.present(picture, visible, job.frame, tag)
    send()
  }
  return {
    draw(frame, present, image) {
      next = { frame, present, image }
      send()
    },
    cancel(present) {
      if (next?.present === present) next = null
      if (running?.present === present) running.cancelled = true
    },
  }
}

// Lazy in the browser. Vite embeds the worker in the single-file edition too.
const studio = mailbox(async () => {
  const { default: Preview } = await import('./previewWorker.js?worker&inline')
  return new Preview()
})

export function previewFrames(canvas, onFrame, onFail) {
  if (!globalThis.OffscreenCanvas || !globalThis.Worker) return null
  const output = canvas.getContext('bitmaprenderer') || canvas.getContext('2d')
  if (!output) return null
  function present(bitmap, visible, frame, tag) {
    if (!bitmap) return onFail()
    if (canvas.width !== bitmap.width) canvas.width = bitmap.width
    if (canvas.height !== bitmap.height) canvas.height = bitmap.height
    if (output.transferFromImageBitmap) output.transferFromImageBitmap(bitmap)
    else {
      output.clearRect(0, 0, canvas.width, canvas.height)
      output.drawImage(bitmap, 0, 0)
      bitmap.close()
    }
    onFrame(visible, frame, tag)
  }
  return {
    draw(frame, image) { studio.draw({ ...frame, game, english }, present, image) },
    stop() { studio.cancel(present) },
  }
}
