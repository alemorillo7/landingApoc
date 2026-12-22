// Guion de la escena: todo se calcula a partir de un solo número, p (0 a 1), el avance del scroll.

export const MODULES = ["Stock", "Ventas", "Presupuestos", "Clientes", "Finanzas", "Reportes"];

// Medidas de la pieza: seis bloques (3 x 2) que cerrados dan una pantalla 16:10
export const BLOCK = { width: 1.6, depth: 1.5, height: 0.36 };
export const BOARD = { width: BLOCK.width * 3, height: BLOCK.depth * 2 };

export const BEATS = {
  sort: [0.05, 0.27], // los papeles sueltos se ordenan en pilas
  rise: [0.34, 0.46], // cada pila queda dentro de un módulo
  join: [0.48, 0.57], // los módulos se cierran en una sola pieza
  lift: [0.58, 0.7], // la pieza se para de frente
  light: [0.64, 0.73], // y se prende
};

// Pantallas de clientes: cuándo empieza cada una
export const SCREEN_STARTS = [0.71, 0.82, 0.91];

// Textos que acompañan: ventana de p en la que se leen
export const PANELS = {
  hero: [-1, 0.1],
  papers: [0.1, 0.34],
  modules: [0.34, 0.57],
  system: [0.57, 0.71],
  screens: [[0.71, 0.82], [0.82, 0.91], [0.91, 2]],
};

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
export const span = (p, [from, to]) => clamp01((p - from) / (to - from));
export const isWithin = (p, [from, to]) => p >= from && p < to;

// Tramo propio del elemento i de n dentro de un tramo general, para que no arranquen todos juntos
export function stagger(t, i, n, overlap = 0.55) {
  const length = 1 - overlap * ((n - 1) / n);
  const start = ((1 - length) * i) / Math.max(1, n - 1);
  return clamp01((t - start) / length);
}

// Cámara: posición y punto de mira en cada momento. `frame` es el ancho que tiene que entrar en cuadro.
const SHOTS = [
  { p: 0, pos: [0, 2.3, 11], look: [0, 2.05, 0], frame: 5.6 },
  { p: 0.05, pos: [0, 2.3, 11], look: [0, 2.05, 0], frame: 5.6 },
  { p: 0.27, pos: [3.4, 6, 7.4], look: [0, 0.1, 0], frame: 7 },
  { p: 0.46, pos: [-1.2, 5.6, 7.6], look: [0, 0.15, 0], frame: 7.8 },
  { p: 0.57, pos: [-3.2, 4.9, 6.8], look: [0, 0.2, 0], frame: 7.2 },
  { p: 0.71, pos: [-2.7, 2.6, 8.4], look: [0, 1.9, 0], frame: 5.5 },
  { p: 0.86, pos: [1.6, 2.1, 8.8], look: [0, 1.9, 0], frame: 5.5 },
  { p: 1, pos: [2.4, 2.5, 8.6], look: [0, 1.9, 0], frame: 5.9 },
];

export function shotAt(p) {
  let i = 0;
  while (i < SHOTS.length - 2 && p > SHOTS[i + 1].p) i += 1;
  const a = SHOTS[i];
  const b = SHOTS[i + 1];
  const t = smooth(span(p, [a.p, b.p]));
  const mix = (key) => a[key].map((v, k) => lerp(v, b[key][k], t));
  return { pos: mix("pos"), look: mix("look"), frame: lerp(a.frame, b.frame, t) };
}

// Qué pantalla se ve: 0, 1, 2 con la transición entre medio (0.4 = pasando de la primera a la segunda)
export function screenAt(p) {
  let value = 0;
  for (let i = 1; i < SCREEN_STARTS.length; i += 1) {
    value += span(p, [SCREEN_STARTS[i] - 0.025, SCREEN_STARTS[i] + 0.015]);
  }
  return value;
}
