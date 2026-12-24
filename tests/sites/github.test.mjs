import { createHash } from 'node:crypto'
import { cases, embedded, go, meta } from '../cases.mjs'

const site = 'https://github.com/'
const avatars = 'https://avatars.githubusercontent.com/u/'
const api = 'api.github.com/repos/o/r'
const busy = { 'api.github.com/*': 403 }
const patch = '@@ -10,2 +10,2 @@ fn a\n-if (old)\n+if (new)\n {}'
const changed = (file, patch) => `diff --git a/${file} b/${file}\n${patch}\n`
const tabs = counts => `<script>{"localNavigation":${JSON.stringify(Object.entries(counts).map(([id, count]) => ({ id, count })))}}</script>`
const languages = (...list) => ({ languages: list.map(([name, percentage, color]) => ({ name, percentage, color })) })
const rust = languages(['Rust', 80.4, '#dea584'], ['C++', 19.6, '#f34b7d'])

const repository = (about, { commitCount = 42, files = [], head = {}, tabs: counts = {} } = {}) =>
  meta({ 'og:url': site + 'o/r', ...head }) + tabs(counts) +
  embedded({ refInfo: { name: 'main' }, commitCount, overviewFiles: files, sidebarAboutData: about })

cases('GitHub repositories', {
  'one lookup feeds the card, the links under it and Slack': {
    web: {
      'github.com/o/r': repository({
        description: 'A tiny library for 🦀 and 日本語', stargazerCount: 5001, forksCount: 1,
        sections: { releases: { releaseCount: 4 } },
        repo: { ownerAvatarUrl: avatars + '1?s=60&v=4' }
      }, {
        commitCount: '12,345', tabs: { issues: 5001, 'pull-requests': 0 },
        files: [{ preferredFileType: 'readme' }, { preferredFileType: 'license', tabName: 'MIT' },
          { preferredFileType: 'license', tabName: 'Apache-2.0' }]
      }),
      'github.com/o/r/_sidebar/contributors': { contributorCount: 2 },
      'github.com/o/r/_sidebar/languages': rust
    },
    'click /gh/o/r': site + 'o/r',
    'card /gh/o/r': [
      '5001 stars · 1 fork · 2 contributors · 12345 commits · 5K+ open issues · 0 open PRs',
      'MIT · Apache-2.0 · Rust 80.4% · C++ 19.6% · default branch main'
    ],
    'discord /github.com/o/r': [
      'accent #dea584', `[o/r](${site}o/r)\nA tiny library for 🦀 and 日本語`, `[${avatars}1?s=192&v=4]`,
      `[README](${site}o/r#readme)`, `[4 releases](${site}o/r/releases)`, `[12.3K commits](${site}o/r/commits)`,
      `[5K+ issues](${site}o/r/issues)`, `[0 PRs](${site}o/r/pulls)`
    ],
    'slack /gh/o/r': ['Rust 80.4%', '12345 commits', /twitter:image https:\/\/sharing\.sh\/card\/(?!.*discord)/],
    asks: { 'github.com/o/r/_sidebar/languages': 1 }
  },
  'the README sections become shortcuts': {
    web: {
      'github.com/o/r': repository({ description: 'A keyboard.', stargazerCount: 1, forksCount: 1 }, {
        files: [{ preferredFileType: 'readme', headerInfo: { toc: [
          { level: 2, text: 'Try it', anchor: 'try-it' },
          { level: 2, text: 'Install the alpha', anchor: 'install-the-alpha' },
          { level: 2, text: 'License', anchor: 'license' }
        ] } }]
      }),
      'github.com/o/r/_sidebar/*': {}
    },
    'discord /gh/o/r': [`[README](${site}o/r#readme) · [Try it](${site}o/r#try-it) · [Install the alpha](${site}o/r#install-the-alpha)`]
  },
  'artwork chosen by the project stays, with the facts beside it': {
    web: {
      'github.com/o/r': repository({
        description: 'A wallpaper engine', stargazerCount: 30, forksCount: 0, sections: { releases: { releaseCount: 18 } }
      }, {
        commitCount: 114, tabs: { issues: 2, 'pull-requests': 0 }, files: [{ preferredFileType: 'license', tabName: 'MIT' }],
        head: { 'og:image': 'https://repository-images.githubusercontent.com/42/ab-cd',
          'og:image:alt': 'Engine &amp; live preview' }
      }),
      'github.com/o/r/_sidebar/contributors': { contributorCount: 1 },
      'github.com/o/r/_sidebar/languages': rust
    },
    'discord /gh/o/r': [
      `## [o/r](${site}o/r)\nA wallpaper engine\n[https://repository-images.githubusercontent.com/42/ab-cd] Engine & live preview`,
      `[30 stars](${site}o/r/stargazers)`, `[1 contributor](${site}o/r/graphs/contributors)`,
      `[18 releases](${site}o/r/releases)`,
      `[2 issues](${site}o/r/issues)`, /Rust 80\.4%.* · MIT/, '!/card/'
    ],
    'telegram /gh/o/r': ['og:image https://repository-images.githubusercontent.com/42/ab-cd',
      '30 stars · 0 forks · 1 contributor', '!/card/']
  },
  'the card fetches the owner and three contributors and survives broken portraits': {
    web: {
      'github.com/o/r': repository({ description: 'Small', stargazerCount: 5, forksCount: 2,
        repo: { ownerAvatarUrl: avatars + '9' } }),
      'github.com/o/r/_sidebar/contributors': {
        contributorCount: 4, contributors: [1, 2, 3, 4].map(id => ({ avatarUrl: avatars + id + '?s=64&extra=ignore' }))
      },
      'github.com/o/r/_sidebar/languages': rust,
      'avatars.githubusercontent.com/u/1': go('https://example.org/avatar'),
      'avatars.githubusercontent.com/u/2': 'x'.repeat(32769)
    },
    'card /gh/o/r': ['5 stars · 2 forks · 4 contributors'],
    asks: { 'avatars.githubusercontent.com': 4, 'avatars.githubusercontent.com/u/4': 0, 'example.org': 0 }
  },
  'the API fills in for busy sidebars': {
    web: {
      'github.com/o/r': repository({ stargazerCount: 5, forksCount: 2, sections: { languages: true, contributors: true } }),
      [api + '/languages']: { Shell: 100, Rust: 300 },
      [api + '/contributors']: () => Response.json([{}], { headers: {
        Link: '<https://api.github.com/repos/o/r/contributors?per_page=1&page=125>; rel="last"'
      } })
    },
    'card /gh/o/r': ['125 authors (including anonymous) · 42 commits · Rust 75% · Shell 25%'],
    'discord /gh/o/r': ['accent #dea584']
  },
  'the API alone tells issues from pull requests': {
    web: {
      'api.github.com/repos/o/r': {
        full_name: 'o/r', stargazers_count: 7, forks_count: 0, language: 'Go', has_issues: true, open_issues_count: 8
      },
      [api + '/pulls']: [{}], [api + '/commits']: [], [api + '/languages']: { Go: 100 },
      'github.com/o/r/_sidebar/contributors': { contributorCount: 1 }
    },
    'card /gh/o/r': ['7 stars · 0 forks · 1 contributor', '7 open issues · 1 open PR', 'Go 100%'],
    'discord /gh/o/r': ['accent #00add8']
  },
  'the About panel stands in when all else is busy': {
    web: {
      'github.com/o/r/_sidebar/about': {
        repo: { isPrivate: false, visibilityLabel: 'Public' }, ownerLogin: 'O', repoName: 'r', stargazerCount: 12,
        forksCount: 3, description: 'From About'
      }
    },
    'card /gh/o/r': ['12 stars · 3 forks', '\nFrom About']
  },
  ...Object.fromEntries([
    ['private', { repo: { isPrivate: true, visibilityLabel: 'Public' }, ownerLogin: 'o', repoName: 'r' }],
    ['of unknown visibility', { repo: { isPrivate: false, visibilityLabel: null }, ownerLogin: 'o', repoName: 'r' }],
    ['another one', { repo: { isPrivate: false, visibilityLabel: 'Public' }, ownerLogin: 'o', repoName: 'different' }]
  ].map(([what, about]) => ['a repository that may be ' + what + ' has no preview', {
    web: { 'github.com/o/r/_sidebar/about': { stargazerCount: 12, ...about } }, 'discord /gh/o/r': site + 'o/r'
  }])),
  'a private repository has no preview or card even when a sidebar answers': {
    web: {
      'github.com/o/r': meta({ 'og:url': site + 'o/r', 'octolytics-dimension-repository_public': 'false' }),
      'github.com/o/r/_sidebar/contributors': { contributorCount: 4 }
    },
    'discord /gh/o/r': site + 'o/r',
    'image /card/v5/gh/o/r.png': 404
  }
})

cases('GitHub code', {
  'one source fetch feeds each selection, Slack and the whole file': {
    web: { 'raw.githubusercontent.com/o/r/dev/cli/a_b.blood': '\uFEFFnamespace sample;\r\n\r\nfn hello() {\r\n    print("</script>");\r\n}\r\n' },
    [`link ${site}o/r/blob/dev/cli%2Fa_b.blood#L3-L5`]: '/gh/o/r/b/dev/cli/a_b.blood?L3-L5',
    'click /gh/o/r/b/dev/cli/a_b.blood?L3-L5': site + 'o/r/blob/dev/cli/a_b.blood#L3-L5',
    'card /github.com/o/r/blob/dev/cli%2Fa_b.blood?L3-L5': ['Lines 3–5 of 5',
      'fn hello() {\n    print("</script>");\n}', '!namespace sample'],
    'discord /gh/o/r/b/dev/cli/a_b.blood?L3-L5': [
      `[cli/a_b.blood](${site}o/r/blob/dev/cli/a_b.blood#L3-L5)`,
      '[Raw](https://raw.githubusercontent.com/o/r/dev/cli/a_b.blood)',
      `[Blame](${site}o/r/blame/dev/cli/a_b.blood#L3-L5)`, `[History](${site}o/r/commits/dev/cli/a_b.blood)`
    ],
    'slack /gh/o/r/b/dev/cli/a_b.blood?L1': ['twitter:description namespace sample;', '!hello'],
    'card /sv/gh/o/r/b/dev/cli/a_b.blood': ['namespace sample;'],
    asks: { 'raw.githubusercontent.com': 1 }
  },
  'images, binary files and lines beyond the limit say what they are': {
    web: {
      'raw.githubusercontent.com/o/r/main/image.png': Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
      'raw.githubusercontent.com/o/r/main/bad.bin': 'private\0bytes',
      'raw.githubusercontent.com/o/r/main/README.md': '# Project\n```js\nhello()\n```\n',
      'raw.githubusercontent.com/o/r/main/big.c': 'line\n'.repeat(27000) + 'outside range'
    },
    'discord /gh/o/r/b/main/image.png': ['[https://raw.githubusercontent.com/o/r/main/image.png]'],
    'discord /gh/o/r/b/main/bad.bin': ['Binary file', '!private'],
    'card /gh/o/r/b/main/README.md': ['```js\nhello()'],
    'discord /gh/o/r/b/main/big.c?L27001': ['Open line 27001 on GitHub', '!outside range']
  },
  'text the card cannot draw stays text, other lines are drawn': {
    web: { 'raw.githubusercontent.com/o/r/dev/a.js': 'const key = "你好世界";\nnext();' },
    'discord /gh/o/r/b/dev/a.js': ['你好世界', '!/card/'],
    'image /card/v5/gh/o/r/b/dev/a.js.png': 404,
    'card /gh/o/r/b/dev/a.js?L2': ['next();']
  },
  'a Gist shows its file only when it is public and from its owner': {
    web: {
      'api.github.com/gists/123abc': { public: true, owner: { login: 'ada' },
        files: { 'lib.rs': { content: 'zero\none\ntwo' } } },
      'api.github.com/gists/123def': { public: false, owner: { login: 'ada' }, files: { 'lib.rs': { content: 'hidden' } } }
    },
    'card /gist/ada/123abc?file-lib-rs-L2': ['Line 2 of 3\none'],
    'discord /gist/ada/123def': 'https://gist.github.com/ada/123def',
    'discord /gist/someone/123abc': 'https://gist.github.com/someone/123abc'
  },
  'a Gist from its own page reads only the chosen file': {
    web: {
      'gist.github.com/ada/abcde*': { public: true, owner: 'ada', files: ['main.rs', 'file name.rs'],
        description: 'Two files', div: 'x'.repeat(9000) },
      'gist.github.com/ada/22222*': { owner: 'ada', files: ['main.rs'] },
      'gist.githubusercontent.com/*': 'one\ntwo\nthree', ...busy
    },
    'discord /gist/ada/22222': 'https://gist.github.com/ada/22222',
    [`card /gist/ada/abcde/${'a'.repeat(40)}?file-file-name-rs-L2`]: ['file name.rs · Line 2 of 3', '\ntwo'],
    asks: { 'gist.githubusercontent.com': 1 }
  }
})

const user = { login: 'user-name', avatar_url: avatars + '1?v=4' }
const pull = site + 'o/r/pull/42'

cases('GitHub discussions', {
  'a pull request, its comments, reviews and files each show their own part': {
    web: {
      [api + '/issues/comments/42']: { html_url: pull + '#issuecomment-42', user, body: 'A reply' },
      [api + '/pulls/comments/23']: { html_url: pull + '#discussion_r23', user, body: 'A review', path: 'foo.rs',
        line: 10, diff_hunk: patch },
      [api + '/pulls/42/reviews/33']: { html_url: pull + '#pullrequestreview-33', state: 'APPROVED', user, body: 'Ship it' },
      [api + '/pulls/42']: {
        title: 'Fix [the_name] 👋', body_text: 'Summary\n\n#123 is fixed', merged: true, state: 'closed', user,
        additions: 31, deletions: 1, changed_files: 1, comments: 1, review_comments: 4
      },
      'patch-diff.githubusercontent.com/raw/o/r/pull/42.diff': changed('foo.rs', patch)
    },
    'discord /gh/o/r/pr/42': [
      `[o/r](${site}o/r)`, `[Pull request #42](${pull})`, 'Merged · @user-name', '123 is fixed', '!Summary',
      `-# +31 −1 · 1 file · 5 comments · [Diff](${pull}/files) · [Commits](${pull}/commits)`
    ],
    'discord /gh/o/r/pr/42?issuecomment-42': ['\nA reply'],
    'card /gh/o/r/pr/42/files?discussion_r23': ['-if (old)\n+if (new)'],
    'discord /gh/o/r/pr/42/files?discussion_r23': ['\nA review'],
    'card /gh/o/r/pr/42?pullrequestreview-33': ['Approved'],
    'card /gh/o/r/pr/42/files': ['+1 −1', '-if (old)\n+if (new)'],
    'discord /gh/o/r/pr/45?issuecomment-42': site + 'o/r/pull/45#issuecomment-42'
  },
  'the diff follows the chosen file, from either address': {
    web: {
      'patch-diff.githubusercontent.com/raw/o/r/pull/42.diff': changed('a.rs', '@@ -1 +1 @@\n-old\n+one') +
      changed('b.rs', '@@ -7 +7 @@\n-old\n+two'),
      [api + '/pulls/43']: (_, { headers }) => headers.get('accept') === 'application/vnd.github.diff'
        ? changed('a.rs', '@@ -1 +1 @@\n-old\n+one') + changed('b.rs', '@@ -7 +7 @@\n-old\n+two') : 429
    },
    'card /gh/o/r/pr/42': ['Pull request #42 · a.rs\n-old\n+one'],
    [`card /gh/o/r/pr/43/files?diff-${createHash('sha256').update('b.rs').digest('hex')}R7`]: ['b.rs\n-old\n+two',
      'Line 7 · +1 −1', '!a.rs']
  },
  'the web page supplies the status, counts and text when the API is busy': {
    web: {
      'github.com/o/r/pull/42/files': meta({ 'og:title': 'Compare a &amp; b by Ada · Pull Request #42 · o/r',
        'og:description': 'Use a &amp;gt; b' }) +
        `<span title="Status: Merged"></span><relative-time datetime="2026-01-01T00:00:00Z"></relative-time>
        <span id="diffstat"><span class="color-fg-success">+1,231</span><span class="color-fg-danger">−1</span></span>
        <span title="o/r:main" class="commit-ref css-truncate"></span>
        <span title="Ada/r:new-feature" class="commit-ref css-truncate head-ref"></span>
        <span id="files_tab_counter" title="3"></span><span id="conversation_tab_counter" title="1"></span>`,
      'github.com/o/r/issues/7': meta({ 'og:title': 'Issue title', 'og:description': 'Cut off ...' }) +
      embedded({ payload: { issue: {
        number: 7, title: 'Issue title', body: 'The full body', author: { login: 'Lin' }, totalCommentsCount: 2, state: 'OPEN'
      } } }),
      ...busy
    },
    'card /gh/o/r/pr/42': ['Merged · @Ada · Compare a & b · 1 Jan 2026', 'main ← new-feature',
      '+1231 −1 · 3 files · 1 comment'],
    'discord /gh/o/r/pr/42': ['\nUse a \\> b'],
    'card /gh/o/r/i/7': ['Open · @Lin', '2 comments'],
    'discord /gh/o/r/i/7': ['\nThe full body', '!Cut off']
  },
  'the web page supplies only the review or reply in the link': {
    web: {
      'github.com/o/r/issues/5': embedded({ payload: { timelineItems: { edges: [
        { node: { url: site + 'o/r/issues/5#issuecomment-6', body: 'Right one', author: { login: 'Lin' } } },
        { node: { url: site + 'o/r/issues/7#issuecomment-8', body: 'Wrong issue', author: { login: 'Ann' } } }
      ] } } }),
      'github.com/o/r/pull/42': `
        <div id="pullrequestreview-33" class="js-targetable-element"><div>
          <strong><a class="author" href="/Ada">Ada</a></strong> approved these changes
          <a class="js-timestamp" href="#pullrequestreview-33"><relative-time datetime="2026-01-01T00:00:00Z"></relative-time></a>
        </div></div>
        <div id="issuecomment-88" class="js-targetable-element">
          <a class="author" href="/Sam">Sam</a>
          <a class="js-timestamp" href="#issuecomment-88"><relative-time datetime="2026-01-01T00:00:00Z"></relative-time></a>
          <div class="js-comment-body">Follow <b>up</b></div>
        </div>`,
      ...busy
    },
    'card /gh/o/r/pr/42?pullrequestreview-33': ['@Ada · Approved · 1 Jan 2026', '!Follow up', '!@Sam'],
    'card /gh/o/r/pr/42?issuecomment-88': ['@Sam · Comment · 1 Jan 2026\nFollow up'],
    'discord /gh/o/r/pr/42?pullrequestreview-3': pull + '#pullrequestreview-3',
    'card /gh/o/r/i/5?issuecomment-6': ['Right one'],
    'discord /gh/o/r/i/5?issuecomment-8': site + 'o/r/issues/5#issuecomment-8'
  },
  'a moved repository is followed once, to the same issue': {
    web: {
      [api + '/issues/1']: () => Response.json({ message: 'Moved Permanently',
        url: 'https://api.github.com/repositories/15/issues/1' }, { status: 301 }),
      'api.github.com/repositories/15/issues/1': { title: 'After move', state: 'open' },
      'github.com/o/r/issues/2': go(site + 'new/r/issues/2', 301),
      'github.com/new/r/issues/2': meta({ 'og:title': 'Moved page' }),
      'github.com/o/r/issues/3': go('https://example.org/new/r/issues/3', 301),
      'github.com/o/r/issues/4': go(site + 'new/r/issues/5', 301),
      ...busy
    },
    'card /gh/o/r/i/1': ['After move'],
    'card /gh/o/r/i/2': ['Moved page'],
    'discord /gh/o/r/i/3': site + 'o/r/issues/3',
    'discord /gh/o/r/i/4': site + 'o/r/issues/4',
    asks: { 'example.org': 0, 'github.com/new/r/issues/5': 0 }
  }
})

cases('GitHub pages', {
  'a profile shows the bio and counts from the API': {
    web: { 'api.github.com/users/ada': { login: 'ada', name: 'Ada', bio: 'Compiler engineer', public_repos: 2 } },
    'card /gh/ada': ['@ada', 'Compiler engineer', '2 public repos']
  },
  'a profile shows the bio and counts from its page': {
    web: {
      'github.com/ada': meta({ 'og:url': site + 'ada', 'og:description': 'ada has 8 repositories available.' }) +
        `<span itemprop="name">Ada</span><div data-bio-text="Code &amp; diagrams"></div>
        <a href="https://github.com/ada?tab=followers"><span class="text-bold color-fg-default">3.1k</span></a>`,
      ...busy
    },
    'card /gh/ada': ['@ada', 'Code & diagrams', '8 public repos', '3.1K followers']
  },
  'a folder lists its files from the API': {
    web: { [api + '/contents/src']: [{ name: 'lib.rs', type: 'file' }, { name: 'tests', type: 'dir' }] },
    'card /gh/o/r/tree/main/src': ['lib.rs\ntests/']
  },
  'a folder lists its files from its page': {
    web: {
      'github.com/o/r/tree/main/src': embedded({ payload: { tree: {
        items: [{ name: 'log.rs', contentType: 'file' }, { name: 'tests', contentType: 'directory' }], totalCount: 2
      } } }),
      ...busy
    },
    'card /gh/o/r/tree/main/src': ['log.rs\ntests/', '2 entries']
  },
  'a commit shows its message from the API': {
    web: { [api + '/commits/abc1234']: { sha: 'abc1234', commit: { message: 'Fix a typo' },
      stats: { additions: 1, deletions: 1 } } },
    'card /gh/o/r/c/abc1234': ['Fix a typo']
  },
  'a commit shows its first change from its page': {
    web: {
      'github.com/o/r/commit/abc1234': meta({ 'og:title': 'Ready · o/r@abc1234' }) + embedded({ payload: { commitRoute: {
        commit: { oid: 'abc1234', authors: [{ login: 'ada' }] }, headerInfo: { additions: 1, deletions: 1 },
        diffEntryData: [{ path: 'log.rs', diffLines: ['@@ -1 +1 @@', '-old', '+new'].map(text => ({ text })) }]
      } } }),
      ...busy
    },
    'card /gh/o/r/c/abc1234': ['Ready', '@ada', 'log.rs', '-old\n+new', '+1 −1']
  },
  'a comparison, a release and a discussion': {
    web: {
      [api + '/releases/tags/v1']: { name: 'Stable', tag_name: 'v1', body_text: 'First stable release' },
      'github.com/o/r/compare/a...b.diff': changed('log.rs', '@@ -1 +1 @@\n-old\n+new'),
      'github.com/orgs/ada/discussions/1': meta({ 'og:title': 'Plans · Q2 · ada · Discussion #1' }),
      ...busy
    },
    'card /gh/o/r/releases/tag/v1': ['First stable release'],
    'card /gh/o/r/compare/a...b': ['a → b', 'log.rs', '-old\n+new'],
    'card /gh/orgs/ada/discussions/1': ['Discussion #1 · Plans · Q2', '!Q2 · ada']
  }
})
