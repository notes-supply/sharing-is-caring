import { cases, go, meta } from '../cases.mjs'

const hub = 'https://huggingface.co/'
const model = hub + 'Qwen/Qwen3-8B'
const file = '/resolve/main/model.safetensors?download=true'
const open = (id, more) => ({ private: false, id, ...more })

cases('Hugging Face', {
  'one model lookup covers the page, its files, Slack and the card': {
    web: {
      'huggingface.co/api/models/Qwen/Qwen3-8B': open('Qwen/Qwen3-8B', {
        disabled: false, likes: 1567, downloads: 5400000, tags: ['license:apache-2.0', 'base_model:Qwen/Qwen3-8B-Base'],
        pipeline_tag: 'text-generation', library_name: 'transformers', safetensors: { total: 8190735360,
          parameters: { BF16: 8190735360 } }
      })
    },
    [`click /hf/Qwen/Qwen3-8B${file}`]: model + file,
    [`click /${model}${file}`]: model + file,
    'card /huggingface.co/Qwen/Qwen3-8B': [
      /Qwen3-8B.*Qwen/, 'Text generation · Transformers · Safetensors · BF16 · Apache 2.0',
      '8.2B parameters · 5.4M downloads in 30 days · 1,567 likes'
    ],
    'discord /hf/Qwen/Qwen3-8B': [`[Model card](${model})`, `[Community](${model}/discussions)`,
      `[Base model](${model}-Base)`],
    [`discord /hf/Qwen/Qwen3-8B${file}`]: [`[Download file](${model}${file})`],
    'slack /hf/Qwen/Qwen3-8B': [/twitter:image https:\/\/sharing\.sh\/card\/[^ ]*\/hf\/Qwen\/Qwen3-8B\.png/,
      '5.4M downloads'],
    asks: { 'huggingface.co': 1 }
  },
  'a dataset shows its format, size and summary': {
    web: {
      'huggingface.co/api/datasets/lab/test': open('lab/test', {
        tags: ['format:parquet', 'size_categories:1K<n<10K'],
        description: 'Dataset summary\n\nQuestion answering on public documents.\n\n… See the full description on the dataset page: ...'
      })
    },
    'card /hf/datasets/lab/test/viewer/default/train?row=9': ['Parquet\n1K–10K rows'],
    'discord /hf/datasets/lab/test/viewer/default/train?row=9': [
      'Question answering', hub + 'datasets/lab/test/viewer/default/train?row=9', '!See the full description'
    ]
  },
  'a Space shows its title and state': {
    web: {
      'huggingface.co/api/spaces/lab/test': open('lab/test', {
        sdk: 'gradio', visibility: 'public', cardData: { title: 'Try me', short_description: 'Draw a flower </script>.' },
        runtime: { stage: 'SLEEPING', errorMessage: 'debug output' }
      })
    },
    'card /hf/spaces/lab/test': [/Try me.*lab\nGradio\nSleeping/],
    'discord /hf/spaces/lab/test': ['Draw a flower', '!debug output']
  },
  'a paper shows its public authors and full abstract': {
    web: {
      'huggingface.co/api/papers/1706.03762': {
        title: 'Attention Is All You Need', id: '1706.03762', authors: [{ name: 'Author' }, { name: 'Hidden', hidden: true }],
        publishedAt: '2017-06-12', summary: 'The score was 28.4. ' + 'More details '.repeat(90) + 'Final finding.',
        upvotes: 257, numTotalModels: 5
      }
    },
    'card /hf/papers/1706.03762': ['Author · 2017', '5 models · 257 upvotes', '!Hidden'],
    'discord /hf/papers/1706.03762': ['\nThe score was 28.4. ' + 'More details '.repeat(90) + 'Final finding.',
      'arxiv.org/pdf/1706.03762']
  },
  'an abstract too long for Discord is whole in the page tags': {
    web: {
      'huggingface.co/api/papers/2411.12345': {
        id: '2411.12345', title: 'Paper', summary: '日本語 "A < B" *results* </script> '.repeat(120) + 'Final finding.'
      }
    },
    'discord /hf/papers/2411.12345': [/og:description [^]*Final finding\.\n/, '…', 'arxiv.org/pdf/2411.12345'],
    'slack /hf/papers/2411.12345': ['Final finding.']
  },
  'a discussion shows its title and repository but no hidden comment': {
    web: {
      'huggingface.co/api/models/lab/test/discussions/5': {
        title: 'Better examples', num: 5, status: 'open', repo: { name: 'lab/test' }, author: { name: 'Alex' },
        events: [{ type: 'comment', data: { hidden: true, latest: { raw: 'hidden body' } } }]
      }
    },
    'card /hf/lab/test/discussions/5': ['Better examples · lab/test #5'],
    'discord /hf/lab/test/discussions/5': [hub + 'lab/test/discussions/5', '!hidden body']
  },
  'a collection leaves out private items': {
    web: {
      'huggingface.co/api/collections/org/examples': {
        owner: { name: 'org' }, title: 'Examples', private: false,
        items: [{ id: 'hidden/internal', private: true }, { id: 'org/sample', private: false, type: 'model' }]
      }
    },
    'card /hf/collections/org/examples': ['sample', '!hidden', '!internal']
  },
  'a profile is a person or an organization': {
    web: {
      'huggingface.co/api/users/jane/overview': { user: 'jane', fullname: 'Jane Doe', numModels: 4, numSpaces: 2 },
      'huggingface.co/api/organizations/Acme/overview': { name: 'Acme', fullname: 'Acme Inc.', numDatasets: 42 },
      'huggingface.co/api/*': 404
    },
    'card /hf/jane': ['Profile · Jane Doe · @jane'],
    'card /hf/Acme': [/Organization · Acme Inc[^]*42 datasets/]
  },
  'text the card cannot draw stays text': {
    web: { 'huggingface.co/api/spaces/lab/test': open('lab/test',
      { sdk: 'static', cardData: { title: '測試空間', short_description: 'Public demo' } }) },
    'discord /hf/spaces/lab/test': ['測試空間', '!/card/']
  },
  'a post shows its text and public media': {
    web: {
      'huggingface.co/posts/lab_test/123': '<div data-target="SocialPost" data-props="' + JSON.stringify({ socialPost: {
        url: '/posts/lab_test/123', author: { name: 'lab_test', fullname: 'Jane' }, rawContent: 'A small speech model.',
        numComments: 13,
        attachments: [
          { type: 'video', url: 'https://cdn-uploads.huggingface.co/test.mp4' }, { type: 'image',
            url: 'https://example.com/tracker.png' }
        ]
      } }).replaceAll('"', '&quot;') + '"></div>'
    },
    'discord /hf/posts/lab_test/123': [
      'A small speech model.', '13 replies', '[https://cdn-uploads.huggingface.co/test.mp4]', '!tracker.png'
    ]
  },
  'a blog post keeps its own cover': {
    web: { 'huggingface.co/blog/example': meta({ 'og:title': 'A new model', 'og:image': hub + 'blog/assets/cover.png' }) },
    'discord /hf/blog/example': ['A new model', `[${hub}blog/assets/cover.png]`]
  },
  'an old name leads to the new one, within the same kind': {
    web: {
      'huggingface.co/api/datasets/old': go('/api/datasets/owner/new?expand=siblings', 307),
      'huggingface.co/api/datasets/owner/new': open('owner/new', { likes: 1 }),
      'huggingface.co/api/datasets/evil': go('https://bad.example/api/datasets/owner/new', 307),
      'huggingface.co/api/datasets/switch': go('/api/models/owner/new', 307)
    },
    'card /hf/datasets/old': ['new · owner'],
    'discord /hf/datasets/evil': hub + 'datasets/evil',
    'discord /hf/datasets/switch': hub + 'datasets/switch',
    asks: { 'bad.example': 0, 'huggingface.co/api/models': 0 }
  },
  'what is private, disabled or too large sends the crawler to the original': {
    web: {
      'huggingface.co/api/datasets/private': open('a/b', { private: true }),
      'huggingface.co/api/datasets/disabled': open('a/b', { disabled: true }),
      'huggingface.co/api/spaces/owner/private': open('owner/private', { visibility: 'protected' }),
      'huggingface.co/api/datasets/large': open('a/b', { description: 'x'.repeat(200000) }),
      'huggingface.co/*': 429
    },
    ...Object.fromEntries(['datasets/private', 'datasets/disabled', 'datasets/large', 'datasets/absent',
      'spaces/owner/private']
      .map(path => ['discord /hf/' + path, hub + path]))
  }
})
