# Foldology Guide

A step-by-step origami website with animated diagrams. Pick a level, choose a fold, and follow along with a real sheet of paper.

## The folds

| Level        | Fold             | Steps | Paper                            |
|--------------|------------------|-------|----------------------------------|
| Beginner     | Fox Face         | 5     | 15 cm square                     |
| Beginner     | Diamond Kite     | 4     | 15 cm square                     |
| Beginner     | Letter Envelope  | 4     | 15 cm square                     |
| Intermediate | Paper Hat        | 6     | 20 x 26 cm rectangle             |
| Intermediate | Dart Paper Plane | 7     | 20 x 30 cm rectangle             |
| Intermediate | Fortune Teller   | 6     | 15 cm square                     |
| Expert       | Swan             | 5     | 15 cm square                     |
| Expert       | Water Lily       | 6     | 15 cm square                     |
| Expert       | Tropical Fish    | 5     | 15 cm square                     |

## Features

- Three levels with three folds each
- A diagram for every step, showing the fold line and which way the paper moves
- Play, reset and a slider to watch each fold at your own pace
- Written instructions, with tips on some steps
- Thumbnails to jump between steps
- Keyboard controls: left and right arrows change steps, space plays the fold
- Works on phones and computers, in light or dark mode

## Reading the diagrams

| Mark                | Meaning                                |
|---------------------|----------------------------------------|
| Red dashed line     | Valley fold: fold toward you           |
| Blue dash-dot line  | Mountain fold: fold away from you      |
| Red dotted arrow    | Fold, crease, then unfold              |
| Blue curved arrow over the paper | Turn the paper over       |
| Green ring          | The point your corner or edge should reach |

## How to run it

No installation or build step is needed.

1. Download or clone this repository.
2. Open `index.html` in a web browser.

## Files

| File         | What it does                                              |
|--------------|-----------------------------------------------------------|
| `index.html` | Page structure                                            |
| `style.css`  | Layout, colors and dark mode                              |
| `script.js`  | Fold data, the fold engine, diagram drawing and controls  |

Built with plain HTML, CSS and JavaScript, using SVG for the diagrams. There are no external libraries.

## Adding a fold

Each model is an entry in the `MODELS` list in `script.js`. It sets the paper shape and colors, then lists the steps. A step describes its folds with these helpers:

- `valley(a, b, flap)`: fold along the line through points `a` and `b`, moving the side that contains `flap` toward you
- `mountain(a, b, flap)`: the same, folding away from you
- `crease(a, b, flap)`: fold and unfold
- `flip(axis)`: turn the paper over

The diagrams and animations are generated from these, so no drawing is needed.

## Known limitations

The diagrams show flat folds only. Three-dimensional moves, such as the swan's reverse folds or opening the water lily's petals, are explained in the written instructions.
