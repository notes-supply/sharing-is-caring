import { cases, meta } from '../cases.mjs'

const article = data => `<script type="application/ld+json">${JSON.stringify({ '@type': 'ScholarlyArticle', ...data })}</script>`
const mp4 = 'https://explainers.assets.alphaxiv.org/' + 'a'.repeat(64) + '.mp4'
const alpha = 'https://www.alphaxiv.org/abs/'
const overview = 'https://api.alphaxiv.org/open-graph/v1/paper/'
const crossref = message => ({ message })
const europe = result => ({ resultList: { result: [result] } })
const long = 'Context and observations. '.repeat(49) + 'Final sentence.'

const arxiv = (id, more) => meta({
  citation_arxiv_id: id, citation_title: 'A complete paper title', citation_author: 'Lee, Ana',
  citation_date: '2026/01/29', ...more
})
const alphaxiv = (id,
  video) => meta({ 'og:url': alpha + id, 'og:image': `${overview}${id}.png?v=2`, 'og:description': 'Short summary' }) +
  `<video src="${video}" aria-label="Video explainer"></video>`
const named = (id, article_id, pdf) => meta({ 'og:url': alpha + id, ...pdf && { citation_pdf_url: pdf } }) +
  article({ headline: 'Study', citation: { identifier: article_id }, abstract: 'Original.' })

cases('Research', {
  'an arXiv paper shows its abstract and the alphaXiv video about it': {
    web: { 'arxiv.org/*': arxiv('1706.03762', { citation_abstract: long }),
      'www.alphaxiv.org/*': alphaxiv('1706.03762', mp4) },
    'click /arxiv/pdf/1706.03762v1?page=8': 'https://arxiv.org/pdf/1706.03762v1#page=8',
    'click /alpha/overview/1706.03762': 'https://www.alphaxiv.org/overview/1706.03762',
    'discord /alpha/1706.03762': [
      'A complete paper title', /Ana Lee[^]*29 Jan 2026/, long, `[${mp4}]`, 'og:video ' + mp4, 'og:image ' + overview,
      /\[PDF\].*\[arXiv\]/
    ],
    'preview /alpha/overview/1706.03762': [
      'abstract ' + long, 'source https://www.alphaxiv.org/overview/1706.03762', /citation .*A complete paper title/
    ],
    'slack /alpha/1706.03762': ['A complete paper title', long],
    asks: { 'arxiv.org': 1, 'www.alphaxiv.org': 1 }
  },
  'a video from another address is replaced by the cover': {
    web: {
      'arxiv.org/*': arxiv('2601.22040', { citation_abstract: long }),
      'www.alphaxiv.org/*': alphaxiv('2601.22040', mp4.replace('alphaxiv.org', 'alphaxiv.org.example.com'))
    },
    'discord /arxiv/2601.22040': [`[${overview}2601.22040.png`, '!example.com', '!og:video', '!Short summary']
  },
  'a paper that only alphaXiv has keeps its own record and PDF': {
    web: {
      'www.alphaxiv.org/abs/2612.video-review-v2': meta({
        'og:url': alpha + '2612.video-review-v2', 'og:image': overview + '2612.video-review-v2.png?v=2',
        citation_pdf_url: alpha + '2612.video-review-v2.pdf'
      }) + article({
        headline: 'Video review', author: [{ name: 'Sam Lee' }], datePublished: '2026-12-19T00:00:00.000Z',
        citation: { identifier: '2612.video-review-v2' }, abstract: 'Original abstract.'
      })
    },
    'click /alpha/2612.video-review-v2.pdf?page=3': alpha + '2612.video-review-v2.pdf#page=3',
    'discord /alpha/2612.video-review-v2': [
      'accent #d54258', /Video review[^]*Sam Lee[^]*19 Dec 2026/, '**Abstract**\nOriginal abstract.',
      `[PDF](${alpha}2612.video-review-v2.pdf)`,
      '!arxiv.org/abs/2612'
    ],
    'preview /alpha/2612.video-review-v2?page=3': [
      `citation Sam Lee. Video review. alphaXiv. 19 Dec 2026. ${alpha}2612.video-review-v2`,
      `resources [["PDF","${alpha}2612.video-review-v2.pdf"]]`
    ]
  },
  'a record or PDF of another paper is never used': {
    web: {
      'www.alphaxiv.org/abs/2612.wrong-page': named('2612.other', '2612.wrong-page'),
      'www.alphaxiv.org/abs/2612.wrong-article': named('2612.wrong-article', '2612.other'),
      'www.alphaxiv.org/abs/2612.wrong-pdf': named('2612.wrong-pdf', '2612.wrong-pdf', alpha + '2612.other.pdf')
    },
    'discord /alpha/2612.wrong-page': alpha + '2612.wrong-page',
    'discord /alpha/2612.wrong-article': alpha + '2612.wrong-article',
    'preview /alpha/2612.wrong-pdf': ['abstract Original.', 'resources []']
  },
  'a chosen version never borrows from a later one': {
    web: {
      'arxiv.org/abs/1706.03762v1': meta({
        'og:url': 'https://arxiv.org/abs/1706.03762v1', 'og:title': 'Early title', 'og:description': 'First edition',
        citation_doi: '10.1234/other'
      }),
      'www.alphaxiv.org/*': meta({ citation_arxiv_id: '1706.03762',
        citation_pdf_url: 'https://pdfs.assets.alphaxiv.org/1706.03762v1.pdf' }) +
        article({ citation: { identifier: '1706.03762' }, headline: 'Later title', author: [{ name: 'New author' }],
          abstract: 'Later results' })
    },
    'preview /alpha/1706.03762v1': ['title Early title', 'authors []',
      /citation .*https:\/\/arxiv\.org\/abs\/1706\.03762v1\n/, '!Later', '!New author'],
    'discord /alpha/1706.03762v2': alpha + '1706.03762v2'
  },
  'a preprint shows the chosen version or the latest': {
    web: {
      'api.biorxiv.org/*': ({ pathname }) => ({
        collection: ['1', '2'].map(version => ({
          server: pathname.split('/')[2], doi: '10.1101/2019.12.19.881896', version, title: 'Edition ' + version,
          authors: 'Jim; Jane', abstract: 'Results ' + version, published: '10.1234/published'
        }))
      })
    },
    ...Object.fromEntries(['biorxiv', 'medrxiv'].flatMap(server => [
      [`discord /${server}/10.1101/2019.12.19.881896v1.full.pdf`, ['Results 1', 'Published version', '!Edition 2']],
      [`discord /${server}/10.1101/2019.12.19.881896`, ['Results 2']],
      [`preview /${server}/10.1101/2019.12.19.881896v1.full`, [
        new RegExp(`citation .*https://www\\.${server}\\.org/content/10\\.1101/2019\\.12\\.19\\.881896v1\n`), '["DOI"'
      ]]
    ]))
  },
  'a long PubMed abstract fills Discord and is whole in the record': {
    web: {
      'www.ebi.ac.uk/*': europe({
        id: '37063989', pmid: '37063989', pmcid: 'PMC10090872', source: 'MED', title: 'What did we learn?',
        doi: '10.1234/abc',
        authorList: { author: [{ firstName: 'Alex', lastName: 'Lee' }] }, journalTitle: 'Example Research', pubYear: '2021',
        citedByCount: 34, hasPDF: 'Y',
        abstractText: '<h4>Aim</h4>Read &lt;carefully&gt;.<h4>Results</h4>' + '先行研究と結果. '.repeat(280) + 'Final section.'
      })
    },
    'discord /pubmed/37063989': [
      /Alex Lee[^]*Example Research[^]*34 citations/, 'Results: 先行研究',
      '… [Full abstract](https://pubmed.ncbi.nlm.nih.gov/37063989/)',
      /\[PDF\].*\[DOI\]/, 'Final section.'
    ],
    'preview /pmc/PMC10090872': [
      'abstract Aim: Read <carefully>.\nResults: ' + '先行研究と結果. '.repeat(280) + 'Final section.',
      'citation Alex Lee. What did we learn? Example Research. 2021. https://doi.org/10.1234/abc'
    ]
  },
  'NCBI fills in for Europe PMC': {
    web: {
      'eutils.ncbi.nlm.nih.gov/*': { result: { 42: {
        uid: '42', title: 'Paper', authors: [{ name: 'Author TL' }], fulljournalname: 'Journal',
        pubtype: ['Systematic Review'],
        articleids: [{ idtype: 'doi', value: '10.1098/rsos.221550' }]
      } } },
      'www.ncbi.nlm.nih.gov/*': [{ source: 'PubMed', documents: [{ id: '42', passages: [
        { infons: { type: 'title' }, text: 'Paper' }, { infons: { type: 'abstract' }, text: 'All the findings.' }
      ] }] }]
    },
    'discord /pubmed/42': [/Author TL[^]*Systematic Review[^]*Journal[^]*All the findings\.[^]*doi\.org\/10\.1098/]
  },
  'a full text alone still names its authors in order': {
    web: {
      'www.ncbi.nlm.nih.gov/*': [{ source: 'PMC', documents: [{ id: '7', passages: [
        { infons: {
          type: 'front', 'article-id_pmc': '7', 'article-id_pmid': '42', 'article-id_doi': '10.1234/abc', year: '2021',
          name_10: 'surname:Lee;given-names:Alex', name_2: 'surname:Han;given-names:Pat'
        }, text: 'Example' },
        { infons: { type: 'abstract' }, text: 'The result.' }
      ] }] }]
    },
    'preview /pmc/PMC7': [
      'authors ["Pat Han","Alex Lee"]', 'date 2021', /citation .*https:\/\/doi\.org\/10\.1234\/abc\n/,
      '["PubMed","https://pubmed.ncbi.nlm.nih.gov/42/"]'
    ]
  },
  'a DOI keeps the structure of its abstract and the counts': {
    web: {
      'api.crossref.org/*': crossref({
        DOI: '10.1234/full', title: ['[Observations A_B].'], 'container-title': ['Journal'],
        issued: { 'date-parts': [[2023, 4]] },
        author: [{ given: 'T', family: 'Lee' }], 'is-referenced-by-count': 2, 'reference-count': 23,
        abstract: '<jats:title>Abstract:</jats:title><jats:sec><jats:title>Background</jats:title><jats:p>Here.</jats:p></jats:sec>' +
          '<jats:sec><jats:title>Methods</jats:title><jats:p>Measure <jats:italic>x</jats:italic>.</jats:p></jats:sec>'
      })
    },
    'discord /doi/10.1234/full': [
      '## \\[Observations A\\_B\\].', '[DOI](https://doi.org/10.1234/full)',
      /T Lee[^]*Apr 2023[^]*2 citations · 23 references/,
      '**Abstract**\nBackground: Here.\nMethods: Measure x.'
    ]
  },
  'a missing abstract comes only from a matching record': {
    web: {
      'api.crossref.org/*': ({ pathname }) => crossref({ DOI: pathname.slice('/works/'.length), title: ['Paper'],
        type: 'journal-article' }),
      'www.ebi.ac.uk/*': europe({
        doi: '10.1234/notice', title: 'Paper', abstractText: 'Summary.',
        pubTypeList: { pubType: ['Journal Article', 'Retracted Publication'] }
      })
    },
    'discord /doi/10.1234/notice': ['Retracted Publication', 'Summary.'],
    'preview /doi/10.1234/notice': ['publication_type Retracted Publication', /citation .*\[Retracted Publication\]/],
    'discord /doi/10.1234/another': ['Paper', '!Summary.', '!Retracted']
  },
  'software in DataCite shows its version': {
    web: {
      'api.crossref.org/*': 404,
      'api.datacite.org/*': { data: { attributes: {
        doi: '10.5281/zenodo.3727209', titles: [{ title: 'Project' }], publisher: 'Zenodo',
        types: { resourceTypeGeneral: 'Software' },
        descriptions: [{ descriptionType: 'Abstract', description: 'Release notes.' }], version: '2.1'
      } } }
    },
    'discord /doi/10.5281/zenodo.3727209': [/Software[^]*Zenodo[^]*Version 2\.1[^]*Release notes/]
  },
  'an archive item offers only the files anyone can download': {
    web: {
      'archive.org/*': ({ pathname }) => ({
        metadata: {
          identifier: pathname.split('/').pop(), title: 'Book', creator: ['Alice', 'Bob'], imagecount: '201',
          description: ['One', 'Two'],
          'access-restricted-item': pathname.endsWith('limited') ? 'true' : 'false'
        },
        files: [
          { name: 'book.pdf', format: 'Text PDF' }, { name: 'private.epub', format: 'EPUB', private: 'true' },
          { name: '../elsewhere', format: 'DjVuTXT' }
        ]
      })
    },
    'discord /archive/book': [/Alice, Bob[^]*201 scans/, 'One\n\nTwo',
      '\n[PDF](https://archive.org/download/book/book.pdf)', '!EPUB', '!elsewhere'],
    'discord /archive/limited': ['Book', '!download/'],
    'preview /archive/book/page/n3/mode/2up': [
      'source https://archive.org/details/book/page/n3/mode/2up', /citation .*https:\/\/archive\.org\/details\/book\n/
    ]
  },
  'a review shows when everyone may read it, in the old and the new API': {
    web: {
      'api2.openreview.net/*': ({ searchParams }) => {
        const id = searchParams.get('id')
        const content = { title: { value: 'Review' }, authors: { value: ['Ana'] }, abstract: { value: 'Paper body.' } }
        return { notes: id === 'legacy' ? [] : [{ id, readers: [id === 'closed' ? 'private' : 'everyone'], content }] }
      },
      'api.openreview.net/*': { notes: [{ id: 'legacy', readers: ['everyone'],
        content: { title: 'Review', authors: ['Ana'], abstract: 'Paper body.' } }] }
    },
    'discord /openreview/example': ['Review', 'Ana', 'Paper body.'],
    'discord /openreview/legacy': ['Paper body.'],
    'discord /openreview/closed': 'https://openreview.net/forum?id=closed'
  },
  'both translations come before the original abstract': {
    web: {
      'api.crossref.org/*': crossref({ DOI: '10.1234/long', title: ['Test'],
        abstract: 'English source text. '.repeat(84).trim() }),
      'translate.googleapis.com/*': ({ searchParams }) => [[[(searchParams.get('tl') === 'sv' ? 'Svenska ord. ' : 'Otro idioma. ').repeat(150)]]]
    },
    'discord /sv,es/doi/10.1234/long': [/Svenska ord[^]*Otro idioma[^]*Original\nEnglish source text[^]*Full abstract/]
  },
  'an abstract already in the language keeps all its space': {
    web: {
      'api.crossref.org/*': crossref({ DOI: '10.1234/paper', title: ['Test'], abstract: long }),
      'translate.googleapis.com/*': [[], null, 'en']
    },
    'discord /en/doi/10.1234/paper': ['**Abstract**\n' + long, '!Original']
  }
})
