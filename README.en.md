# Floor Plan Interior Designer

[中文](README.md) | English

A pure front-end tool for interior design on a floor plan: place furniture, remove or modify walls, and take measurements on a 2D plan, then switch to a Three.js 3D scene with one click — view it from above or walk through it in first person. 

> **Disclaimer: this program is a fork of an open-source project, developed for learning purposes only. It must not be used for any commercial purpose.**

## Screenshots

**2D floor plan design**: draw walls / doors & windows / columns / stairs, with live dimensions and area labels

![2D design mode](docs/screenshots/screenshots1.png)

**3D bird's-eye and cutaway**: switch between full-height and cutaway walls, and view all floors at once

| 3D bird's-eye (single floor) | All floors, cutaway view |
| --- | --- |
| ![3D bird's-eye](docs/screenshots/screenshots2.png) | ![All floors cutaway](docs/screenshots/screenshots3.png) |

**3D walkthrough and elevator**: first-person walk (WASD / virtual joystick) with clickable doors; elevator call buttons, in-car floor selection, automatic door operation on arrival

| 3D walkthrough (exterior) | Elevator door call panel (glowing floor display) |
| --- | --- |
| ![3D walkthrough](docs/screenshots/screenshots4.png) | ![Elevator call panel](docs/screenshots/screenshots5.png) |

Multiple floor buttons in the car can be lit and queued; stops are served in the direction of travel:

![Elevator car control panel](docs/screenshots/screenshots6.png)

**Vehicles & special-purpose trucks**: 14 vehicle types (11 four-wheelers + 3 two-wheelers) with 24 rim styles; doors / windows / hoods open, and you get in at any door and drive

| 3D vehicle lineup (11 four-wheelers) | Fire truck detail (ladder / water monitor / equipment lockers) |
| --- | --- |
| ![3D vehicle lineup](docs/screenshots/screenshots7.png) | ![Fire truck](docs/screenshots/screenshots8.png) |

Ambulance medical cabin: open the rear doors to see the full-height cabinets, instrument counter and overhead racks, plus the stretcher, oxygen bottles and IV stand inside — and walk straight in during roam mode:

![Ambulance medical cabin](docs/screenshots/screenshots9.png)

## Features

**2D Floor Plan**
- Displays the original floor plan at 1:60 / 1:100 scale, dimensions in mm; the plan can be rotated as a whole
- Drag 60+ furniture and appliance items from the library on the left (bedroom, living room, dining & kitchen, bathroom, appliances, study & leisure)
- Move, rotate (hold Shift for free angle), and resize items, with automatic snapping to walls; arrow keys nudge, Ctrl+A selects all
- With the Move tool, a selected object shows X (horizontal) and Y (vertical) arrows; drag along one axis only (10 mm snap), and a multi-selection moves as a group
- Preview mode (V) is read-only: pan / wheel zoom, click a room to see its area and change flooring
- **Design mode (X / W)**: draw walls (snaps to 0°/90°/45°, fuses onto existing walls, or type a length after clicking the start point), draw rectangular rooms, place doors & windows (door, pass-through, double door, parent-child door, roller shutter, elevator door, floor-to-ceiling window, sliding floor-to-ceiling window, window, tall window, door-with-window), columns, stairs (single / double / three-run / U-shaped), and set the unique entry door; marquee multi-select, Ctrl+D to duplicate
- Measuring tool (M, snaps to nearby walls; hold Shift to lock horizontal / vertical)
- Non-load-bearing walls can be marked for demolition (and restored); load-bearing walls are protected and marked separately
- Layer toggles: dimensions, room names, furniture, grid, load-bearing walls, annotations (text / manual dimensions / elevations / leaders / north arrow)

**3D Scene**
- Bird's-eye, oblique, and top-down views; click a room in the list to fly to it
- Walkthrough mode: WASD + mouse on desktop, virtual joystick on touch devices; click doors to open / close them
- Toggle between full-height and cut-away walls, time-of-day sunlight slider, night lighting
- Detailed furniture models: cabinet door gaps and handles, upholstered headboards, metal and ceramic materials with environment reflections, and more
- Select and drag furniture in 3D as well, kept in sync with the 2D plan in real time
- With the Move tool, a selected object shows X / Y / Z arrows (X / Z translate, Y changes the base elevation); wall-mounted doors and windows show an along-wall arrow, and objects with a base elevation show a blue elevation arrow — drag to apply, release to record one undo step

**Multi-Floor & Slabs**
- Floor bar on top of the canvas: switch between 1F / 2F / all floors; each floor's height is editable (1200–12000mm); add floors or duplicate an entire floor
- New building tools "Slab" and "Floor": click two diagonal corners to define an area; stairwells and elevator shafts are punched through automatically
- Ghost floors: from 2F up, the floor below can be shown semi-transparent in both 2D and 3D; an "upper-floor ghost" (cyan) can show the floor above as well — both can be on at once and are saved with the plan
- Marquee-selected objects can be copied / moved across floors (target floor picker in the panel)
- "All floors" walkthrough lets you move between levels via stairs and elevators; rooms without a custom style on other floors get an automatic slab, so the whole building is walkable with no floating

**Plumbing & HVAC**
- Building tool "Wall vent": click a wall to core a through-hole for a range hood / exhaust fan duct; default diameter 160 mm and hole-center height 2400 mm, both editable in the panel (diameter from 60 mm)
- Building tool "Square wall vent": same as above but cores a through rectangular hole for square ducts / range hoods; default 160x160 mm and hole-center height 2400 mm; width (along wall) and height (vertical) are editable separately to form a rectangle (from 60 mm); 3D adds a square sleeve
- In 2D it shows a solid sleeve-mouth circle plus a dashed duct circle and center cross; in 3D the hole is really cut through the wall with a PVC sleeve along the wall normal (wall stubs kept above and below, too small to walk through). Like other openings it supports sliding along the wall, marquee select, copy, delete, undo and per-floor saving
- 18 more fittings: check valve, butterfly valve, gate valve, pressure-reducing set, filter, backflow preventer, water-hammer arrestor, flexible coupling, flow indicator, sweep tee, 45° tee, cap, flange, union, fire pump adapter, floor drain, vent cap and test valve — each with its own 2D symbol and 3D model, editable diameter / height / base elevation / heading / pitch
- Five systems (supply / drain / rainwater / fire / sprinkler) with automatic numbering (P / J / Y / X / Z-001); 2D labels show number, diameter and base elevation, and the quantity table groups pipes and fittings by system
- Valves open and close on click, cleanout covers lift, the water meter advances 1 m³ per click, and sprinklers / roof drains start and stop a test flow — click = action + select in design mode, action only in preview, and E in walk mode; drag the radial handle on a selected fitting to change its diameter

**Elevator System**
- The "Elevator" tool: shaft with configurable floor count and per-floor stop heights; the car rises with the current floor
- Car control panel beside the door: floor buttons light up and queue (multi-select); the lift stops in travel order and opens / closes doors automatically; tapping an already-passed floor blinks once and is ignored
- The "Elevator door" opening (Building tools): link it to an elevator and set its floor; the call button beside the door (with a glowing floor display) summons the car to that level
- Doors auto-close 6 seconds after opening; a light-curtain keeps them open when someone (or a pet) is in the doorway, and they reverse instantly if blocked while closing

**Site & Roads**
- New "Roads" group in Building tools: highway, road, city road, country road, footpath and sidewalk — click a start and end point (orthogonal / free mode, hold Shift to temporarily lock the axis)
- 2D shows the pavement, curbs, dashed lane lines / double yellow center / median / paving joints by type; 3D builds a solid road surface with markings that stays walkable in roaming mode
- End handles resize the road; the panel switches road type, edits "lanes per direction" (1-8; width is computed as lanes × lane width + median + shoulders), road width and pavement thickness; marquee selection, duplicate, delete, undo and per-floor storage are supported
- Building tool "Street lamp": click to place; switch between single-arm / double-arm / courtyard / high-mast lamps; 2D plan shows the base, arm and head, 3D builds a tapered pole with a glowing head (only the pole base blocks walking, the head is overhead). Switchable on/off: click the pole in 3D or use the panel checkbox; switching to night mode automatically turns lamps back on and lights the surroundings (they can still be switched off manually at night; by day only the head glows); the panel edits pole diameter, height, arm length, angle and light radius, with marquee selection, duplicate, delete, undo and per-floor storage
- Building tool "Solar street lamp": has a tilted roof panel, blinking red indicator and a battery bar on the pole. It charges by day, switches on automatically and drains the battery at night, and switches off when empty (manual on is blocked until recharged). Click the pole in 3D to toggle; the panel edits battery level, charge / drain rates and dimensions. The 2D plan shows the panel, battery percentage and blinking red dot
- Traffic signs (GB 5768): the "Roads & traffic" group offers 65 sign types — warning (cross / T-junction, sharp / reverse / continuous curves, steep and continuous steep grades, narrow road / bridge and one-side narrowing, two-way traffic, children / rocks / signals, tunnel, works, village, slow), prohibition (no through / horn / parking / overtaking, height / weight limit, give way to oncoming, yield, end speed limit) and indication (roundabout, U-turn permitted, crosswalk, motor / non-motor traffic and lanes, minimum speed, one-way, 13 lane-arrow and dedicated-lane plates for bus / BRT / tram) plus guide / service signs (advance intersection, distance, fuel, charging, parking, toilet). Click to place; the 2D plan shows a schematic glyph, 3D renders a pole with a Canvas-painted face in national-standard colors, and the panel edits width / height / angle and face value or text
- Road facilities: convex mirror, height limit gate, marker bollard, solar flash beacon, bus stop sign, speed bump and crosswalk — click to place with dedicated 3D models included in walk-mode collision; the beacon's two lamps blink alternately in both 2D and 3D, and the panel edits size and angle
- Building tool "Crosswalk": a click-to-place ground-level pedestrian crossing, 4000 mm wide × 3000 mm deep with 6 white stripes by default; edit width / depth (from 500 mm) / stripe count (2–20) / angle in the panel, drawn as white stripes in 2D and a thin ground marking in 3D that does not block walking
- Parking barrier gate system: six click-to-place facilities — guard booth (with door, windows and roof; the door and all three two-pane sliding windows open and close on click or with E), automatic barrier gate (click the box / arm in 3D or press E in walk mode to raise-lower, animated), license plate camera (pole + camera head), loop detector (ground sensor, walk-through), payment machine (pedestal + screen), and lane signal light (red / green, click the pole in 3D or press E in walk mode to toggle); edit each one's size and angle in the panel, and combine with the crosswalk to build a complete parking entrance
- Parking lot kit (19 tools): a new "Parking lot" library group covering the whole lot — **stall markings** (accessible stall, EV stall, ground arrow, no-parking grid, lane marking), **entry / exit equipment** (ticket machine, entrance sign, vacancy display, rising bollard, retractable gate), **guidance & services** (stall sensor lamp, zone display, find-my-car kiosk, EV charger, PV carport, drain channel, fire hydrant) and **mechanical parking** (stack parking, rotary parking). All click-to-place with per-type size / parameters (arrow style, entrance or exit, vacancies, zone letter, levels / stalls, pallet count) and heading; five of them are interactive in 3D (click, or E in walk mode) with animation — rising bollard up / down, retractable gate fold / unfold, stall sensor lamp red / green, EV charger charging / idle, and every stack-parking pallet takes or releases a car (an upper pallet lowers to the ground, swaps the car and rises back) — and the plan symbols follow the same state
- Gas station kit (9 tools): fuel dispenser, fuel price board, unloading port, vapour recovery unit, fire sand box, extinguisher cabinet, safety bollard, fuel canopy and buried storage tank. The dispenser screen shows grade / unit price / litres / amount, starts metering on click (stop on second click) and can follow the nearest or a chosen price board; the price board lists 92# / 95# / 98# / 0# in four rows; the buried tank is hollow with hinged manhole covers; dispenser / vapour recovery / extinguisher cabinet toggle on click in 3D or with E in walk mode

**Lighting & Electrical**
- The "Lighting & electrical" group adds a server rack (3U–48U, 1U = 44.45 mm with automatic height conversion; 3D server layers, status LEDs, casters, rear louvered door and an openable front door; 2D U-label and door swing) and a desk fan
- The desk fan has 1–3 speed settings; click the switch on the motor head to run, and the blades spin at the chosen speed and coast to a stop when switched off; cage diameter, head height, heading and colour are editable

**Vehicles & Driving**
- 14 vehicles in the library: sedan, SUV, truck, minivan, pickup, sports car, ambulance, fire truck, police car, bus, school bus, motorcycle, e-bike and bicycle — each with its own 2D plan symbol and 3D model (cabin, cargo bed, spoiler, light bar, ladder, sliding door, parking arm, etc.)
- Every four-wheeler has clickable (or E) doors / windows / lights, and the new models add an openable hood / trunk / cargo door; aim at a door in walk mode and press F to get in at that seat, then use E to change seats, C to switch first / third person, WASD to drive, Shift to accelerate, Space to brake and F to get out; the three two-wheelers can be ridden with F and have a working headlight
- The high-floor bus / school bus has two steps at each door so you can walk up from the ground; bus / school-bus cabins, the truck cargo box, pickup bed and minivan / ambulance compartments are all walkable in roam mode
- Wheels offer 24 rim styles in a thumbnail gallery, rim sizes 15–24 inch and 9 tyre specs, all rebuilt independently in 3D and still rolling with the wheels while driving; body colour, interior colour and truck box colour / material use live colour pickers
- The minivan can hide its rear seats to become an empty cargo bay; fire-truck equipment lockers and rear doors, the ambulance's full-height medical cabinetry / oxygen bottles / equipment and the bus's right-side centre door all open and close

**Plans & Statistics**
- Automatic calculation of room areas and net usable floor area
- Change the floor material of each room (wood, tiles, marble, terrazzo, carpet, etc.), with cost estimates based on area plus 5% wastage
- Undo / redo; plans are auto-saved
- Chinese / English UI toggle (button on the right of the top bar; defaults to Chinese and remembers your choice)
- Export to PNG, export / import plans as JSON

## New Features in This Fork

The following features are all added on top of the original project (which is a single `index.html` with CDN dependencies):

- **Python local server** (`app.py`, pure Python standard library, zero third-party dependencies; static assets are gzip-compressed): hosts the web UI so any device on the same network — phones, tablets, computers — can access it from a browser (`http://<your-ip>:8765`)
- **Server-side plan storage**: plans are saved as JSON in the server's `data/plans/` directory with save / open / delete support, plus automatic saving to a per-device server draft slot (`Autosave-<device-id>.json`); writes use "temp file + atomic replace" to prevent corruption. Global settings, sign-in credentials and "last language / last view" preferences live in `data/settings/` (`clients/` per device) with no browser-local storage, so they survive device changes and drafts from different devices never overwrite each other; legacy `plans/` data is migrated automatically on first launch
- **Fully localized dependencies**: Three.js and the icon library are now loaded from the local `libs/` directory instead of the jsDelivr CDN — no internet access needed to load the UI and 3D engine (saving / autosaving still requires the Python server)
- **One-click launch**: on Windows, double-click `启动服务器.bat` to start the server (requires only Python installed, no other dependencies)
- **Mobile support**: on phones / small tablets (≤820px) the top bar collapses into an "⋯ Tools" menu and the side panels become drawers with a mask; floating widgets are re-staggered to avoid overlap, touch targets are enlarged, and wall-length input gains an "Apply" button; a "Landscape" button enters fullscreen and locks orientation (phones keep the collapsible mobile layout in landscape)

## Quick Start

### Option 1: Python local server (recommended — multi-device access, server-side plans)

On Windows, just double-click `启动服务器.bat`, or run manually:

```bash
python app.py
```

> The server is pure Python standard library — no third-party dependencies (Python 3.8+).

The browser opens `http://localhost:8765` automatically; other devices on the same network can visit `http://<your-ip>:8765`.

**Custom port (avoid conflicts)**:

```bash
python app.py --port 9000
# or set FLOORPLAN_PORT=9000 before launch
# Windows: pass the port to the launcher: 启动服务器.bat 9000
```

When no port is specified, 8765 is used; if it is busy, the server automatically tries the next free port and prints the actual URL. An explicitly requested busy port reports a clear error. For fnOS packages, `FLOORPLAN_PORT=9000 python pack_fpk.py` updates the manifest, port mapping, and desktop shortcut together.

### Option 2: Pure front-end

Simply open `index.html` in your browser to view and edit — but without the server API, saving and autosaving are unavailable (use Import / Export JSON to transfer plans manually). For normal use, start the Python server above:

```bash
python3 -m http.server 8000
# Visit http://localhost:8000
```

> Three.js and other dependencies are bundled locally in the `libs/` directory — no internet connection is needed to load the page and 3D engine; saving / autosaving still requires the Python server above.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `T` | Toggle 2D / 3D |
| `V` / `M` / `X` / `W` | Preview / Measure / Design (edit) / Design + draw walls |
| `R` / `Shift+R` | Rotate selected furniture 90° clockwise / counterclockwise |
| Arrow keys | Nudge selected furniture (Shift = faster) |
| `Delete` / `Backspace` | Delete selected object (Design mode only) |
| `Ctrl/⌘ + D` | Duplicate selected object |
| `Ctrl/⌘ + A` | Select all |
| `Ctrl/⌘ + Z`, `Ctrl/⌘ + Shift + Z` (or `Ctrl/⌘ + Y`) | Undo, redo |
| `F` | Fit to window (2D) |
| `+` / `-` | Zoom in / out |
| `[` / `]` | Show / hide the furniture library (left) and the side panel (right) |
| `Shift + F` | Fullscreen |
| `Esc` | Cancel current action |
| Walkthrough: `WASD` / arrow keys, `Shift`, `E`, `Space` | Move, walk faster, open doors / lights / facilities, jump |
| Driving: `F`, `C`, `E` | Get in / out, switch first / third person, change seats |

## Tech Stack

- Vanilla HTML / CSS / JavaScript — no framework, no build step
- 2D floor plan rendered with SVG
- 3D scene built with [Three.js](https://threejs.org/) r160 (OrbitControls, PointerLockControls, RoundedBoxGeometry, RoomEnvironment, CSS2DRenderer)
- Local server: Python standard library (`app.py`), no third-party dependencies

## Design Patterns & Architecture

Although the whole app lives in a single `index.html` file, its internals are organized into 30+ module sections marked by comments (state & history, geometry utilities, rendering, pointer interaction, keyboard, furniture library, 2D/3D switching, 3D scene, walkthrough, main loop, etc.), using the following design patterns and architecture ideas:

- **Centralized state management**: plan data (`state`) and UI state (`ui` — current tool, selection, layer toggles) are strictly separated; `state` is the single source of truth shared by both the 2D SVG view and the Three.js 3D scene, with real-time sync in both directions
- **Memento pattern (undo / redo)**: all modifications go through a single `mutate()` entry point, which snapshots `state` as JSON into `undoStack` before applying (capped at 150 steps); undo / redo simply pop snapshots
- **Multi-level mode state machine**: the 2D view has three main modes — Preview (`V`), Measure (`M`), Design (`X` / `W`); Design mode further splits into sub-tools (select & edit, draw walls, doors & windows, columns, stairs, etc.) tracked by a two-level `ui.tool` / `ui.drawTool` state machine, with pointer and keyboard events dispatched by the current mode
- **View separation (2D/3D dual renderers)**: the 2D plan is rendered with SVG and the 3D scene with Three.js — neither depends on the other, communicating only through `state`; one keypress (`T`) switches between them
- **Debounced auto-save**: every modification triggers a debounced auto-save, persisting the plan to the server (`autosave.json`) to avoid high-frequency writes
- **Data-driven configuration**: `ROOMS` / `WALLS` / `WINS` / `MATS` / `LIB` are declarative data tables — swap in your own floor plan or furniture library by editing data only, no logic changes needed
- **i18n dictionary**: a `LANGS` Chinese/English dictionary with a `tr()` lookup function provides refresh-free UI language switching

## Project Structure

```
index.html          Main program (all 2D / 3D logic in a single file)
libs/               Local Three.js and other dependency libraries
app.py              Python local server (web hosting + plan storage API)
data/plans/         Plans, thumbnails and auto-drafts saved on the server
data/settings/      Global settings, sign-in credentials, update status and per-device preferences
启动服务器.bat       One-click launch script for Windows
CHANGELOG.md        Changelog (entries up to v1.0.16 archived in docs/CHANGELOG-archive.md)
push.py             Git push script (python push.py [commit message])
pull.py             Git pull script (python pull.py, rebase-based)
pack_fpk.py         fnOS (飞牛 NAS) app packaging script (python pack_fpk.py [version], produces a .fpk installer)
```

## Customizing the Floor Plan

The floor plan data lives in `index.html`:

- `ROOMS`: room polygons, names, and default floor materials
- `WALLS` / `WINS`: walls and window openings
- `MATS`: floor material names and unit prices
- `LIB`: furniture library (type, name, default size, color)
- `buildFurniture()`: 3D models for each furniture type

Edit this data to use your own floor plan.

## Developer & Credits

This project is a fork of the open-source project [wy51ai/floorplan-3d](https://github.com/wy51ai/floorplan-3d). Thanks to the original author wuyi (X: [@akokoi1](https://x.com/akokoi1)) for the original work.

Maintainer of this fork: **RONGLINC93** (GitHub: [RONGLINC93](https://github.com/RONGLINC93)), who added the Python local server, server-side plan storage, and fully localized (offline-capable) dependencies — see "New Features in This Fork" above.

## License

[MIT](LICENSE) (for learning purposes only — not for commercial use)
