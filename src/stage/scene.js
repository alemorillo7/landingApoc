import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawDocuments, drawLabel } from "./documents.js";
import { BEATS, BLOCK, BOARD, MODULES, lerp, screenAt, shotAt, smooth, span, stagger } from "./timeline.js";

const GRAFITO = 0x2a2a2a;
const VERDE = 0x3f5744;
const VERDE_CLARO = 0x9dbba2;
const FOV = 34;
const SHEET = { width: 0.95, height: 1.25 };
const LAYER = 0.024; // separación entre papeles apilados
const OPEN_GAP = 0.44; // aire entre módulos antes de encastrar

// Lugar de cada módulo en la grilla de 3 x 2, de -1 a 1 en x y ±0.5 en z
const slotOf = (i) => ({ col: (i % 3) - 1, row: Math.floor(i / 3) - 0.5 });

function canvasTexture(canvas, anisotropy) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

/* ---------- papeles ---------- */

// Hoja con una curva suave. Al achicar la escala en z la curva se aplana: así "se alisa" al apilarse.
function sheetGeometry() {
  const geometry = new THREE.PlaneGeometry(SHEET.width, SHEET.height, 6, 10);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, 0.16 * (y + 0.2 * x) ** 2 - 0.05 * Math.sin(y * 4));
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Caja donde flotan los papeles. En escritorio se corta a la izquierda, donde va el texto.
const CLOUD = {
  wide: { x: [-2, 2.7], y: [0.7, 3.45], z: [-7, 1.2] },
  compact: { x: [-1.7, 1.7], y: [0.9, 3.2], z: [-4, 1.2] },
};

function looseSpot(i, total, cloud) {
  // Reparto parejo (secuencia R3): desordenado a la vista, sin amontonarse
  const u = (i * 0.8191725 + 0.31) % 1;
  const v = (i * 0.6710436 + 0.17) % 1;
  const w = (i * 0.5497005 + 0.62) % 1;
  return {
    pos: new THREE.Vector3(lerp(...cloud.x, u), lerp(...cloud.y, v), lerp(...cloud.z, w)),
    quat: new THREE.Quaternion().setFromEuler(
      new THREE.Euler((v - 0.5) * 1.1, (w - 0.5) * 1.5, (u - 0.5) * 1.3 + (i / total - 0.5) * 0.4),
    ),
    phase: u * Math.PI * 2,
  };
}

function createSheets(perPile, cloud, anisotropy) {
  const group = new THREE.Group();
  const geometry = sheetGeometry();
  const total = perPile * MODULES.length;
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

  const piles = drawDocuments().map((canvas, m) => {
    const material = new THREE.MeshStandardMaterial({
      map: canvasTexture(canvas, anisotropy),
      color: 0xe2e4df,
      roughness: 0.92,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, perPile);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);

    const sheets = Array.from({ length: perPile }, (_, k) => {
      const index = k * MODULES.length + m;
      const messy = ((index * 0.618) % 1) - 0.5;
      const restQuat = new THREE.Quaternion()
        .setFromAxisAngle(new THREE.Vector3(0, 1, 0), messy * 0.16)
        .multiply(flat);
      return { ...looseSpot(index, total, cloud), layer: k, order: index, restQuat, push: new THREE.Vector3() };
    });
    return { mesh, sheets, slot: slotOf(m) };
  });

  const matrix = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const away = new THREE.Vector3();
  const sway = new THREE.Quaternion();
  const swayEuler = new THREE.Euler();

  function update(p, time, dt, pointer) {
    group.visible = p < BEATS.rise[1] + 0.02;
    if (!group.visible) return;
    const sort = span(p, BEATS.sort);

    piles.forEach(({ mesh, sheets, slot }) => {
      const restX = slot.col * (BLOCK.width + OPEN_GAP);
      const restZ = slot.row * (BLOCK.depth + OPEN_GAP);

      sheets.forEach((s, k) => {
        const t = smooth(stagger(sort, s.order, total));
        const loose = 1 - t;

        // El puntero corre los papeles que tiene cerca, y vuelven solos
        away.set(0, 0, 0);
        if (pointer.active && loose > 0.9) {
          away.set(s.pos.x - pointer.x, s.pos.y - pointer.y, 0);
          const strength = Math.max(0, 1 - away.length() / 1.5);
          away.setLength(strength * 0.55);
        }
        s.push.lerp(away, 1 - Math.exp(-dt * 5));

        pos.set(
          lerp(s.pos.x + s.push.x, restX, t),
          lerp(s.pos.y + s.push.y + Math.sin(time * 0.5 + s.phase) * 0.07, 0.012 + s.layer * LAYER, t) +
            Math.sin(t * Math.PI) * 0.25,
          lerp(s.pos.z, restZ, t),
        );
        swayEuler.set(
          Math.sin(time * 0.37 + s.phase) * 0.07 * loose,
          Math.cos(time * 0.29 + s.phase) * 0.09 * loose + s.push.x * 0.5,
          0,
        );
        quat.slerpQuaternions(s.quat, s.restQuat, t).multiply(sway.setFromEuler(swayEuler));
        scale.z = lerp(1, 0.02, t);
        mesh.setMatrixAt(k, matrix.compose(pos, quat, scale));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  return { group, update };
}

/* ---------- módulos y pantalla ---------- */

const faceVertex = /* glsl */ `
  uniform vec2 uCell;
  varying vec2 vUv;
  varying vec2 vBoard;
  void main() {
    vUv = uv;
    vBoard = (uv + uCell) / vec2(3.0, 2.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const faceFragment = /* glsl */ `
  uniform sampler2D uLabel;
  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform vec2 uFitFrom;
  uniform vec2 uFitTo;
  uniform vec3 uInk;
  uniform float uLabelOn;
  uniform float uScreenOn;
  uniform float uMix;
  varying vec2 vUv;
  varying vec2 vBoard;

  // Cubre la pieza entera sin deformar, anclada arriba a la izquierda como una app
  vec2 cover(vec2 uv, vec2 fit) {
    return vec2(uv.x * fit.x, 1.0 - (1.0 - uv.y) * fit.y);
  }

  void main() {
    float label = texture2D(uLabel, vUv).a * uLabelOn;
    vec3 screen = mix(
      texture2D(uFrom, cover(vBoard, uFitFrom)).rgb,
      texture2D(uTo, cover(vBoard, uFitTo)).rgb,
      smoothstep(vUv.x - 0.02, vUv.x + 0.02, uMix * 1.04 - 0.02)
    );
    gl_FragColor = vec4(mix(uInk, screen, uScreenOn), max(label * (1.0 - uScreenOn), uScreenOn));
    #include <colorspace_fragment>
  }
`;

function coverFit(texture) {
  const image = texture.image.width / texture.image.height;
  const board = BOARD.width / BOARD.height;
  return image > board ? new THREE.Vector2(board / image, 1) : new THREE.Vector2(1, image / board);
}

function createBoard(screens, anisotropy) {
  const group = new THREE.Group();
  const body = new RoundedBoxGeometry(BLOCK.width, BLOCK.height, BLOCK.depth, 3, 0.02);
  const face = new THREE.PlaneGeometry(BLOCK.width, BLOCK.depth).rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: VERDE, roughness: 0.62 });
  const fits = screens.map(coverFit);

  const blocks = MODULES.map((name, i) => {
    const slot = slotOf(i);
    const block = new THREE.Group();
    const mesh = new THREE.Mesh(body, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const uniforms = {
      uCell: { value: new THREE.Vector2(slot.col + 1, 0.5 - slot.row) },
      uLabel: { value: canvasTexture(drawLabel(name), anisotropy) },
      uFrom: { value: screens[0] },
      uTo: { value: screens[0] },
      uFitFrom: { value: fits[0] },
      uFitTo: { value: fits[0] },
      uInk: { value: new THREE.Color(0xe3ece4) },
      uLabelOn: { value: 0 },
      uScreenOn: { value: 0 },
      uMix: { value: 0 },
    };
    const top = new THREE.Mesh(
      face,
      new THREE.ShaderMaterial({ uniforms, vertexShader: faceVertex, fragmentShader: faceFragment, transparent: true }),
    );
    top.position.y = BLOCK.height / 2 + 0.003;
    block.add(mesh, top);
    group.add(block);
    return { block, uniforms, slot, order: slot.col + 1 + (slot.row > 0 ? 1 : 0) };
  });

  function update(p) {
    const rise = span(p, BEATS.rise);
    const gap = OPEN_GAP * (1 - smooth(span(p, BEATS.join)));
    const lift = smooth(span(p, BEATS.lift));
    const light = span(p, BEATS.light);
    const current = screenAt(p);
    const from = Math.min(Math.floor(current), screens.length - 1);
    const to = Math.min(from + 1, screens.length - 1);

    group.visible = rise > 0;
    group.rotation.x = (lift * Math.PI) / 2;
    group.position.y = lerp(BLOCK.height / 2, 1.95, lift);

    blocks.forEach(({ block, uniforms, slot, order }, i) => {
      const up = smooth(stagger(rise, i, blocks.length));
      const change = stagger(current - from, order, 4, 0.7);
      block.visible = up > 0;
      block.scale.y = Math.max(up, 0.001);
      block.position.set(
        slot.col * (BLOCK.width + gap),
        (-BLOCK.height / 2) * (1 - up) + Math.sin(change * Math.PI) * 0.16,
        slot.row * (BLOCK.depth + gap),
      );
      uniforms.uLabelOn.value = smooth(span(up, [0.7, 1]));
      uniforms.uScreenOn.value = smooth(stagger(light, order, 4));
      uniforms.uFrom.value = screens[from];
      uniforms.uTo.value = screens[to];
      uniforms.uFitFrom.value = fits[from];
      uniforms.uFitTo.value = fits[to];
      uniforms.uMix.value = change;
    });
  }

  return { group, update };
}

/* ---------- armado ---------- */

function createLights(shadowSize) {
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(4.5, 9, 5.5);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 6, bottom: -5, near: 1, far: 22 });
  const rim = new THREE.DirectionalLight(VERDE_CLARO, 0.9);
  rim.position.set(-6, 3, -5);
  return [key, rim, new THREE.HemisphereLight(0xffffff, 0x5a605a, 1.6)];
}

function disposeTree(root) {
  root.traverse((node) => {
    node.geometry?.dispose();
    if (!node.material) return;
    node.material.map?.dispose();
    Object.values(node.material.uniforms || {}).forEach(({ value }) => value?.isTexture && value.dispose());
    node.material.dispose();
  });
}

/**
 * Monta la escena en `canvas`. `screenUrls` son las capturas de los sistemas, en orden.
 * Si `signal` se cancela durante la carga devuelve null. Si no, { setTarget(p), setPointer(x, y | null), setRunning(bool), resize(heroTextBottom), dispose() }.
 */
export async function createScene(canvas, { screenUrls, compact, signal, onProgress }) {
  const loader = new THREE.TextureLoader();
  const [screens] = await Promise.all([
    Promise.all(screenUrls.map((url) => loader.loadAsync(url))),
    document.fonts?.load("700 40px Archivo").catch(() => {}),
  ]);

  // Se desmontó mientras cargaba: no crear otro renderer sobre el mismo canvas
  if (signal.aborted) {
    screens.forEach((texture) => texture.dispose());
    return null;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  screens.forEach((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
  });

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(GRAFITO, 9, 19);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  const sheets = createSheets(compact ? 5 : 7, compact ? CLOUD.compact : CLOUD.wide, anisotropy);
  const board = createBoard(screens, anisotropy);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.42 }),
  );
  floor.receiveShadow = true;
  scene.add(floor, sheets.group, board.group, ...createLights(compact ? 1024 : 2048));

  let size = { width: 1, height: 1 };
  let heroTextBottom = 0;
  let target = 0;
  let current = 0;
  let running = false;
  let frame = 0;
  let last = 0;
  const pointer = { x: 0, y: 0, ndcX: 0, ndcY: 0, active: false };
  const tilt = new THREE.Vector2();
  const look = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const halfTan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

  // En pantallas anchas la escena va a la derecha del texto.
  // En el celular va arriba, salvo en el hero: ahí los papeles arrancan donde termina el texto.
  function framing(p) {
    const wide = size.width >= 960;
    if (wide) return { share: 0.6, x: 0.2, y: 0 };
    const underText = (heroTextBottom + size.width * 0.44) / size.height - 0.5;
    return { share: 0.96, x: 0, y: lerp(underText, -0.17, smooth(span(p, [0.04, 0.16]))) };
  }

  function placeCamera(p, dt) {
    const shot = shotAt(p);
    const { share, x, y } = framing(p);
    look.fromArray(shot.look);
    offset.fromArray(shot.pos).sub(look);
    const visible = 2 * offset.length() * halfTan * camera.aspect * share;
    const needed = compact ? lerp(3.6, shot.frame, span(p, BEATS.sort)) : shot.frame;
    const zoom = Math.max(compact ? 0.8 : 1, needed / visible);
    offset.multiplyScalar(zoom);
    scene.fog.near = 9 * zoom;
    scene.fog.far = 19 * zoom;

    tilt.x = lerp(tilt.x, pointer.active ? pointer.ndcX : 0, 1 - Math.exp(-dt * 3));
    tilt.y = lerp(tilt.y, pointer.active ? pointer.ndcY : 0, 1 - Math.exp(-dt * 3));
    offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -tilt.x * 0.07);
    offset.y += tilt.y * 0.35;

    camera.position.copy(look).add(offset);
    camera.lookAt(look);
    camera.setViewOffset(size.width, size.height, -x * size.width, -y * size.height, size.width, size.height);
  }

  function render(now) {
    frame = running ? requestAnimationFrame(render) : 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    current += (target - current) * (1 - Math.exp(-dt * 6));
    if (Math.abs(target - current) < 0.0001) current = target;

    placeCamera(current, dt);
    sheets.update(current, now / 1000, dt, pointer);
    board.update(current);
    renderer.render(scene, camera);
    onProgress?.(current);
  }

  function resize(textBottom) {
    heroTextBottom = textBottom;
    size = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.75));
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
  }

  // Compila y sube a la placa todo lo que aparece más adelante, para que el scroll no se trabe la primera vez
  async function warmUp() {
    await renderer.compileAsync(scene, camera);
    [0.42, 0.8, 0].forEach((p) => {
      placeCamera(p, 0);
      sheets.update(p, 0, 0, pointer);
      board.update(p);
      renderer.render(scene, camera);
    });
  }

  resize(0);
  screens.forEach((texture) => renderer.initTexture(texture));
  await warmUp();

  return {
    resize,
    setTarget(p) {
      target = p;
    },
    // Coordenadas de -1 a 1 dentro del escenario, o null cuando el puntero se va
    setPointer(ndcX, ndcY) {
      pointer.active = ndcX !== null;
      if (!pointer.active) return;
      const { x, y } = framing(current);
      const halfHeight = camera.position.distanceTo(look) * halfTan;
      Object.assign(pointer, {
        ndcX,
        ndcY,
        x: look.x + (ndcX - x * 2) * halfHeight * camera.aspect,
        y: look.y + (ndcY + y * 2) * halfHeight,
      });
    },
    setRunning(next) {
      if (next === running) return;
      running = next;
      if (running) {
        last = performance.now();
        frame = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(frame);
      }
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      disposeTree(scene);
      screens.forEach((texture) => texture.dispose());
      renderer.dispose();
    },
  };
}
