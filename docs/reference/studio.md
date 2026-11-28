# Reference: SC Studio and your app

How SC Studio connects to an app. You don't need any of this to follow the tutorial; it's for
debugging and for other frameworks. Source: [AEMXSC/sc-studio](https://github.com/AEMXSC/sc-studio).

## What the app provides

| Piece | Where | Purpose |
|---|---|---|
| `<meta name="sc:site" content="org/site">` | `<head>` | which DA site the records come from |
| `<script src="https://main--sc-studio--aemxsc.aem.live/bridge.js" defer>` | `<head>` | talks to SC Studio; inert outside it |
| `data-content-path` | each element showing a record | the record's DA path |
| `data-aue-prop`, `data-aue-type`, `data-aue-label` | each element showing a field | field name, editing kind, label |
| `data-aue-model` | the record element | the schema name, for `check:editable` (SC Studio ignores it) |
| `?tier=preview` | the URL | SC Studio adds it; read previewed records when present |

The bridge is a classic script, not a module: Edge Delivery serves code without CORS headers,
and module scripts need them.

## Editing kinds

| `data-aue-type` | Inline edit | Draft update in the app |
|---|---|---|
| `text` (default) | yes, one line; Enter commits, Esc reverts | element text |
| `richtext` | yes, paragraphs | `<p>` per paragraph |
| `media` | no, image card in the rail | `<img src>` |
| anything else | no, edited in the rail | element text |

## Who can edit

The app's origin must match a `url` in the site's `channels` sheet (site config), or in its
`previews` sheet when there is no `channels` sheet. SC Studio reads only one of them, so don't
add a `channels` sheet to a site that already lists its apps in `previews`. `localhost` and
`127.0.0.1` are always allowed. Any other app opens read-only, with a message.

## Messages

All messages carry `v: 1`. SC Studio only accepts them from the framed app's origin; the bridge
only from SC Studio's origin. SC Studio never sends a token to the app.

| From | Type | Payload |
|---|---|---|
| app | `sc:ready` | none (sent to `*`) |
| Studio | `sc:connect`, `sc:mode` | `{ edit }` |
| app | `sc:page` | `{ site, url, records, labels }` |
| app | `sc:select` | `{ path, field, label, kind, inline }` |
| Studio | `sc:record` | `{ path, data }`: the stored record, so inline editing starts from its real value |
| app | `sc:edit` | `{ path, field, value }` |
| Studio | `sc:draft` | `{ path, data }` |

To re-render something computed from a field while the author types, listen for the draft in
the app: `window.addEventListener('sc:draft', (e) => { const { path, data } = e.detail; … })`.

## Field names that differ from the record

If your markup uses other names than the record's fields (an app first built for Content
Fragments, say), map them:

```html
<script type="application/json" id="sc-bridge-config">{"props":{"heroImage":"image"}}</script>
```

With `editable()` from this repo the names always match, so you don't need this.
