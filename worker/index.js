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

function withoutPreview(request, job) {
  const response = click(request, '', job, unavailable)
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export default {
  fetch(request, env, ctx) {
    const job = {
      request,
      waitUntil: task => ctx.waitUntil(task),
      post: async (path, signal) => env.POSTS.getByName(path.split('/')[1]).fetch('https://post/' + path, { signal })
    }
    return click(request, request.headers.get('User-Agent') ?? '', job, sandbox => {
      const url = new URL(request.url)
      if (['GET', 'HEAD'].includes(request.method) && url.pathname.startsWith('/media/x/')) {
        sandbox.end()
        return video(url, request, env, ctx)
      }
      return run('edge_answer', sandbox).then(([response]) => response, () => withoutPreview(request, job))
    })
  }
}
