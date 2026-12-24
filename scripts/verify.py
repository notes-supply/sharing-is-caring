#!/usr/bin/env python3
"""Check a running site. Undoing a release depends on it, so one preview source being down is no failure."""
import argparse
import http.client
import re
import time
from urllib.parse import urlsplit

BROWSER = "Mozilla/5.0"
DISCORD = "Discordbot/2.0"
SLACK = "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)"
FILES = {
    "/": "text/html",
    "/languages.txt": "text/plain",
    "/parser.wasm.js": "text/javascript",
    "/right-click.zip": "application/zip",
}
SHORTENED = {
    "https://youtu.be/jNQXAC9IVRw?si=discard&t=5": "/jNQXAC9IVRw?t=5",
    "https://github.com/anomalyco/thorn/blob/dev/cli%2Fui.blood#L21-L23": "/gh/anomalyco/thorn/b/dev/cli/ui.blood?L21-L23",
    "https://huggingface.co/Qwen/Qwen4-35B-A3B?utm_source=chat": "/hf/Qwen/Qwen4-35B-A3B",
    "/sv,es/https://x.com/jack/status/20?s=19": "/sv,es/x/jack/20",
}
CLICKS = {
    "/x.com/jack/status/20?ref=discard": "https://x.com/jack/status/20",
    "/sv,es/x/jack/20": "https://x.com/jack/status/20",
    "/gh/anomalyco/thorn/b/dev/cli/ui.blood?L21-L23": "https://github.com/anomalyco/thorn/blob/dev/cli/ui.blood#L21-L23",
    "/hf/Qwen/Qwen4-35B-A3B": "https://huggingface.co/Qwen/Qwen4-35B-A3B",
    "/jNQXAC9IVRw?t=5": "https://www.youtube.com/watch?v=jNQXAC9IVRw&t=5s",
}
PREVIEWS = {
    "/x/jack/20": ["just setting up my twttr"],
    "/jNQXAC9IVRw?t=5": ["Me at the zoo", "https://www.youtube.com/embed/jNQXAC9IVRw?start=5"],
    "/gh/notes-supply/sharing-is-caring": ["commits", "open PR", "Rust ", "/card/"],
    "/gh/anomalyco/thorn/b/dev/cli/ui.blood?L21-L23": ["Lines 21–23", "/card/"],
    "/hf/Qwen/Qwen4-35B-A3B": ["parameters", "downloads", "/card/"],
}

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="https://sharing.sh")
parser.add_argument("--commit", help="wait until the site serves this commit")
parser.add_argument("--version", help="ask for this version of the Worker, which may have no traffic yet")
parser.add_argument("--offline", action="store_true", help="skip previews, which need the original sites")
parser.add_argument("--previews", action="store_true", help="fail unless every preview and card works")
options = parser.parse_args()

url = urlsplit(options.url)
connect = http.client.HTTPSConnection if url.scheme == "https" else http.client.HTTPConnection
client = connect(url.netloc, timeout=20)


def ask(path, agent=BROWSER, body=None):
    headers = {"User-Agent": agent}
    if options.version:
        headers["Cloudflare-Workers-Version-Overrides"] = f'sharing-is-caring="{options.version}"'
    client.request("POST" if body else "GET", path, body, headers)
    response = client.getresponse()
    return response, response.read()


def expect(what, found, wanted):
    if found != wanted:
        raise SystemExit(f"{what} gave {found!r}, expected {wanted!r}")


def wait_for(commit):
    deadline = time.monotonic() + 30
    while True:
        response, body = ask("/version.txt")
        if response.status == 200 and body.decode().strip() == commit:
            return
        if time.monotonic() > deadline:
            raise SystemExit(f"The site does not serve {commit}")
        time.sleep(2)


def problems(path, needles, agent):
    response, body = ask(path, agent)
    page = body.decode("utf-8", "replace")
    if response.status != 200:
        yield f"{path} has no preview, only status {response.status}"
        return
    for needle in needles:
        if needle not in page:
            yield f"{path} lost {needle!r}"
    for card in set(re.findall(r'og:image" content="https?://[^/"]+(/card/[^"]+)', page)):
        response, image = ask(card, agent)
        if response.status != 200 or not image.startswith(b"\x89PNG"):
            yield f"{card} is no image"


if options.commit:
    wait_for(options.commit)
for path, mime in FILES.items():
    response, _ = ask(path)
    expect(path, (response.status, response.headers.get_content_type()), (200, mime))
expect("/healthz", ask("/healthz")[1], b"ok\n")
for link, path in SHORTENED.items():
    expect(link, ask("/link", body=link)[1].decode(), path)
for path, target in CLICKS.items():
    response, _ = ask(path)
    expect(path, (response.status, response.headers["Location"]), (307, target))
    expect(path, (response.headers["Vary"], response.headers["Cache-Control"]), ("User-Agent", "private, max-age=86400"))
for path, body, status in (("/link", "https://example.org/a", 400), ("/link", None, 405), ("/badlink", None, 404)):
    expect(path, ask(path, body=body)[0].status, status)
print("The files, short links and redirects work.")

if not options.offline:
    agents = (DISCORD, SLACK) if options.previews else (DISCORD,)
    found = {path: [why for agent in agents for why in problems(path, needles, agent)] for path, needles in PREVIEWS.items()}
    broken = [why for reasons in found.values() for why in reasons]
    print("\n".join(broken) or "All previews work.")
    if options.previews and broken or all(found.values()):
        raise SystemExit("Previews are broken")
