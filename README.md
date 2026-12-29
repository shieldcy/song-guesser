# Song Guesser

Guess the song from half a second. Pick an artist, a playlist, a decade, a year or a genre, or put together your own mix. Songs you've played don't come back until you've played them all. Greek songs can be searched in Greek or greeklish. The Stats page shows how you're doing, and progress can be reset there.

On the last try there is a hint. After each song you can pick the next line of the lyrics, and watch the video on YouTube. The hints, video ids and view counts are in `extras.js`, collected once for the songs that come up by default. The clip can also be played without the vocals: Spleeter by Deezer (MIT) runs in the browser through ONNX Runtime Web (MIT), from the `vocals` folder. Opened as a file, the page takes that folder from the published site.

Open `index.html` to play. There is no build step. To refresh the song list, run `node update-songs.mjs`, which reads the playlists again. The Greek playlists are listed in `greek-playlists.json`.

Unofficial fan project, not affiliated with any of the artists. Song previews and artwork are streamed from Apple and belong to their owners. Lyrics are looked up on LRCLIB while you play and aren't stored. The Archivo font is under the SIL Open Font License (`fonts/LICENSE.txt`).
