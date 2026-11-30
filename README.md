# FoldFlow

> An interactive origami companion app that guides users through paper-folding projects with clear, step-by-step visual instructions.

## Overview

**FoldFlow** takes the frustration out of static, confusing paper-folding diagrams. Built for everyone from first-time folders to seasoned origami artists, the app breaks every model down into interactive, easy-to-follow steps with visual crease guides, paper recommendations, and playback controls so you never lose your place.

## Features

- **Step-by-Step Interactive Guides:** Step forward and backward through individual folds, replay tricky transitions, and toggle mountain/valley crease overlays.
- **3D & 2D Fold Views:** Rotate and zoom around models to inspect complex reverse folds, sinks, and pockets from any angle.
- **Curated Model Library:** Filter patterns by difficulty (*Beginner*, *Intermediate*, *Advanced*) and category (*Animals*, *Modular*, *Practical*, *Seasonal*).
- **Paper & Prep Specs:** Every project includes recommended paper dimensions, paper weight (GSM), and single- vs. double-sided color tips.
- **Progress Tracking & Bookmarks:** Save favorite models, pick up unfinished folds right where you left off, and track your completed collection.
- **Offline Support:** Download model packs to fold anywhere without needing an internet connection.

## Tech Stack

*(Update these to match your exact implementation)*

- **Frontend:** React Native / Expo *(or Flutter / SwiftUI / React)*
- **Graphics & Rendering:** Three.js / React Three Fiber *(or SVG / HTML5 Canvas)*
- **State Management:** Zustand
- **Local Storage:** SQLite / AsyncStorage

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (`>= 18.x`)
- `npm` or `yarn`

### Installation

1. **Clone the repository**
   
```bash
   git clone [https://github.com/yourusername/foldflow.git](https://github.com/yourusername/foldflow.git)
   cd foldflow
   
```

2. **Install dependencies**
   
```bash
   npm install
   
```

3. **Start the development server**
   
```bash
   npm start
   
```

## Project Structure

```text
foldflow/
├── assets/
│   ├── models/          # Fold sequences, crease coordinates, and 3D meshes
│   └── thumbnails/      # Preview images for the model library
├── src/
│   ├── components/      # Reusable UI components & fold viewer controls
│   ├── data/            # Step instructions, difficulty tags, paper specs
│   ├── screens/         # Home, Library, FoldViewer, Saved
│   └── utils/           # Fold animation helpers & local storage
├── App.tsx
└── package.json
```

## Roadmap

- [x] Core step-by-step fold viewer with forward/back controls
- [x] Mountain and valley crease-line overlays
- [ ] Custom fold-sequence creator for community submissions
- [ ] AR camera mode to overlay crease guides directly onto real paper

## Contributing

Contributions are welcome—especially new origami models and step-by-step fold definitions!

1. Fork the repository.
2. Create your feature branch (`git checkout -b feature/add-crane-model`).
3. Commit your changes (`git commit -m 'Add traditional crane fold sequence'`).
4. Push to the branch (`git push origin feature/add-crane-model`).
5. Open a Pull Request.

## License

Distributed under the MIT License. See `LICENSE` for more information.
