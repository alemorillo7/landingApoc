export const EASE_OUT = [0.22, 1, 0.36, 1];

// Si se mostró la entrada con el logo (index.html), el hero espera a que se abra la cortina
export const INTRO_DELAY = typeof window !== "undefined" && window.__apocIntro ? 0.85 : 0;
