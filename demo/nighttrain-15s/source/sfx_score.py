#!/usr/bin/env python3
"""NightTrain 15s — the score, on scripts/sfx_palette.py. One room, fewer events than beats."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "scripts"))
from sfx_palette import Score, air, glass, wood, sub, bubble, wobble, pan_of

s = Score(dur=15.0, T60=1.35)
place = s.place

# 1 · the ticket lands on the desk (right of frame), then the two lines
place(wood(150, 0.10), 0.18, 0.30, pan_of(1300), 0.22)
place(bubble(520, 0.26), 0.21, 0.16, pan_of(1300), 0.30)
place(glass(392, 0.9, 0.5), 0.55, 0.13, -0.25, 0.50)
place(glass(523, 0.9, 0.5), 0.95, 0.14, -0.25, 0.50)
place(air(0.50, 300, 1400, 1.2), 1.30, 0.13, -0.20, 0.50)          # the amber rule draws
place(glass(659, 0.9, 0.4), 1.82, 0.09, -0.20, 0.60)               # the caption

# 2 · the wax seal opens the world: one rising breath, a low swell, the timer chip arrives
place(air(0.90, 180, 2400, 1.1, 0.5), 2.45, 0.50, 0.45, 0.60, pan_to=0.0)
place(sub(55, 1.0), 2.55, 0.24, 0.30, 0.42)
place(bubble(430, 0.30), 3.14, 0.15, 0.0, 0.30)

# 3 · each new landscape opens from its own light
for t, f, pan in ((5.55, 587, 0.20), (7.65, 659, 0.25), (9.75, 784, 0.00)):
    place(air(0.60, 200, 2600, 1.2, 0.4), t - 0.04, 0.32, pan, 0.55, pan_to=0.0)
    place(glass(f, 1.1, 0.6), t + 0.06, 0.12, pan, 0.50)
    place(wood(210, 0.07), t + 0.02, 0.10, pan, 0.20)               # the station pill sets

# 4 · arrival: 00:00, the sun blooms, the deep one
place(sub(46, 1.4), 11.45, 0.58, 0.0, 0.50)
place(air(0.80, 160, 1600, 1.0), 11.45, 0.28, 0.0, 0.60)
place(glass(262, 1.8, 0.4), 11.50, 0.13, 0.0, 0.70)
place(glass(392, 1.8, 0.4), 11.53, 0.10, 0.0, 0.70)

# 5 · the wordmark drops, letter by letter — felt, not bells
for i, t in enumerate((12.14, 12.23, 12.32, 12.41)):
    place(wood(132 + i * 9, 0.10), t, 0.33, 0.0, 0.35)
place(glass(523, 1.4, 0.5), 12.90, 0.10, 0.0, 0.60)
place(glass(659, 1.6, 0.5), 13.42, 0.11, 0.0, 0.60)
place(glass(784, 1.9, 0.5), 14.00, 0.08, 0.0, 0.72)

s.write(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sfx.wav"))
print("wrote sfx.wav")