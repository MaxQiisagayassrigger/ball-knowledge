# Ball Knowledge

A worldwide trivia game: how many answers can you name?

**Play it now:** https://ball-knowledge.danielgui30.workers.dev

You get a prompt like *Name a car brand* and type every valid answer you can before the buzzer. Every answer sits on a hidden board in one of nine tiers, from Common (+10) to Unknown (+150), and tiers are judged by how famous an answer is in its own country and culture, so a household name in China or India is never scored as obscure. Build combos, use boosts, play the Daily, or go online with 2 to 8 players.

## Run it locally

You need [Node.js](https://nodejs.org) and a free [Cloudflare](https://dash.cloudflare.com/sign-up) account.

```bash
npx wrangler dev      # runs the game and its server at http://localhost:8787
npx wrangler deploy   # puts your own copy online
```

The AI referee that judges described answers uses Workers AI, or xAI if you put an `XAI_API_KEY` in a `.dev.vars` file (see `.dev.vars.example`). Never commit your key.

## What's in here

| Path | What it is |
|---|---|
| `public/index.html` | The game |
| `public/online.js` | Online rooms client |
| `public/bank/` | The answer banks, one file per category |
| `public/music/` | Soundtrack |
| `worker/index.js` | Server: online rooms (Durable Objects) and the AI referee |


## Data

Answer banks are built from [Wikidata](https://www.wikidata.org) (CC0); the numbers after `#` in the banks are Wikidata item ids.

All the prompts and answers are also published as a standalone dataset, with a small matching library: [Open Answer Lists](https://github.com/MaxQiisagayassrigger/open-answer-lists).

## Contributing

Contributions are welcome: bug fixes, features, art, sound and ideas. See [CONTRIBUTING.md](CONTRIBUTING.md) to get started, or open an issue to say hi.

## License

Code is released under the [MIT License](LICENSE).
