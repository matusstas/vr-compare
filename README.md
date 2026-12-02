# VR Compare

Want to know how sharp a VR headset really is before you buy it?

[Try it live](https://matusstas.github.io/vr-compare/)

The GIFs below only show how the app works. What you see depends on your screen, so open the live version to see the real difference.

## Sharpness

![Comparing the sharpness of two headsets](media/sharpness.gif)

Drag the line in the middle to compare two headsets. Every headset pixel is shown at its real size for your screen and how far you sit from it. Small text and the eye chart look as sharp as they would in the headset.

## Motion

![The same panel moving at the refresh rate of each headset](media/motion.gif)

The same panel moves at the refresh rate of each headset. A GIF can't show this, so try it live in Chrome. Safari keeps web animations at 60 Hz.

## Fast Motion

![Something moving fast seen as copies in a headset and as a smooth blur in real life](media/fast-motion.png)

Something moves past fast while your eyes stay still, like a quick head turn or a hand swiping by. A headset lights each frame only for a moment, so you see a few copies of each edge instead of a smooth blur. The copies are speed ÷ refresh rate apart, so a faster headset puts them closer together. 20/20 Vision shows the smooth blur of real life. This is a still picture of what your eye sees, so it looks the same on any screen.

## Field of View

![How much of your view each headset covers](media/field-of-view.gif)

This shows how much of your view each headset covers. The gray part is what both headsets show and the blue part is the extra view of the wider one.

## Set up your screen

Click the screen button in the top right corner. Pick your display and set the distance between your eyes and the screen. By default the app expects a 16 inch MacBook Pro at 50 cm.

## How it works

- Sharpness is measured in pixels per degree, called PPD
- PPD is the horizontal resolution divided by the horizontal field of view
- It is an average for the whole lens, so the center is often a bit sharper
- Eyesight uses the Snellen scale, where normal 20/20 vision equals 60 PPD
- The test images are a Snellen eye chart, a Siemens star from the ISO 12233 standard and normal text
- In Motion each frame stays on screen as long as it would in the headset, up to the refresh rate of your screen. A headset faster than your screen is shown at your screen's rate
- Fast Motion moves at 150 degrees per second and blends what the eye saw over the last few hundredths of a second, newest strongest. It assumes each frame is lit only briefly, as in current headsets
- Field of view is horizontal and is compared with human vision, which is about 200 degrees, and with your screen

The app does not simulate lens blur, glare, gaps between pixels, colors, or the trails that slow LCD pixels leave behind moving things.

## Headsets

| Headset | Sharpness (PPD) ¹ | Resolution per eye | Field of view (horizontal) ² | Refresh rate | Release date |
|---|---:|---:|---:|---:|---|
| Pimax Crystal Super | 57 ³ | 3840 × 3840 | 106° | 90 Hz | April 2025 |
| Apple Vision Pro | 37 | ~3660 × 3200 ⁴ | ~100° ⁴ | 100 Hz (M5 model up to 120 Hz) | February 2024 (M5 in October 2025) |
| Meta VR Glasses ⁵ | 34 | 2412 × 2288 | 70° | 120 Hz | Spring 2027 (expected) |
| Samsung Galaxy XR | 33 | 3552 × 3840 | 109° | 90 Hz | October 2025 |
| PICO 4 Ultra | 21 | 2160 × 2160 | 104° | 90 Hz | September 2024 |
| Valve Steam Frame | 20 | 2160 × 2160 | up to 110° | 144 Hz (experimental, 120 Hz standard) | September 2026 |
| Meta Quest 3 | 19 | 2064 × 2208 | 110° | 207 Hz (240 Hz in developer mode) ⁶ | October 2023 |
| Meta Quest 3S | 19 | 1832 × 1920 | 96° | 120 Hz | October 2024 |
| PlayStation VR2 | 18 | 2000 × 2040 | ~110° | 120 Hz | February 2023 |
| Valve Index | 13 | 1440 × 1600 | ~108° | 144 Hz (experimental, 120 Hz standard) | June 2019 |

1. PPD is the horizontal resolution divided by the horizontal field of view, except where noted. The table goes from the sharpest headset to the least sharp.
2. Companies measure field of view in different ways, so a difference of a few degrees doesn't mean much. Values with ~ are estimates or measurements by others.
3. Pimax's own figure for its 57 PPD lens, likely measured at the center. Calculated like the others, it would be 36.
4. Apple doesn't publish the resolution per eye or the field of view, so these are common estimates.
5. Meta announced these specs before launch and they may still change.
6. Since Horizon OS 2.7, Quest 3 only. 240 Hz needs display scaling, so the image is less sharp. The app uses 207 Hz.

## Run it locally

Open `index.html` in your browser. You don't need to build or install anything.

## Contributing

Found a wrong spec or a missing headset? Open an issue or send a pull request.

- Headset specs are in `headsets.js` and the table above
- Please add a link to the source for any new numbers
- Keep changes small and test them in Chrome and Safari

## License

MIT
