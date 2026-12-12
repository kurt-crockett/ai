# Tangle-Free Flag Pole Mounting Ring Clip

A 3D-printable flag pole mount: a clip that fastens to a 32 mm pole, with a captive ring that rotates 360° so the flag can't wrap around the pole. It is printed as one piece, with a separate M5 plastic screw to lock the clip to the pole.

This README summarizes the design decisions and print settings worked out in conversation. The parts have not been test-printed. Fit was checked numerically (no overlap between ring and body, closed meshes), not on a real printer.

## Files

| File | What it is |
|---|---|
| `flag_mount_one_piece.stl` | Clip body + captive rotating ring, print-in-place (one print) |
| `flag_plastic_screw_M5.stl` | M5 plastic screw with flat wing head, locks the clip to the pole |
| `tube_clamp_20mm_set_screw.stl` | Earlier, separate project: one-piece 20 mm tube clamp with a pointed set screw (not part of the flag mount) |

## Design summary

**Clip body**
- Bore: 32.2 mm (32 mm pole + 0.2 mm print clearance)
- Overall: about 47 mm wide and 30.6 mm tall
- Mounting collar about 16 mm tall, with a side boss and an M5 x 0.8 internal thread (about 12 mm long) for the plastic pole screw
- Groove between two flanges holds the ring; the top flange is chamfered

**Rotating ring**
- Captive between the flanges and spins 360 degrees
- Clearance: 0.5 mm radially and 0.5 mm above and below (loosened from the first version's 0.3/0.4 mm, which printed too tight)
- Eyelet: plain 8 mm hole (modeled at 8.2 mm so it prints to size) for the metal fastener on the flag
- Closed ring, merged with the body as one print-in-place piece

**M5 pole screw**
- 12.8 mm long, flat wing head, 0.25 mm radial thread clearance
- Print head-down as arranged in the file

## Design history

1. Started as a two-part design (clip body + snap-on ring with a slit).
2. Merged into one print-in-place piece with the ring captive.
3. Added an M8 thread in the ring eyelet and matching screw; the eyelet was enlarged to 8 mm.
4. Removed the eyelet thread and M8 screw, leaving a plain 8 mm eyelet.
5. Ring was too tight after printing, so clearances went from 0.3/0.4 mm to 0.5 mm.

## Print settings (Bambu Lab P1S, PLA)

**Clip with ring**
- Layer height: 0.20 mm Standard (0.16 mm if the ring is still snug)
- Walls: 3
- Infill: 15-20% gyroid
- Supports: on, build plate only
- Support Top Z distance: 0.2 mm
- Support/object XY distance: 0.4 mm or more
- Bridge flow: about 0.85
- Thick bridges: off
- Bridge speed: 25-30 mm/s
- X-Y contour compensation: -0.05 mm
- X-Y hole compensation: +0.05 mm
- Cooling fan: 100%, including the overhang fan
- Run Bambu's flow calibration for the filament; over-extrusion is the main cause of closed gaps

**M5 screw**
- Layer height: 0.16 mm or 0.12 mm for smoother threads (pitch is only 0.8 mm)
- Walls: 4
- Infill: 15-20% gyroid

## After printing

- Twist the ring by hand to break any light bond to the flange.
- If it is stuck, run a thin hobby blade or feeler gauge through the gaps above and below the ring.
- Warming the part in about 60 C water for a minute can help, and a drop of silicone or PTFE lubricant after that.
- If the M5 thread binds, run the screw in once to clean it.
- PETG is a more forgiving material than PLA for the clip and screw, if you want to try it.

## Notes

- The thread sleeve inside the body overlaps the main body in the model so the parts merge when sliced. Some slicers may show a "self-intersecting" warning, which can be ignored.
- The STL files are large (the clip is about 37 MB, the screw about 14 MB) because of the fine thread detail.
- All dimensions are adjustable in the generator script (`flag3.py`); ask for changes to clearances, sizes or screw type.
