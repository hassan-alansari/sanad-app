// three nested wavy rings: r = R + 0.07R*cos(12t)
const ring = (R) => {
  let d = '';
  for (let k = 0; k < 144; k++) {
    const t = (k / 144) * Math.PI * 2, r = R + 0.07 * R * Math.cos(12 * t);
    d += (k ? ' L' : 'M') + (60 + r * Math.cos(t)).toFixed(1) + ' ' + (60 + r * Math.sin(t)).toFixed(1);
  }
  return d + 'Z';
};
export const RINGS = [ring(50), ring(34), ring(18)];
