# Cheesy Fingers

A fingerboarding landing page: a side-scroller opener synced to sound, a 3D wall of video blocks, a clip library you can orbit, and a DVD-style glitch. Static files with ES modules and three.js, no build step.

Live: https://cheesyfingers.pages.dev

## Run it

```
npx http-server . -p 8766 -c-1
```

## Shop

`boards.js` holds the line-up: name, parts, colours and the underside graphic (drawn in code, or an `image` file). Add a `price` and a `url` to a board to show them; without a `url` its button goes to Instagram. The boards in there now are placeholders.

There is also a hidden game. Tap the big logo three times, or type a certain trick.

## Media not included

Video footage is left out of this repo. To run it fully, add:

- `clips/01.mp4` to `12.mp4`: your own vertical clips
- `assets/skatepark.mp4`: the clip library backdrop, for example [this Pexels drone shot](https://www.pexels.com/video/drone-footage-of-a-city-skate-park-31716464/)
- `assets/og.jpg`: a 1200x630 link preview image

The music plays from the artist's official YouTube upload through an embed.

The Cheesy Fingers name and logo belong to their owner and are not licensed for reuse.
