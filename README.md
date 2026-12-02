# VR Compare

Want to know how sharp a VR headset really is before you buy it?

VR Compare is a free VR headset comparison you run in your browser. It compares headsets side by side on your own screen: sharpness in pixels per degree (PPD), motion at each refresh rate, and field of view. It includes the Apple Vision Pro, Meta Quest 3, Meta Quest 3S, Samsung Galaxy XR, Pimax Crystal Super, Bigscreen Beyond 2, Valve Steam Frame, Valve Index, PlayStation VR2 and PICO 4 Ultra. It also has the upcoming Meta VR Glasses and 2 older headsets from 2016, the original HTC Vive and Oculus Rift CV1, so you can compare old with new.

[Try it live](https://matusstas.github.io/vr-compare/)

The pictures below only show how the app works. What you see depends on your screen, so open the live version to see the real difference.

## Sharpness

![Comparing the sharpness of two headsets](media/sharpness.gif)

Drag the line in the middle to compare two headsets. Every headset pixel is shown at its real size for your screen and how far you sit from it. Small text and the eye chart look as sharp as they would in the headset.

## Motion

![Something moving fast seen as copies in a headset and as a smooth blur in real life](media/motion.png)

Something moves past fast while your eyes stay still, like a quick head turn or a hand swiping by. A headset lights each frame only for a moment, so you see a few copies of each edge instead of a smooth blur. The copies are speed ÷ refresh rate apart, so a faster headset puts them closer together. 20/20 Vision shows the smooth blur of real life. This is a still picture of what your eye sees, so it looks the same on any screen.

## Field of View

![How much of your view each headset covers](media/field-of-view.gif)

This shows how much of your view each headset covers. The gray part is what both headsets show and the blue part is the extra view of the wider one.

## Set up your screen

Click the screen button in the top right corner. Pick your display and set the distance between your eyes and the screen. By default the app expects a 16 inch MacBook Pro at 50 cm.

## How it works

- Sharpness is measured in pixels per degree, called PPD
- Lenses are sharpest in the center, where you look at text, so Sharpness uses the center PPD when the maker publishes it
- Otherwise it uses the average PPD: the horizontal resolution of one eye divided by the field of view of one eye
- The field of view companies quote is for both eyes. One eye sees (field of view + overlap) ÷ 2, where overlap is the part both eyes see
- Eyesight uses the Snellen scale, where normal 20/20 vision equals 60 PPD
- The test images are a Snellen eye chart, a Siemens star from the ISO 12233 standard and normal text
- Motion moves at 150 degrees per second and blends what the eye saw over the last few hundredths of a second, newest strongest. It assumes each frame is lit only briefly, as in current headsets
- Field of view is horizontal and is compared with human vision, which is about 200 degrees, and with your screen

The app does not simulate lens blur, glare, gaps between pixels, colors, or the trails that slow LCD pixels leave behind moving things.

## Headsets

| Headset | Center PPD ¹ | Average PPD ² | Resolution per eye | Field of view (horizontal) ³ | Overlap ⁴ | Refresh rate | Release date |
|---|---:|---:|---:|---:|---:|---:|---|
| Pimax Crystal Super | 57 ⁵ | ~40 | 3840 × 3840 | 106° | ~85° | 90 Hz | April 2025 |
| Apple Vision Pro | — | ~40 | ~3660 × 3200 ⁶ | ~100° ⁶ | ~85° | 100 Hz (M5 model up to 120 Hz) | February 2024 (M5 in October 2025) |
| Samsung Galaxy XR | — | ~37 | 3552 × 3840 | 109° | ~85° | 90 Hz | October 2025 |
| Meta VR Glasses ⁷ | 37 | ~34 | 2412 × 2288 | 70° | ~70° | 120 Hz | Spring 2027 (expected) |
| Bigscreen Beyond 2 | — | ~27 | 2560 × 2560 | 108° | ~85° | 90 Hz ¹⁰ | April 2025 |
| Meta Quest 3 | 25 | 22 | 2064 × 2208 | 110° | 80° | 207 Hz (240 Hz in developer mode) ⁸ | October 2023 |
| PICO 4 Ultra | — | ~23 | 2160 × 2160 | 104° | ~85° | 90 Hz | September 2024 |
| Valve Steam Frame | — | ~22 | 2160 × 2160 | up to 110° | ~85° | 144 Hz (experimental, 120 Hz standard) | September 2026 |
| PlayStation VR2 | — | ~21 | 2000 × 2040 | ~110° | ~85° | 120 Hz | February 2023 |
| Meta Quest 3S | 20 | 20 | 1832 × 1920 | 96° | 90° | 120 Hz | October 2024 |
| Valve Index | — | 15 | 1440 × 1600 | ~108° | 86° | 144 Hz (experimental, 120 Hz standard) | June 2019 |
| Oculus Rift CV1 ⁹ | — | ~12 | 1080 × 1200 | ~90° | ~85° | 90 Hz | March 2016 |
| HTC Vive ⁹ | — | ~11 | 1080 × 1200 | 110° | ~85° | 90 Hz | April 2016 |

1. The maker's own figure for the center of the lens. A dash means it isn't published, and the app uses the average instead. The table goes from the sharpest headset to the least sharp.
2. Horizontal resolution of one eye divided by the field of view of one eye, (field of view + overlap) ÷ 2. Values with ~ use an estimated overlap.
3. For both eyes. Companies measure field of view in different ways, so a difference of a few degrees doesn't mean much. Values with ~ are estimates or measurements by others.
4. Measured overlap from [VRcompare](https://vr-compare.com/headset/metaquest3) for Quest 3, Quest 3S and Index. Nobody publishes it for the others, so the app assumes 85°, about the average of those three, or the whole field of view if that is smaller.
5. Pimax's own figure for its 57 PPD lens.
6. Apple doesn't publish the resolution per eye or the field of view, so these are common estimates.
7. Meta announced these specs before launch and they may still change.
8. Since Horizon OS 2.7, Quest 3 only. 240 Hz needs display scaling, so the image is less sharp. The app uses 207 Hz.
9. Legacy headsets, for comparing an old headset with new ones. Their PenTile OLED panels have a strong screen door effect, which the app doesn't show, so in the headset they look even softer than here. The Rift field of view is [more than 90°](https://en.wikipedia.org/wiki/Oculus_Rift) by Oculus; the Vive's is HTC's own figure.
10. At 90 Hz the Beyond 2 renders at 1920 × 1920 and upscales to the panel, so it is a little softer. The sharpness in the app is for 75 Hz, which uses the full resolution. The Beyond 2e has the same displays and lenses, plus eye tracking.

## Run it locally

Open `index.html` in your browser. You don't need to build or install anything.

## Contributing

Found a wrong spec or a missing headset? Open an issue or send a pull request.

- Headset specs are in `headsets.js` and the table above. The hidden headset list in `index.html` needs the same change
- Please add a link to the source for any new numbers
- Keep changes small and test them in Chrome and Safari

## License

MIT
