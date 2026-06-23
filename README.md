# GWSM (Game Wasan Simulator) 🎮
### Wholesome 3D Family Life Simulator (Open Source)

Welcome to **GWSM (Game Wasan Simulator)**, a complete, open-source 3D Family Life Simulator centering around a happy family living in a peaceful village. Players can take control of Azka or Zaki, explore the stylistically rendered village, complete rewarding daily tasks, build family relationships, and experience a living world governed by dynamic day/night cycles, schedules, and weather patterns.

---

## 📖 Backstory & Core Characters

The game depicts the harmonious, cozy daily life of a loving family in a traditional, peaceful Malaysian/Southeast Asian kampung village.

1. **Wasan (Father):** The hardworking head of the household. Kind and devoted, he goes farming in the community rice fields during the day and relaxes with the family around the TV at night.
2. **Jijah (Mother):** Caring and patient homemaker. She manages the house, cooks delicious traditional meals, waters the beautiful backyard garden, and shops for fresh groceries at the village market.
3. **Azka (Older Son - Playable by Default):** Curious, energetic, and helpful. He goes to school in the morning, helps his mother water the plants, and loves playing football with village friends.
4. **Zaki (Younger Son - Playable Character):** Cheerful, curious, and playful. He loves finding bugs, follows his older brother Azka everywhere, and can be played directly by **double-tapping or double-clicking him**.

---

## 🗺️ The Stylized 3D Village World

GWSM features a colorful, cozy, and highly optimized procedural 3D map including:
- **Wasan Family House:** An elevated wooden kampung-style house on concrete stilts, complete with a living room, bedrooms, stairs, and a working TV.
- **Garden Patch & Water Well:** Located next to the family home, housing interactive water pumps and flowerbeds.
- **Sawah Padi (Rice Fields):** Golden segmented grain fields with mud boundaries and irrigation water channels.
- **Pondok & Fishing Pond:** A serene lake with a small wooden pier where players can fish for rewards.
- **Playground:** A soccer field containing a interactive goal post and football physics.
- **Village Mosque (Masjid):** Crafted with elegant white walls and a large, iconic green dome.
- **School (Sekolah):** A traditional wooden classroom block where Azka and Zaki attend classes.
- **Market (Pasar):** Colorful canopy tents loaded with stalls of fresh vegetables and local spices.

---

## ⚙️ Technical Blueprint

The project leverages a modern, highly optimized hybrid stack combining native Android capabilities with performance-focused WebGL rendering:

### 1. Graphics & Performance (Three.js & ES6 JavaScript)
- **Procedural 3D Geometry:** All characters, animals (chickens, goats, cats, birds, fishes), houses, schools, mosques, and trees are programmatically generated using mathematical primitive boxes, cylinders, and spheres. This completely eliminates heavy asset loading times, CORS problems, and copyright compliance issues.
- **Smooth Shadows & Lighting:** Leverages standard Three.js directional lights that reposition dynamically relative to the active player to maximize shadow map resolution.
- **Edge-to-Edge Responsiveness:** Fully adaptive CSS and rendering viewports that auto-scale perfectly whether played in landscape or portrait mode.

### 2. Physical & Proximity Interaction System
- **Grid-Based Colliders:** Fast, lightweight bounding-box and distance checks detect walls, water canals, and map barriers without requiring heavy physics wrappers.
- **Context-Aware Prompter:** Shows contextual buttons when the player is close to interactive elements (e.g. `Water Well`, `Golden Rice Fields`, `Spices Stall`, `Football`, or family characters).

### 3. Procedural Sound Synthesizer (Web Audio API)
- 100% code-generated sound effects and background scores.
- **Footsteps:** Deep, timed triangle wave thuds synchronized with running animations.
- **Action Beeps:** Uplifting sine wave arpeggios representing interactions.
- **Music Synthesizer:** Loops a soothing, relaxing pentatonic chord progression using soft, warm guitar-like plucks.
- **Ambient SFX:** Modulated sound waves simulating river splashes, animal bleats, and birds chirping.

### 4. Character AI & Schedule Engine
Every family character acts on a continuous state machine representing their personal schedule:
- **06:00 - Wake Up & Breakfast** (Family prepares for the day).
- **08:00 - Work/School** (Wasan heads to fields, children to school, Jijah cleans).
- **12:00 - Lunch** (Wasan farms, Jijah waters plants).
- **16:00 - Shopping** (Jijah visits the market, Azka plays football).
- **18:00 - Dinner & Television** (Family gathers in the living room).
- **22:00 - Sleep** (World transitions to quiet nighttime lighting).

The active playable character pauses their AI schedule to yield manual control, while the remaining members continue their automatic routines in the background.

### 5. Native Android Bridge (Jetpack Compose & Kotlin)
- **Edge-to-Edge Integration:** Full-bleed immersive display wrapping the WebGL canvas natively.
- **Custom Native Splash Screen:** A beautiful green-to-moss organic loading screen featuring dynamic progressive assets setup details and a smooth, bouncy spring-based start button.
- **Village Companion Sheet:** A native slide-out BottomSheet built using Material 3, containing highly detailed character profile biographies, age indicators, daily schedules, and interactive instructions.
- **Native Game Reset:** Floating native action overlay that seamlessly resets localStorage data and reloads the village simulation with a click.

---

## 📁 Repository Structure

```
/
├── README.md                           - Technical documentation and guide
├── metadata.json                       - AI Studio Platform descriptor
├── build.gradle.kts                    - Gradle project configuration
├── app/
│   ├── build.gradle.kts                - Gradle app module file
│   ├── src/
│   │   ├── main/
│   │   │   ├── AndroidManifest.xml    - Android Manifest (declares INTERNET permission)
│   │   │   ├── assets/
│   │   │   │   └── game/               - WebGL Game assets folder
│   │   │   │       ├── index.html      - HTML Entrypoint and HUD overlays
│   │   │   │       ├── style.css       - UI, Dialog boxes, and joystick styling
│   │   │   │       └── game.js         - Core 3D engine, sounds, physics, and AI
│   │   │   ├── java/com/example/
│   │   │   │   ├── MainActivity.kt     - Host Activity with Splash & Companion Guide
│   │   │   │   └── ui/theme/           - Material 3 Color & Theme setups
```

---

## 📜 MIT Open Source License

This project is fully open source under the **MIT License**. All assets (3D models, textures, sound effects, music) are procedurally generated via pure code, making it completely independent, free of copyright issues, and easily customizable. Feel free to fork, expand, and create your own cozy world!
