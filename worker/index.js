import { open, run } from './sandbox.js'

export { PublicPost } from './post.js'

const unavailable = () => new Response('Unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } })

export default {
  fetch(request, env, ctx) {
    const input = [request.method, request.url, request.headers.get('User-Agent') ?? ''].join('\n')
    const job = {
      request,
      version: env.VERSION?.id,
      waitUntil: task => ctx.waitUntil(task),
      post: (id, signal) => {
        const ask = () => env.POSTS.getByName(id).fetch('https://post/' + id, { signal })
        return ask().catch(ask)
      }
    }
    const link = () => open(input, job).call('edge_fallback')
    try {
      const sandbox = open(input, job)
      return sandbox.call('edge_redirect') ?? run('edge_answer', sandbox).catch(link).catch(unavailable)
    } catch {
      return unavailable()
    }
  }
}
