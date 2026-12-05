# QuietMap 3D — Live Campus Study Spot Finder

An interactive 3D campus map built with React, TypeScript, Three.js, and Tailwind CSS to help students find quiet study spots, open seats, power outlets, and verified Wi-Fi speeds in real time.

## Features
- **Interactive 3D Campus Scene:** Orbit, zoom, click buildings, toggle **Day / Night** lighting, and smoothly fly the camera to selected spots.
- **Live Color-Coded Beacons:** Emerald (Quiet), Amber (Moderate), and Rose (Packed) rooftop beacons and pulsing plaza rings.
- **Time-Decay Scoring:** Exponential time-decay weighting prioritizes fresh check-ins and displays a live confidence percentage.
- **Smart Filters & Auto-Pick:** Filter by `Quiet Only`, `Power Outlets`, `Fast Wi-Fi (60+ Mbps)`, `Open 24/7`, or category—or click **Find Best Spot**.
- **30-Second Check-In & Built-In Wi-Fi Test:** 3-tap check-in flow with an interactive browser Wi-Fi speed test, Scout Points, and a **Live Demo** simulator for presentations.

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
