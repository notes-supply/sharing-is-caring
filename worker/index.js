import { isFull, open, run } from './sandbox.js'

export { PublicPost } from './post.js'

const unavailable = () => new Response('Unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } })

export default {
  fetch(request, env, ctx) {
    const { origin, pathname, search } = new URL(request.url)
    const input = [request.method, origin, pathname + search, request.headers.get('User-Agent') ?? ''].join('\n')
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
      const redirect = sandbox.call('edge_redirect')
      if (redirect) return redirect
      return isFull() ? sandbox.call('edge_fallback') : run('edge_answer', sandbox).catch(link).catch(unavailable)
    } catch {
      return unavailable()
    }
  }
}
