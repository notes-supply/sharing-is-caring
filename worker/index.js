import { open, run } from './sandbox.js'
import { PublicPost } from './post.js'
import { video } from './video.js'

export { PublicPost }

const unavailable = () => new Response('Unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } })

function click(request, agent, job, otherwise) {
  const sandbox = open(request.method + '\n' + request.url + '\n' + agent, job)
  try {
    if (sandbox.wasm.edge_redirect(sandbox.input, sandbox.length)) return sandbox.end()
  } catch (error) {
    sandbox.trapped(error)
    return unavailable()
  }
  return otherwise(sandbox)
}

export default {
  fetch(request, env, ctx) {
    const job = {
      request,
      waitUntil: task => ctx.waitUntil(task),
      post: id => env.POSTS.getByName(id).fetch('https://post/' + id)
    }
    return click(request, request.headers.get('User-Agent') ?? '', job, sandbox => {
      const url = new URL(request.url)
      if (['GET', 'HEAD'].includes(request.method) && url.pathname.startsWith('/media/x/')) {
        sandbox.end()
        return video(url, request, env, ctx)
      }
      return run('edge_answer', sandbox).then(([response]) => response, () => click(request, '', job, unavailable))
    })
  }
}
