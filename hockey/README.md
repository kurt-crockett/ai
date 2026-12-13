# Hockey

**Hockey Practice Planner:** a web app for drawing, saving, and animating hockey practice plans on an NHL rink. Works on Mac, iPad, and iPhone.

- **Open the app:** https://kurt-crockett.github.io/ai/hockey
- **User guide:** [HOW-TO-USE.md](HOW-TO-USE.md)

## Features

- NHL rink drawn to official measurements, with Full, Half, and Zone views
- Six rink styles (Classic, Arena ice, Arena + benches, Arena + detailed benches, Whiteboard, Light gray), chosen by picture, plus a separate print style. The bench styles use your team names and colors.
- Custom center ice: round crest, shield, star badge, or sticks & ribbon with your team name or initials and your own colors (color palette or full color picker), or your own uploaded logo
- Players (F, C, LW, RW, W, D, LD, RD, G) on two team colors with automatic numbering (F1, F2…), plus coaches, pucks, puck piles, cones, nets, and an ice resurfacer (three looks) that can drive around the rink during animation, leaving a wet-ice trail
- Standard line symbols: skate, backward, with puck, pass, shot, and stop, in six colors
- Text labels on the rink, numbered markers (0–9), a Color tool to repaint any line or object with a tap, and a Transform tool to move, rotate, scale, or change line width, and copy/paste for any item
- Nets facing up, down, left, or right, plus mini nets
- Step-by-step animation with play, pause, single step, speed control, and loop
- Camera views for playback: flat, long side (TV broadcast angle), or short side (from behind the net)
- Practice plans made of drills, each with its own minutes and notes
- Automatic saving, undo/redo, and export/import to move plans between devices
- Print or save a PDF of the whole plan
- Snapshot bar: title and description, then download the drill as a PNG or PDF page with the Center Line Ice logo (at any animation step), or erase the drawing
- Center Line Ice intro screen
- Optional password lock that opens the app in view-only mode

## Install on iPhone / iPad

Open the app link in Safari, tap **Share → Add to Home Screen**. It appears as **Hockey Plans** with a rink-whiteboard icon.

If you added it before the new icon, delete the old icon and add it again to see the new one. Your plans are kept.

## Files

| File | Purpose |
|---|---|
| `index.html` | Short link: sends `/ai/hockey` to the app |
| `hockey.html` | The whole app in one file |
| `HOW-TO-USE.md` | User guide: features, animation, rink styles, center ice, printing, and more |
| `apple-touch-icon.png` | Home Screen icon (180 × 180) |
| `icon.png` | App icon with rounded corners (512 × 512) |
