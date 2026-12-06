# Opening-film narration

Put one recording per line here (MP3, M4A or OGG), then list them in `voice.json` in order, for example:

```json
{ "lines": ["line1.mp3", "line2.mp3", "line3.mp3", "line4.mp3", "line5.mp3", "line6.mp3", "line7.mp3", "line8.mp3", "line9.mp3"] }
```

The game plays each take with its subtitle (js/cine.js). Each take has to fit its shot:

| # | Starts | Fits in | Line |
|---|--------|---------|------|
| 1 | 0:07   | 5.5 s | Every school has a heartbeat. Ours was called ADA. |
| 2 | 0:12.5 | 8 s   | She opened the gates. She rang the bells. She knew every door, every screen… and every password on a sticky note. |
| 3 | 0:20.5 | 6 s   | Last night, a crew called NullSec got a worm inside. One click. There's always one click. |
| 4 | 0:26.5 | 4 s   | Someone is getting a strongly worded email. |
| 5 | 0:30.5 | 6 s   | ADA is gone. THE GLITCH has locked us in. And yes, we tried turning it off and on again. |
| 6 | 0:36.5 | 6.5 s | Its malware is loose in the grounds. The adware has already congratulated you on winning something. |
| 7 | 0:43   | 6 s   | Its bots have taken the classrooms. One of them is covering Year 9. Nobody has noticed. |
| 8 | 0:49   | 7.5 s | And from the old castle at Portora, it is watching. Of all the places to hide: the one with no Wi-Fi. |
| 9 | 0:56.5 | 6 s   | Let's find and ask Mr Butler. He's the IT guy who fixes everything. The IT geek. |

Until `voice.json` exists the film uses a natural-sounding device voice if there is one, otherwise subtitles only.
