# VR Compare

See how sharp, smooth and wide different VR headsets look, simulated on your own screen.

## Run

Open `index.html` in a browser. No build or server needed.

Use Chrome for the Motion view. Safari limits web animation to 60 Hz by default.

## How it works

- **Sharpness**: the scene is rendered at the headset's **pixels per degree** (PPD = horizontal pixels ÷ horizontal FOV, the average spec-sheet value; lens centers are often a bit sharper). It is then scaled to your screen's real pixel size at your viewing distance, so one headset pixel covers the same angle it would in the headset.
- **Eyesight**: Snellen acuity. 20/20 vision resolves 1 arcminute (60 PPD), so a headset's acuity is 20/(1200 ÷ PPD).
- **Test targets**: a Snellen chart (a 20/20 letter is 5 arcminutes tall), a 36-spoke Siemens star (ISO 12233), and body text.
- **Motion**: each frame is held for 1 ÷ refresh rate seconds, as on the headset. A headset can't be shown faster than your screen's refresh rate.
- **Field of View**: a top-down view of horizontal FOV, compared with the human field of view (~200°) and your screen's field of view.

Not simulated: lens blur, glare, screen-door gaps and color.

Set your display and viewing distance with the screen button at the top right. The default is a 16″ MacBook Pro at 50 cm.

Headset data lives in `headsets.js` (sources: `comparison.md`).
