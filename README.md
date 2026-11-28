# News Image 27 Nov 2026

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/R3D-4RMY/news-image-27nov/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/R3D-4RMY/news-image-27nov/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

A newspaper front page that sums up Friday 27 November 2026 in one image, drawn entirely by code. An entry for [news-image-20261127](https://make.fun/bounty/news-image-20261127) on make.fun. The program uses only the Node standard library: a small raster canvas, a built-in 5x7 bitmap font, and a hand-rolled PNG encoder (zlib deflate plus CRC32). It runs with no network, no clock and no randomness, so it writes the same bytes on every run.

## How it is drawn

The page is a warm newsprint sheet with a masthead, a lead story with a drawn EU flag, four illustrated stories, an Ebola band and an "also" strip. Every picture on it — the flag, the drone and explosion, the refinery, the ship, the virus — is drawn from rectangles, lines, triangles and discs by the program itself. There are no photographs and no external assets.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024, under 1 MiB).

## The day's stories

- EU leaders fail to agree Ukraine financing — the summit ends with no deal on the 2028-2034 budget or a 45 billion euro loan; a decision is delayed to December.
- Drones kill two Italian technicians in a strike on a Kuwaiti air defence site; Italy and Kuwait blame Iran, which denies it.
- Houthi forces hit Saudi Aramco's Jazan refinery; one Nepali worker is killed and some operations halt.
- Russia fires 155 drones at Ukraine overnight; air defences down 110, one man is killed in Zaporizhzhia.
- The US military disables a second ship trying to breach its blockade of Iranian ports.
- The Congo Ebola outbreak passes 12,000 confirmed cases (12,021 infections, 5,904 deaths).
- Also: New Zealand's election is deadlocked, Spain votes on Sunday, Israeli strikes in Gaza, Brent crude at $97.71, and Thanksgiving storms cut power across the US.
