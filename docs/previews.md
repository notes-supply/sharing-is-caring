# Links and previews

The [link builder](https://sharing.sh/) gives you a complete URL. [`POST /link`](https://sharing.sh/index.md) returns just the path. Prefix it with `https://sharing.sh`, unless it is a full address, which [some Google links](#google) give.

| Source | Example path | What Discord shows |
| --- | --- | --- |
| X | `/x/jack/20` | Post text, the post it replies to, quotes, photos, videos and link cards |
| X profiles | `/x/jack` | Name, bio, picture and banner, followers, following, posts, location and when the account was opened |
| Instagram | `/p/CmUv48DLvxd?i=2` | The caption and the second slide of a carousel |
| Instagram Reels | `/r/Dg4LBFxBQFx` | A video if Instagram supplies one, otherwise a thumbnail |
| TikTok | `/tt/scout2015/6718335390845095173` | The caption, public counts and the video, or the photos in a photo post |
| YouTube | `/jNQXAC9IVRw?t=65` | The YouTube player at 1:05 if the video allows embedding |
| YouTube posts | `/post/Ugkx…` | As much of the text as fits, pictures and likes. A poll or quiz shows its choices and how many answered, never the right answer. A linked video or playlist gets its own card. |
| YouTube Music | `/ytm/lYBUbBu4W08` | The same player. The link opens YouTube Music. Albums and playlists work too. |
| Google Search | `/google/eiffel+tower` | The words, what Wikipedia says about them, and buttons for images, videos and news |
| Google Maps | `/maps/dir/Malm%C3%B6/Lund` | A map with a pin and the name, or both ends of a route and the distance, with buttons for directions and Apple Maps |
| Wikipedia and other wikis | `/wiki/Eiffel_Tower?section=History` | The introduction, a section or the words you highlighted, with pictures and a map |
| SoundCloud | `/sc/excision/robokitty?t=83` | Artwork, artist, duration, credits and public counts. The link opens at 1:23. |
| Reddit | `/rd/1b82ahh/comment/ktqi0g4` | Discussion title and subreddit, and the video if the post has one. A comment shows its author when available. Open the link to read it. |
| Bluesky | `/b/bsky.app/3n4dna47nzk2g` | Post text, the post it replies to, photos, link cards and video thumbnails |

A reply on X or Bluesky shows the start of the post it answers above it, with its first picture next to it. Discord gets up to 200 bytes of that post. Other chat apps get it as a line below the text, as long as their description has room. Pictures that the site marks as sensitive are left out. The names X puts in front of a reply are dropped, because the line above says who it goes to. In a thread by one author the line reads **Earlier in this thread**.

Sometimes the other post is not available: it was deleted, it is private, or only X's public pages could be read, as on a standalone server. X then still tells who the reply goes to. Bluesky does not, so the preview says **another post**.

When X includes a quoted post or repost, Discord shows its author, text and media below the post you shared. Each author links to their own post. Counts belong to the post you shared. A second nested quote or an unavailable post stays a link when X supplies its ID.

An X profile leads with the name in every app. Discord shows the banner as well, other apps only the picture. A private account shows what X shows everyone: the name, the bio and the numbers. Tabs such as `/jack/media` have no short link.

## Google

Google answers our server with a robot check for searches and maps. So the previews never ask Google and have no ratings or opening hours. A search keeps its words and its tab. A map keeps the name, the position and Google’s own number for the place, so it opens the right one. Directions keep their stops and the way of travel.

The server draws the map itself, from [OpenStreetMap](https://www.openstreetmap.org/copyright) data that [OpenFreeMap](https://openfreemap.org/) hands out for free and without limits. Links from the phone app have only a name and Google’s number, which contains [roughly where the place is](http://s2geometry.io/devguide/s2cell_hierarchy). The server takes the position from Wikipedia, or looks the address up in [Photon](https://photon.komoot.io/). The name, or the street and house number, has to match, and a hit too far from the rough position is thrown out. If nothing fits, the map shows a circle around the rough position and says **Approximate area**, never a pin that may be wrong. A link without a rough position gets no map then. For directions it looks up both ends and draws a straight line, because it does not know the route. If it does not find both, there is no map. If the link leaves out the start, the map shows only the destination.

If [Wikipedia](https://www.mediawiki.org/wiki/API:Main_page) has an article with exactly the name of the place or the words of the search, its first sentences and picture come along. A place’s article must also lie within 3 km of the pin, or further away if the link is zoomed out, because the middle of a country is not the same for everyone.

`google.com/url`, `google.com/amp` and `google.com/imgres` carry the real address, so the shortener takes it out by itself. For `google.com/goto`, `share.google`, `maps.app.goo.gl` and `goo.gl/maps` the server asks Google once and remembers the answer for a day. If the page behind a link is on a site we know, you get its usual sharing.sh link. Otherwise you get its own clean address, never a sharing.sh link, because that would let anyone hide a page behind our name.

## Wikipedia and other wikis

| Link | Preview |
| --- | --- |
| [Article](https://sharing.sh/wiki/Eiffel_Tower) | As much of the introduction as fits, its pictures, and a map if the article has a position |
| [Section](https://sharing.sh/wiki/Eiffel_Tower?section=Etymology) | The text and pictures of that section |
| [Highlighted text](https://sharing.sh/wiki/Eiffel_Tower?text=Its%20base%20is%20square) | The paragraph from the page, with your words in bold |
| [Picture or video](https://sharing.sh/commons.wikimedia.org/wiki/File:Tour_Eiffel_Wikimedia_Commons.jpg) | The file, its description, author and license |
| [Word](https://sharing.sh/en.wiktionary.org/wiki/serendipity) in Wiktionary | What it means in English, or in the language you linked to |

To link to highlighted text, select it in Chrome, Edge or Safari and choose **Copy link to highlight**. The preview shows the words only if they really are on the page. Otherwise it shows the introduction, so nobody can make Wikipedia say something it does not.

English Wikipedia is `/wiki/…` and other languages put their code first, as in [`/wiki/sv:Malmö`](https://sharing.sh/wiki/sv:Malm%C3%B6). A language code before that, as in `/sv/wiki/Malmö`, translates the preview instead. Every other wiki keeps its address: `/en.wiktionary.org/wiki/…`. Brackets and a dot at the end of a title are written as `%28`, `%29` and `%2E`, because many chat apps cut them off.

Wikipedia, Wiktionary, Wikivoyage, Wikiquote, Wikibooks, Wikisource, Wikinews and Wikiversity work in every language. So do Wikimedia Commons, Wikidata, Wikispecies, MediaWiki.org, Fandom, wiki.gg, ArchWiki, Bulbapedia and the wikis of Minecraft, RuneScape, Stardew Valley, Gentoo, NixOS and OpenStreetMap. Only wikis on this list work, because a link to any page would let anyone hide it behind our name. `w.wiki` links work if they lead to one of them.

The server reads the ordinary page, as Wikimedia [asks of robots](https://wikitech.wikimedia.org/wiki/Robot_policy), and stops at the first heading if it only needs the introduction. Fandom only lets robots use its API. Notes, boxes, tables and pronunciations are left out. Formulas become plain text, such as `e^(iπ) + 1 = 0`. Drawings are usually black on nothing, which can’t be seen in dark mode, so the server puts them on white paper.

## What survives shortening

The browser form and API rebuild the link from the post ID, any required account name and the options below. This drops tracking parameters such as `si`, `s`, `igsh`, `cnvx` and `utm_source`. YouTube links keep the playlist, index and highlighted comment. A SoundCloud timestamp such as `#t=1:23` becomes `?t=83` for chat and returns to a timestamp when opened. Opening a link still takes you to the original platform, where its usual cookies and analytics apply.

Keep the query string when you paste a link. The shortener converts `t=1m5s` to `t=65` and `img_index=2` to `i=2`. An X link to a specific attachment ends with a selector, as in `/x/elonmusk/1585341984679469056/v1`. So does a FxBluesky or VixBluesky link that picks a picture, as in `/b/nicholaskole.bsky.social/3moxuigdrfc2f/p2`. A language at the end of such a link moves to the front.

You can also replace the hostname with `sharing.sh` or paste a full URL after `https://sharing.sh/`. The shortener accepts FixupX, FixVX, FxTwitter, VxTwitter, ddInstagram, uuInstagram, FxBluesky, xsky.app and VixBluesky (`bskx.app` and `bskyx.app`) links, also with letters in front that choose a layout, as in `g.bskx.app`.

In browsers with WebMCP, [`create_share_link`](https://sharing.sh/llms.txt) returns the full link without changing the clipboard.

## GitHub

Paste a public file URL into the builder. **Choose lines** lets you select a range without visiting GitHub again. If you already highlighted lines on GitHub, paste the URL as it is.

| GitHub link | Preview |
| --- | --- |
| [Repository](https://sharing.sh/gh/notes-supply/sharing-is-caring) | Description, stars, forks, contributors, commits, open issues and pull requests, plus GitHub’s language breakdown |
| [File](https://github.com/anomalyco/thorn/blob/dev/cli/ui.blood#L21-L23) or public Gist | Code with line numbers, syntax colors and the selected range highlighted. Image files show the original image. |
| [Pull request](https://github.com/react/react/pull/13502) | Status, who merged or closed it, the text, lines added and removed, files changed, commits and comments, plus its pictures, GIFs and videos |
| [Files changed](https://github.com/react/react/pull/13502/files), commit or comparison | A short diff from the first changed text file or the change you linked to |
| Issue, discussion or release | The title, the text and its pictures, GIFs and videos. A closed issue says who closed it and which pull request or commit did |
| Issue comment or pull request review | The comment and, for inline reviews, the surrounding change |
| Folder or profile | A directory listing or the public bio |

When editing a file link in chat, insert `sharing.sh/` after `https://` and change `#L21-L23` to `?L21-L23`. Chat apps omit fragments when fetching previews. The builder makes this change for you and the redirect puts the highlight back. Use a commit permalink to keep the selection stable as the branch changes.

A repository gets a card like GitHub’s own: name, description, the owner’s picture and a strip of its languages. Ours also counts commits, names the most-used language and knows Blood. Discord, Slack and the other apps show the same picture, and its description lists the facts for screen readers. Discord’s phone app puts an **ALT** button over the lower left corner, so nothing is written there.

A pull request’s card draws its history: one dot for each commit, or their number above five, on a line that joins the base branch once it is merged. The bubble on an issue’s card holds the number of comments. Discord on a computer crops wide pictures on the right, so every card for Discord except a repository’s is tall enough to stay whole.

Discord shows as much of the text as its limit allows, then up to ten pictures, GIFs and videos that GitHub hosts or passes on. Badges, buttons and small icons are left out. GitHub’s own links to uploads stop working after five minutes, so the preview uses the lasting ones. Other apps get the pictures after the card.

The repository card leaves out emoji. Discord also shows a description as text above the picture if it has a link, is too long for the card or uses letters that the card’s font can’t draw.

Buttons under a GitHub or Hugging Face preview open its parts, such as releases, open issues, pull requests or the README’s chapter on how to get started. A repository has three at most, so they fit in one row. Discord allows 512 characters in a button’s address, so longer links have none.

Repositories with a custom social preview on GitHub keep that image. Discord shows the available counts, license and top languages below the artwork. For example, [frame-rust](https://sharing.sh/gh/aliumutidiz/frame-rust) shows the project’s own screenshot.

The accent follows GitHub’s color for the most-used language. If GitHub reports no language, the accent stays mint. The strip shows the proportions.

GitHub [does not count Blood yet](https://github.com/github-linguist/linguist/pull/8427), so the server adds it. When a repository’s page mentions Blood, it reads the file sizes from [GitHub’s API](https://docs.github.com/en/rest/git/trees) and the marks in `.gitattributes`. Copied, generated and example files do not count. A project that files its `.blood` files under another language, such as `linguist-language=Rust`, gets them back as Blood. If the API does not answer, the strip shows what GitHub reports.

GitHub caps large issue and pull request counts at **5K+**.

Discord and Slack can display a PNG drawn from the public content. Short selections include a few surrounding lines in gray. In Discord, **Raw** opens the file for copying, **Blame** shows who changed the selected lines, and **History** opens the file’s commits. If a snippet contains characters the bundled fonts can't draw, the preview keeps it as text.

A file preview shows the first 12 lines, or up to 18 selected ones. Lines beyond the first 256 KB of a file stay a link. A click always opens the full selection. GitHub previews never go to the translation service.

The server reads the same public pages as a visitor who is not signed in. It reads a file once for all line selections and draws a card only when a chat app asks for it. Opening a share link needs neither. When GitHub withholds a part, the preview has fewer facts, and without the page it is just the link.

## Hugging Face

Paste a public `huggingface.co` or `hf.co` link into the builder. You can also replace `huggingface.co/` with `sharing.sh/hf/`.

| Link | Preview |
| --- | --- |
| [Model](https://sharing.sh/hf/Qwen/Qwen4-35B-A3B) | Task, format, license, parameters, downloads and likes. A base model link appears when available. |
| [Dataset](https://sharing.sh/hf/datasets/rajpurkar/squad) | Task, format, row range, downloads and a short description. **Viewer** opens the data. |
| [Space](https://sharing.sh/hf/spaces/gradio/hello_world) | App framework, last reported status, hardware and likes. The preview leaves sleeping Spaces asleep. |
| [Paper](https://sharing.sh/hf/papers/1706.03762) | Authors, abstract excerpt, linked projects and shortcuts to arXiv and the PDF. |

Other supported links include profiles, organizations, collections, discussions, blog articles and Hub posts. A file or dataset row opens at the selection you shared. Its preview shows the repository. The builder keeps line anchors, viewer rows and explicit `?download=true` on file downloads.

For repositories, the server reads public fields from the [Hub API](https://huggingface.co/docs/hub/api). [Download counts](https://huggingface.co/docs/huggingface_hub/en/package_reference/hf_api) cover the past 30 days. The renderer never downloads model weights or dataset rows. Gated models can show public details. Private or unavailable pages send readers straight to Hugging Face. Repository previews stay in the original language.

## Claude and ChatGPT

Paste the public URL into the builder or insert `sharing.sh/` right after `https://`. The server supplies Discord components and X card tags. The app decides whether to display them.

| Public link | Preview when the source is available |
| --- | --- |
| `claude.ai/artifact/…` or `claude.ai/public/artifacts/…` | Title, description and Claude's screenshot when available |
| `chatgpt.com/s/cx_…` | Chat title and up to six lines from the first answer |
| `chatgpt.com/share/…` or `chatgpt.com/canvas/shared/…` | The title that ChatGPT publishes |
| `name.account.chatgpt.site/` | Page title, description and a cover image hosted on that Site |

Share the published Site to let someone use the app. Only the homepage on the default domain is supported. For a cover image, set `og:image` to an image on that origin.

In our tests, `chatgpt.com` returned HTTP 403 to Cloudflare Workers. In that case sharing.sh redirects the chat crawler to the original, so Discord may say “Check out this chat.” A server elsewhere can read the same public chats. Published Sites use a separate domain and worked on Cloudflare.

The server reads public metadata or the public chat response without signing in. The answer excerpt skips progress updates, tools and file changes. Chat titles can contain the start of your prompt. Check the title and first answer before sharing. A chat app may retain its preview after you unshare the original.

## Translations

Choose **Translate preview** before copying a link, or put one or two [language codes](../assets/languages.txt) after the domain.

- [sharing.sh/en/p/CmUv48DLvxd?i=2](https://sharing.sh/en/p/CmUv48DLvxd?i=2) shows an English caption with the second photo.
- [sharing.sh/sv,es/x/jack/20](https://sharing.sh/sv,es/x/jack/20) shows Swedish first, then Spanish. Both share the same media and counts.
- [sharing.sh/sv/jNQXAC9IVRw?t=5](https://sharing.sh/sv/jNQXAC9IVRw?t=5) translates the title. The video keeps its original audio and starts at 0:05.

Only previews with language codes use Google Translate. If X or Bluesky lists one language and it matches the request, the server skips the translation request for that language. For example, an English post shared with `/en,es/` only needs a Spanish translation.

For each translation the server masks links, @mentions and hashtags and sends up to 2,000 bytes of the public caption, answer excerpt or title for automatic language detection. Quoted posts and the post a reply answers keep their original wording. Long posts share the available space between languages. Opening the link still takes you straight to the original.

The keyless Google endpoint can rate-limit requests. If one translation fails, the preview shows the other. If neither succeeds, it shows the original.

## How posts fit in Slack

Slack’s compact preview can hide the description. For X, Instagram, TikTok and Bluesky, the headline carries the post text and the source line shows the author’s name, handle and platform. The headline gets one line, so the description repeats a longer text in full. If you request two translations, the first available one leads the card.

[Slack’s crawler](https://api.slack.com/robots) also gets a longer description with available counts, quoted text and translations. A selected photo or video takes priority over quoted media. Slack decides how much to show.

X stores GIFs as silent videos. For Discord and Slack the server turns them into real GIFs, up to 480 pixels wide and ten frames per second, so they play on their own and loop. Telegram loops the silent video by itself. GIFs on Bluesky are real GIFs already. The standalone server cannot convert them and shows the video.

For X videos, the counts start with the length, such as `3:44 video`. A video that fades in has an almost black poster on X. Slack and other apps that show a still then get a frame from up to five seconds in. Discord plays the video itself. [Standalone servers](self-hosting.md) keep the poster.

## How posts fit in Discord

[Discord limits custom previews](https://docs.discord.com/developers/link-previews/component-embeds) to 3,000 bytes and ten gallery items. For longer posts, the server keeps the media and as many complete links as fit. **Read full post** opens the rest. X and Bluesky cards also link to quoted posts when available.

On X, Instagram, TikTok and Bluesky, Discord shows public counts below the post as text. For example, `90 likes · 3 replies · 8 reposts · 0 quotes · 5 bookmarks` on Bluesky. X usually gives likes and replies only. Missing counts stay hidden.

[Discord hides the description on video players](https://docs.discord.com/developers/link-previews/overview#preview-layouts), so the YouTube title includes available views and likes. A long title may end in an ellipsis to fit Discord's 70-byte limit. With two languages, the titles get priority and counts use any space left over. Other chat apps get counts in the description.

## Instagram videos in Telegram

Telegram often fails to play Instagram videos from a preview page, so its crawler is redirected to the video file. The video plays in the chat without the caption or counts. Photos, links with language codes and videos over 15 MB keep the usual card. So does any video whose size can't be checked.

## Reddit videos

A Reddit video plays in the chat, with its sound. The preview points to `https://sharing.sh/media/reddit/…`, because Reddit’s own addresses for finished videos stop working after a few hours. The server looks up a fresh one each time. Telegram keeps its own copy, so it gets Reddit’s address where there is one file.

- **Up to about a minute**, Reddit has files with picture and sound together. The server redirects to them.
- **Longer videos and crossposts** have picture and sound in separate files. The Worker puts them together while it sends them, without re-encoding, and adds an index so that players start at once and can jump. A [standalone server](self-hosting.md) cannot do that and plays them without sound.
- **Videos without sound** and Reddit’s GIFs play from Reddit’s plain file.

Discord and other apps get the best quality below about 50 MB, Telegram the best below 15 MB. Longer videos show only their picture. A crosspost has no picture of its own, so the server takes a frame from the video.

Galleries and pictures show their title only. So do videos marked as adult content, which Reddit hides behind a warning too, and deleted posts.

## Where the data comes from

- **X** supplies the post, the post it replies to, quoted text, media links and available counts through its [embedded post widget](https://docs.x.com/x-for-websites/embedded-posts/overview). X may provide only an excerpt of a long post or quote. When the widget is slow or fails, [X’s oEmbed response](https://docs.x.com/x-for-websites/oembed-api) and the public X page supply the text, one picture, a quoted post, the number of replies and the name a reply goes to. The server asks the widget again right after answering and shows the shorter preview for at most a minute. [Standalone servers](self-hosting.md#settings) use only the pages. A profile always comes from its public page. X writes a line of its own for accounts without a bio, which the preview leaves out. A suspended account has no preview, so the link just opens X.
- **Instagram** supplies captions, media and counts through its public embed. If that fails, the server checks the post's Open Graph tags.
- **TikTok** supplies captions, photos, the video cover and counts in its public post page. TikTok only gives a video file to a visitor with the cookie from that page, so the preview points to `https://sharing.sh/media/tiktok/…` and the Worker passes the file on. It takes the best H.264 file below 15 MB, or else the smallest one. Videos over 50 MB, and all videos on a [standalone server](self-hosting.md), show a still. If TikTok withholds a post or blocks the server, sharing.sh redirects to the original.
- **YouTube** supplies the title and thumbnail through oEmbed. The server also checks the watch page for a description, likes and views. If that takes longer than 1.8 seconds, the player still works without counts.
- **YouTube posts** come from the public page of the post. YouTube only says how long ago a post was made, so the preview has no exact date. If the page withholds the post, sharing.sh redirects to it.
- **Reddit** supplies the post title and subreddit through oEmbed, and videos through the page behind its embeds, `embed.reddit.com`. The server asks for both at the same time. Without the second the post keeps its title, and the server asks again after answering. If Reddit blocks or rate-limits a host such as Cloudflare Workers, sharing.sh redirects to the original post.
- **SoundCloud** supplies artwork, titles and artist credits through oEmbed. A parallel request checks the same public page for the full duration, release date, genre, label, credits, follower count and available plays, likes, reposts and comments. When no release date is available, **Posted** shows SoundCloud’s displayed date or, if missing, the date the item was created. Albums and playlists show up to five linked tracks in their original order on Discord. If the set has no artwork, the card can use a public track’s cover.
- **Bluesky** publishes posts, attachments and counts through its public API.

Browsers follow a [local or server redirect](redirects.md). Chat crawlers get HTML with Open Graph tags. The original platforms serve photos and videos directly, except TikTok videos and long Reddit videos.

Share only public URLs. The path identifies the post and may appear in server logs.

## Missing or stale previews

The `/link` endpoint checks the URL format without fetching the post. The builder starts a separate preview request when you copy, preview or share. It follows one redirect for `on.soundcloud.com`, `vm.tiktok.com`, `vt.tiktok.com`, `tiktok.com/t/...`, `instagram.com/share/...`, Reddit `/r/.../s/...` and Google links and rejects private SoundCloud links with a secret token. The server never signs in, so private posts have no preview. Deleted posts and rate limits can also prevent a preview.

The server keeps most previews for five minutes, papers for longer, and incomplete previews and failed lookups for a shorter time. For an hour after that it still answers with the old preview while it fetches a new one. Chat apps may keep previews longer. To see what the server returns, [request the link as a crawler](self-hosting.md#check-a-deployment) or use the [Discord Embed Debugger](https://discord.com/developers/embeds).
