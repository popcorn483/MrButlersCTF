# Opening-film narration

Put one recording per line here (MP3, M4A or OGG), then list them in `voice.json` in order, for example:

```json
{ "lines": ["line1.mp3", "line2.mp3", "line3.mp3", "line4.mp3", "line5.mp3", "line6.mp3", "line7.mp3", "line8.mp3", "line9.mp3"] }
```

The game plays each take with its subtitle (js/cine.js), and each shot in the film (media/intro.mp4) runs as long as its take plus a
tail, so the last line - often the joke - has a moment to land before the next shot (v217). The takes are built by
`tools/film/vo_assemble.py` from one recording per sentence in `tools/film/vo_raw`: a pause between the sentences, a longer beat
before each punchline. If the timing changes, the shot lengths (`SHOT_D` in js/cine.js) and the film have to be made again
(tools/film/render.py).

| # | Starts | Shot | Line |
|---|--------|------|------|
| 1 | 0:07.0 | 5.32 s | Every school has a heartbeat. Ours was called ADA. |
| 2 | 0:12.3 | 10.93 s | She opened the gates. She rang the bells. She knew every door, every screen… and every password on a sticky note. |
| 3 | 0:23.2 | 9.19 s | Last night, a crew called NullSec got a worm inside. One click. There’s always one click. |
| 4 | 0:32.4 | 4.59 s | Someone is getting a strongly worded email. |
| 5 | 0:37.0 | 9.87 s | ADA is gone. THE GLITCH has locked us in. And yes, we tried turning it off and on again. |
| 6 | 0:46.9 | 10.55 s | Its malware is loose in the grounds. The adware has already congratulated you on winning a free gift voucher for Dunnes Stores. |
| 7 | 0:57.5 | 9.22 s | Its bots have taken the classrooms. One of them is covering Year 9. Nobody has noticed. |
| 8 | 1:06.7 | 11.25 s | And from the old castle at Portora, it is watching. Of all the places to hide: the one with the worst phone signal in the town. |
| 9 | 1:17.9 | 7.49 s | Let’s ask Mr Butler. He’s the IT geek who knows how to fix things. |

Until `voice.json` exists the film uses a natural-sounding device voice if there is one, otherwise subtitles only.
