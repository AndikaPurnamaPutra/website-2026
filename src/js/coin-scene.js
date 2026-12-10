import * as THREE from "three";
import gsap from "gsap";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { coinMotion, COIN_IN, COIN_EASE } from "./coin-motion.js";
import { movedWithinSite } from "./page-transition.js";

// The 3D coin, choreographed with the scroll (approved concept, references:
// thewatch.60fps.fr, drone.riotters.com, sstr.tech): one coin on a fixed
// layer behind the page content, shown in the hero and the footer only. It
// only ever travels down; only the scroll turns it, slowly (user decision):
// - Hero: on load it comes down from above, growing from small to its size
//   with half a flip slowing to a stop, and rests in its Figma place and size
//   (the hero coin picture: its lower part behind the showreel; user
//   decision). Scrolling, the scroll turns it over (half a flip) as it goes
//   down behind the showreel and fades out.
// - Footer: as the footer is uncovered (src/js/footer-reveal.js), the coin
//   comes down from above, from behind Motto, and rests in its design place;
//   the scroll carries on the hero's flip unseen, and once it shows below
//   Motto's edge it turns to face us on its own clock: one flip from hero to
//   footer.
// Scrolling up plays it all backwards. The page scroll is smoothed for the
// whole site (src/js/smooth-scroll.js); the coin is drawn in the same frame.
// The resting places are the hero and footer coin pictures (hidden, still
// laid out), measured every frame.
//
// The coin stays at the 3D origin (same lights and HDRI as the user's scene);
// camera.setViewOffset puts it at a point of the screen and camera.zoom sets
// its size. Turning it changes how the lights sweep over the metal.

// Coin in the picture box (448 × 420 in the hero): center at 220, 208, and
// the zoom that gave the picture's coin size on a stage 2 × the box (measured,
// see docs/implementation/15-hero-coin-3d.md). three.js derives the field of
// view of a focal length from the aspect ratio (film height = gauge / aspect
// when wider than tall), so the size scales with the stage's larger side:
// zoom = ZOOM_PER_BOX × box width / max(screen width, height).
const CENTER_X = 220 / 448;
const CENTER_Y = 208 / 420;
const COIN_BOTTOM = 0.47; // coin's lower edge below its center, × picture box height
const ZOOM_PER_BOX = 1.14 * 2;
const FLIP = -Math.PI; // half a flip as it leaves the hero, over its horizontal axis
// The footer carries on the hero's flip: the coin left the hero half turned
// over (FLIP) and, in the footer, completes the turn the same way and at the
// same rate (another half, FLIP → 2 × FLIP) to face us again: one flip that
// starts in the hero and ends in the footer (user decision).
const HERO_DOWN = 0.4; // px the coin moves down per px of scroll, leaving the hero
// Footer taller than the screen (phones): the share of the screen down at
// which the coin lands (see pose).
const LAND = 0.4;
const DROP = 0.6; // screens the coin travels down while it arrives in the footer
const INTRO = 2.4; // s: the entrance on load
const INTRO_DROP = 0.35; // screens it comes down from, above its place
const INTRO_SCALE = 0.35; // size it starts from, growing to its own

const clamp = (t) => Math.min(1, Math.max(0, t));
const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const sine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const out = (t) => 1 - (1 - t) ** 3;
const span = (t, from, to) => clamp((t - from) / (to - from));

export function mountCoin(anchors, fallback) {
  const stage = document.createElement("div");
  stage.className = "coin-stage";
  stage.setAttribute("aria-hidden", "true");
  document.body.prepend(stage);

  // Touch screens (phones, tablets): a 2× canvas with antialiasing (user
  // report: at 1× without it the coin looked pixelated on an iPhone 13, a 3×
  // screen). It had been lowered while the showreel grew with the scroll on
  // phones and stuttered; it no longer grows there.
  const touch = window.matchMedia("(hover: none)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    stage.remove();
    fallback();
    return () => {};
  }
  // The canvas covers the whole screen and is drawn every frame while the
  // coin shows: 1.5× (not 2×) keeps Retina screens at a steady frame rate,
  // with no visible loss on the soft metal.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, touch ? 2 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  // The size the coin is drawn at: the screen, or on touch screens the
  // stretch of the page the canvas covers (see placeOnPage).
  const view = { w: window.innerWidth, h: window.innerHeight };
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.35;
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 3.15);
  camera.lookAt(0, 0, 0);
  // The field of view follows from the focal length and the aspect ratio at
  // the time it is set, so it is set again whenever the aspect changes
  // (setAspect): kept from the first one, a canvas that changed from wider
  // than tall to taller than wide (touch screens held sideways: the canvas
  // on the page is tall) drew the coin 1.4 × too large (iPad sideways: over
  // the headline; final check, 12 Nov 2026), and so did a resized window.
  const FOCAL = 120;
  camera.setFocalLength(FOCAL);
  const setAspect = (aspect) => {
    camera.aspect = aspect;
    camera.setFocalLength(FOCAL);
  };

  // The entrance starts only once the studio light (HDRI) and the model are
  // both in and the shaders are compiled (with a first, hidden frame): else
  // the first frames take long and the entrance is half over when the coin
  // first shows, and a late HDRI recompiles in the middle of it.
  let hdriIn = false;
  let modelIn = false;
  // With the preloader the coin is already in its place when the page shows
  // (pushed up with the showreel, src/js/preloader.js), so it skips its
  // entrance. After a page transition too, and fades in there as after the
  // preloader (user: its drop and flip there was another coin).
  const arrived = movedWithinSite() && !!anchors.hero;
  const skipEntrance = document.documentElement.classList.contains("is-preloading") || arrived;
  if (arrived) coinMotion.fade = 0;
  let compiled = false;
  const start = () => {
    if (!compiled || readyAt !== null) return;
    // The clock starts on the next frame, after the heavy compile one.
    requestAnimationFrame(() => {
      readyAt = performance.now() - (skipEntrance ? INTRO * 1000 : 0);
      if (arrived) gsap.to(coinMotion, { fade: 1, duration: COIN_IN, ease: COIN_EASE });
    });
  };
  const whenBothIn = () => {
    if (!hdriIn || !modelIn) return;
    renderer.compile(scene, camera);
    renderer.render(scene, camera);
    compiled = true;
    start();
    // The preloader waits for it (src/js/preloader.js).
    document.dispatchEvent(new CustomEvent("coin:ready"));
  };
  // The half-size studio light everywhere (351 KB; the 1k one, 1.36 MB, was
  // for desktops): the coin's reflections were compared side by side at
  // 1440 at 2x and read the same (26 Nov 2026; phones since
  // docs/implementation/32-responsive.md, step 7).
  new RGBELoader().load(
    "/assets/models/white-studio-512.hdr",
    (texture) => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = texture;
      scene.environmentIntensity = 0.5;
      scene.environmentRotation.y = THREE.MathUtils.degToRad(200);
      hdriIn = true;
      whenBothIn();
    },
    undefined,
    () => {
      // Without the studio light the coin still shows (lights only).
      hdriIn = true;
      whenBothIn();
    },
  );

  RectAreaLightUniformsLib.init();
  [
    [10, 1, [0.3, 0.4, -0.3]], // front right
    [0.2, 1, [-0.8, 0.22, 0.27]], // front left
    [1, 5, [1.6, 0, 0]], // main right
    [5, 1, [0, 1, -0.22]], // top
    [1.7, 1, [-0.6, -1, 0]], // back left
  ].forEach(([intensity, extent, position]) => {
    const light = new THREE.RectAreaLight(0xffffff, intensity, extent, extent);
    light.position.set(...position);
    light.lookAt(0, 0, 0);
    scene.add(light);
  });

  let coinRot1 = null;
  let model = null;
  const initialQuat1 = new THREE.Quaternion();
  let readyAt = null;
  // Compressed with gltf-transform (meshopt geometry, WebP textures at 1024),
  // its shape simplified (simplify --ratio 0.25 --error 0.0003: 1.23 MB →
  // 0.57 MB, the edge and logo compared at 2x and read the same; 26 Nov 2026).
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
    "/assets/models/oww-pin.glb",
    (gltf) => {
      scene.add(gltf.scene);
      model = gltf.scene;
      gltf.scene.traverse((child) => {
        if (child.name.includes("Rot_1")) coinRot1 = child;
        // Leans back 55° (the user's script had 45°) so the coin shows the
        // narrow, tilted look of the Figma picture.
        if (child.name.includes("Rot_2")) child.rotation.set(THREE.MathUtils.degToRad(75), THREE.MathUtils.degToRad(55), 0, "YXZ");
      });
      if (coinRot1) initialQuat1.copy(coinRot1.quaternion);
      modelIn = true;
      whenBothIn();
    },
    undefined,
    (error) => {
      console.error("Coin: the GLB could not be loaded", error);
      stage.remove();
      fallback();
    },
  );

  // Where a picture's coin sits on screen, and the zoom for its size.
  const rest = (picture) => {
    const box = picture.getBoundingClientRect();
    return {
      x: box.left + box.width * CENTER_X,
      y: box.top + box.height * CENTER_Y,
      zoom: (ZOOM_PER_BOX * box.width) / Math.max(view.w, view.h),
      box,
    };
  };

  // The pose for the scroll position (in screens of scrolling). It follows
  // the scroll exactly (user decision): the coin moves with the page, so it
  // never drifts against the content around it.
  // Poses are worked out on the screen, from the smooth scroll position
  // (Lenis, with fractions of a pixel), so the coin only ever moves down and
  // keeps gliding to the end of a scroll: anchoring it to the page (which
  // moves up) while it moved down made it reverse, and the browser's
  // whole-pixel scroll made it step.
  const pose = (scroll, intro) => {
    const screen = window.innerHeight;
    if (anchors.hero) {
      const s = scroll / screen;
      // The coin layer is behind the page, so past the showreel it would show
      // through the sections below (user report). It goes once the showreel's
      // video fills the screen (showreel centred, src/js/hero-showreel.js),
      // where that cannot be seen, and comes back there on the way up.
      // On touch screens and below the laptop width the showreel does not
      // grow (src/js/hero-showreel.js): there it goes as it sinks behind the
      // showreel's top edge, fading over the last stretch (it moves down
      // 1 + HERO_DOWN px per px of scroll relative to the page), else it came
      // out again below the showreel, over the next section (user report).
      // Its Figma place with the page at the top (document place - scroll 0).
      const at = rest(anchors.hero);
      const reel = showreel?.getBoundingClientRect();
      const grows = !touch && window.innerWidth >= 1024;
      const covered = !reel ? Infinity : grows ? reel.top + reel.height / 2 - screen / 2 + window.scrollY : (reel.top - at.box.top) / (1 + HERO_DOWN);
      const sinking = grows ? 0 : span(scroll / covered, 0.6, 1);
      if (s < 1.2 && scroll < covered) {
        const top = at.y + window.scrollY;
        // On load: comes down from above, growing from small to its size
        // while half a flip slows to a stop (user decision), then rests in
        // its Figma place and size.
        const enter = out(intro);
        // Scrolling: it moves down, slower than the showreel rises over it,
        // while the scroll slowly turns it over (half a flip); fades out
        // behind the showreel.
        const turn = sine(span(s, 0, 1.1));
        return {
          x: at.x,
          y: top - screen * INTRO_DROP * (1 - enter) + scroll * HERO_DOWN,
          place: at.y,
          where: "hero",
          zoom: at.zoom * (INTRO_SCALE + (1 - INTRO_SCALE) * enter),
          tilt: FLIP * turn + FLIP * (1 - enter),
          // With the preloader it fades in (src/js/coin-motion.js).
          opacity: span(intro, 0, 0.25) * (1 - span(s, 0.95, 1.2)) * (1 - sinking) * coinMotion.fade,
        };
      }
    }
    if (anchors.footer) {
      const pageEnd = document.documentElement.scrollHeight - screen;
      const at = rest(anchors.footer);
      // Read from the browser, not from GSAP: asked through GSAP, a footer
      // shifted exactly half its height was taken for "yPercent: -50" and
      // kept so (src/js/footer-reveal.js).
      const shift = footer ? new DOMMatrixReadOnly(getComputedStyle(footer).transform).m42 : 0;
      // Its place on the screen at the end of the page (document place - the
      // footer's current reveal shift - the last scroll position).
      const atEnd = at.y + window.scrollY - shift - pageEnd;
      // Where it lands: at the end of the page, as designed, with the footer
      // within the screen. A footer taller than the screen (phones) scrolls
      // with the page (src/js/footer-reveal.js) and its coin's place has
      // left the top by the end (user report: never seen): there it lands
      // once its place is LAND of the way down the screen, then stays on its
      // place as the page scrolls on.
      const tall = !!footer && footer.offsetHeight > screen;
      const max = tall && atEnd < LAND * screen ? Math.max(pageEnd - (LAND * screen - atEnd), 0) : pageEnd;
      if (scroll > max) {
        faceUs(true);
        return { x: at.x, y: at.y, place: at.y, zoom: at.zoom, tilt: FLIP * (1.5 + 0.5 * facing.value), opacity: 1, where: "footer" };
      }
      const left = (max - scroll) / screen;
      const arrive = 1 - clamp(left);
      if (arrive > 0) {
        const end = max === pageEnd ? atEnd : LAND * screen;
        // Comes down from above (from behind Motto) and rests there. The
        // flip carries on the hero's turn, but only once the coin shows
        // below the edge of the section above (user decision, option A):
        // over the last stretch of scroll, once that edge has passed the
        // coin's bottom.
        // Shown stretch: from when the cover's edge passes the coin's bottom
        // to the end of the page (px of scroll). The descent ends (still
        // hidden) as that stretch starts; the flip then takes all of it.
        const coverEnd = cover ? cover.getBoundingClientRect().bottom + window.scrollY - max : end;
        const shownStretch = Math.max(end + at.box.height * COIN_BOTTOM - coverEnd, 1);
        const remaining = max - scroll;
        const descent = 1 - clamp((remaining - shownStretch) / Math.max(screen - shownStretch, 1));
        const settle = sine(descent);
        // The second half of the flip is split: its first quarter (upside
        // down to edge-on) with the scroll while the coin comes down unseen;
        // its last quarter (edge-on to facing us) on its own clock once the
        // coin shows below the cover's edge (1.6s, slowing to a stop), back
        // when scrolled above it. Tied to the scroll, that stretch was crossed
        // in a fraction of a second on the way down (measured: 22 frames).
        faceUs(remaining < shownStretch * 0.85);
        const turn = 0.5 * sine(descent) + 0.5 * facing.value;
        return {
          x: at.x,
          y: end - screen * DROP * (1 - settle),
          place: at.y,
          where: "footer",
          zoom: at.zoom,
          tilt: FLIP * (1 + turn),
          opacity: span(arrive, 0, 0.35),
        };
      }
    }
    return null;
  };

  const showreel = anchors.hero?.closest(".hero")?.querySelector(".hero__showreel");
  const footer = anchors.footer?.closest(".site-footer");
  // Footer: the last quarter of the flip, played on its own clock.
  const facing = { value: 0, on: false };
  const faceUs = (on) => {
    if (on === facing.on) return;
    facing.on = on;
    gsap.to(facing, on ? { value: 1, duration: 1.6, ease: "power2.out", overwrite: true } : { value: 0, duration: 0.8, ease: "power2.inOut", overwrite: true });
  };
  // The section above the footer covers the coin there (main's lower edge).
  const cover = document.querySelector("main");

  // The coin turns to face the cursor (user decision, reference
  // thewatch.60fps.fr): it stays in place and only its facing follows, up to
  // LOOK at the screen's edges, catching up softly; back to straight when
  // the cursor leaves the window. Mouse and trackpad only.
  const LOOK = THREE.MathUtils.degToRad(18);
  const look = { x: 0, y: 0 }; // where the cursor is, -1..1 from the centre
  const facingCursor = { x: 0, y: 0 }; // the coin's eased facing
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const onPointerMove = (event) => {
    if (event.pointerType !== "mouse") return;
    look.x = (event.clientX / window.innerWidth) * 2 - 1;
    look.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  const onPointerOut = (event) => {
    if (event.relatedTarget) return;
    look.x = 0;
    look.y = 0;
  };
  if (finePointer) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut);
  }
  // Dragged (user, 26 Nov 2026): with the mouse, the coin turns any way the
  // pointer pulls it, around the screen's axes; let go, it carries on a
  // little (its speed fading) and then eases back to where it was. It is
  // hit where it shows: on the coin itself (a ray into the model), not
  // under a link, a button or a field, nor where something covers it (a
  // picture, a video, a filled box: the showreel, Motto). The cursor shows
  // a hand over it. Mouse and pen only (a finger scrolls the page).
  const DRAG = 0.008; // radians per pixel of pointer
  const SPIN_FADE = 3.5; // per second, the speed after letting go
  const RETURN = 2.2; // per second, the way back once it is slow
  const dragTurn = new THREE.Quaternion(); // the drag's turn, on top of the rest
  const dragSpeed = { x: 0, y: 0 }; // radians per second, round the screen's x and y
  const drag = { on: false, x: 0, y: 0, t: 0 };
  const turnBy = (ax, ay) => {
    const q = new THREE.Quaternion();
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ay);
    dragTurn.premultiply(q);
    q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), ax);
    dragTurn.premultiply(q);
  };
  const raycaster = new THREE.Raycaster();
  const pointerAt = new THREE.Vector2();
  let coinShown = false;
  const SKIP = "a, button, input, textarea, select, label, [role='button'], [contenteditable]";
  const covered = (target) => {
    for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (/^(IMG|VIDEO|CANVAS|IFRAME|SVG)$/i.test(el.tagName)) return true;
      const style = getComputedStyle(el);
      if (style.backgroundImage !== "none") return true;
      const bg = style.backgroundColor.match(/[\d.]+/g);
      if (bg && (bg.length < 4 || +bg[3] > 0.05)) return true;
    }
    return false;
  };
  const onCoin = (event) => {
    if (!coinShown || !model || event.target.closest?.(SKIP) || covered(event.target)) return false;
    const box = renderer.domElement.getBoundingClientRect();
    pointerAt.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    raycaster.setFromCamera(pointerAt, camera);
    return raycaster.intersectObject(model, true).length > 0;
  };
  const root = document.documentElement;
  // <html>'s class and the stage's opacity set only when they change (user,
  // 10 Dec 2026): set on every frame and every mouse move, even unchanged,
  // each was a change to the page's root, its styles worked out again for
  // the whole page, and the browser's inspector, refreshing its panels for
  // it all the time, flickered and jumped as an element was picked.
  const setGrab = (on) => {
    if (root.classList.contains("is-coin-grab") !== on) root.classList.toggle("is-coin-grab", on);
  };
  let stageOpacity = null;
  const setStageOpacity = (value) => {
    const text = String(value);
    if (text === stageOpacity) return;
    stageOpacity = text;
    stage.style.opacity = text;
  };
  let hoverPending = null;
  const onHover = (event) => {
    if (drag.on || event.pointerType === "touch") return;
    if (hoverPending) return;
    hoverPending = requestAnimationFrame(() => {
      hoverPending = null;
      setGrab(onCoin(event));
    });
  };
  const onDown = (event) => {
    if (event.button !== 0 || event.pointerType === "touch" || !onCoin(event)) return;
    event.preventDefault(); // no text selection while dragging
    drag.on = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.t = performance.now();
    dragSpeed.x = 0;
    dragSpeed.y = 0;
    root.classList.add("is-coin-dragging");
  };
  const onDrag = (event) => {
    if (!drag.on) return;
    const now = performance.now();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    const dt = Math.max((now - drag.t) / 1000, 1 / 240);
    turnBy(dy * DRAG, dx * DRAG);
    // The speed of the last moves, smoothed, for the carry after letting go.
    dragSpeed.x += ((dy * DRAG) / dt - dragSpeed.x) * 0.5;
    dragSpeed.y += ((dx * DRAG) / dt - dragSpeed.y) * 0.5;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.t = now;
  };
  const onUp = () => {
    if (!drag.on) return;
    drag.on = false;
    // Held still before letting go: no carry.
    if (performance.now() - drag.t > 80) {
      dragSpeed.x = 0;
      dragSpeed.y = 0;
    }
    root.classList.remove("is-coin-dragging");
  };
  if (finePointer) {
    window.addEventListener("pointermove", onHover, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onDrag, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);
  }
  const facingTurn = new THREE.Quaternion();
  const facingEuler = new THREE.Euler();

  let idle = THREE.MathUtils.degToRad(-45);
  let last = performance.now();

  // Drawn on GSAP's ticker, after the smooth scroll (Lenis) has moved the page
  // and ScrollTrigger has updated (they run earlier on the same ticker), so
  // the coin always matches this frame's scroll: no one-frame lag, no stutter.
  const tick = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    if (readyAt === null || !coinRot1) return;
    const intro = clamp((now - readyAt) / 1000 / INTRO);
    let p = pose(window.lenis ? window.lenis.animatedScroll : window.scrollY, intro);
    // Touch screens: the canvas moved (to the footer, or once the preloader
    // has gone), so the coin's size is worked out again for it.
    if (touch && p && (p.where !== placed || preloading() !== placedPreloading)) {
      placeOnPage(p.where);
      p = pose(window.scrollY, intro);
    }
    const shown = p && p.opacity > 0.001 && p.y > -window.innerHeight * 0.4 && p.y < window.innerHeight * 1.4;
    setStageOpacity(shown ? Number(p.opacity.toFixed(3)) : 0);
    // Only a coin in full view can be taken (not while it comes or goes).
    coinShown = Boolean(shown && p.opacity > 0.9);
    if (!coinShown && !drag.on) setGrab(false);
    if (!shown) return;

    idle += 0.15 * dt; // very slow turn on its own face
    coinRot1.quaternion.copy(initialQuat1);
    coinRot1.rotateX(p.tilt);
    coinRot1.rotateY(idle);

    // Facing the cursor: the whole model turns round the screen's axes
    // (right → turns right, up → looks up), eased over about 0.6s.
    const ease = 1 - Math.exp(-dt * 6);
    facingCursor.x += (look.x - facingCursor.x) * ease;
    facingCursor.y += (look.y - facingCursor.y) * ease;
    facingTurn.setFromEuler(facingEuler.set(facingCursor.y * LOOK, facingCursor.x * LOOK, 0));
    // The drag's turn on top: after letting go, carried on by its speed,
    // fading, then eased back to none.
    if (!drag.on) {
      const fade = Math.exp(-dt * SPIN_FADE);
      dragSpeed.x *= fade;
      dragSpeed.y *= fade;
      turnBy(dragSpeed.x * dt, dragSpeed.y * dt);
      const speed = Math.hypot(dragSpeed.x, dragSpeed.y);
      if (speed < 1.5) dragTurn.slerp(new THREE.Quaternion(), 1 - Math.exp(-dt * RETURN * (1 - speed / 1.5)));
    }
    model.quaternion.multiplyQuaternions(dragTurn, facingTurn);

    let px = p.x;
    let py = p.y;
    // From the screen to the canvas on the page: its place on the page (which
    // scrolls with it), plus how far the motion takes it from there, eased
    // a little (about 80 ms): that part follows the scroll, which the
    // phone's browser reports to scripts late and unevenly.
    if (touch) {
      const offset = p.y - p.place;
      drift += (offset - drift) * (justPlaced ? 1 : 1 - Math.exp(-dt * 12));
      justPlaced = false;
      py = p.place + window.scrollY - placedTop + drift;
    }
    const width = view.w;
    const height = view.h;
    camera.setViewOffset(width, height, width / 2 - px, height / 2 - py, width, height);
    camera.zoom = p.zoom;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  gsap.ticker.add(tick);

  // Touch screens: the canvas lies on the page around the coin's place (the
  // hero's, then the footer's), so it scrolls with the page itself. A fixed
  // canvas drawn from the scroll position lagged behind the page there and
  // the coin moved in jerks (user report, iPhone 13): the phone's browser
  // scrolls on its own and reports the position to scripts a little late.
  // Its place without the preloader's push (a transform on the picture);
  // while the preloader runs the canvas also reaches a screen further down,
  // where the coin hangs before it is pushed up (src/js/preloader.js).
  let placed = null;
  let placedTop = 0;
  let drift = 0;
  let justPlaced = false;
  let placedPreloading = false;
  const preloading = () => document.documentElement.classList.contains("is-preloading");
  const placeOnPage = (where) => {
    const picture = anchors[where];
    if (!picture) return;
    const rect = picture.getBoundingClientRect();
    const pushed = gsap.getProperty(picture, "y") || 0;
    const top = rect.top - pushed + window.scrollY;
    placedPreloading = preloading();
    // Room for the motion: in the hero the drop on load above and the sink
    // as the page scrolls below; in the footer the drop from above.
    const screen = window.innerHeight;
    const above = (where === "hero" ? INTRO_DROP : DROP) * screen + rect.height;
    const below = rect.height + (where === "hero" ? 0.6 * screen : 0) + (placedPreloading ? screen : 0);
    placedTop = Math.max(0, top - above);
    const bottom = top + rect.height + below;
    view.w = document.documentElement.clientWidth;
    view.h = Math.round(bottom - placedTop);
    Object.assign(stage.style, { position: "absolute", inset: "auto", left: "0", top: `${placedTop}px`, width: `${view.w}px`, height: `${view.h}px` });
    renderer.setSize(view.w, view.h);
    setAspect(view.w / view.h);
    placed = where;
    justPlaced = true;
  };

  const onResize = () => {
    if (touch) {
      if (placed) placeOnPage(placed);
      return;
    }
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    renderer.setSize(view.w, view.h);
    setAspect(view.w / view.h);
  };
  window.addEventListener("resize", onResize);

  // The graphics context can be taken away (phones short of graphics memory:
  // the canvas goes blank with no error; user report: no coin on a phone).
  // Then the coin pictures come back in its place.
  const onContextLost = (event) => {
    event.preventDefault();
    gsap.ticker.remove(tick);
    stage.remove();
    fallback();
  };
  renderer.domElement.addEventListener("webglcontextlost", onContextLost);

  return () => {
    gsap.ticker.remove(tick);
    renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerout", onPointerOut);
    window.removeEventListener("pointermove", onHover);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onDrag);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    window.removeEventListener("blur", onUp);
    if (hoverPending) cancelAnimationFrame(hoverPending);
    root.classList.remove("is-coin-grab", "is-coin-dragging");
    renderer.dispose();
    stage.remove();
    if (arrived) {
      gsap.killTweensOf(coinMotion);
      coinMotion.fade = 1;
    }
  };
}
