/** Procedural input, deliberately separate from the real camera pipeline. */
function createDemoPose(seconds) {
  const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
  const t = seconds;
  const beat = 0.007 * Math.sin(t * Math.PI * 2 * 5);
  points[0] = { x: 0.5 + 0.035 * Math.sin(t * 0.65), y: 0.32 + 0.035 * Math.cos(t * 0.85), visibility: 1 };
  points[15] = { x: 0.5 + 0.27 * Math.cos(t * 0.68), y: 0.48 + 0.24 * Math.sin(t * 1.03), visibility: 1 };
  points[16] = { x: 0.5 + 0.24 * Math.cos(-t * 0.73 + 1.2), y: 0.48 + 0.25 * Math.sin(-t * 1.09 + 1.2), visibility: 1 };
  points[25] = { x: 0.45, y: 0.74 + beat, visibility: 1 };
  points[26] = { x: 0.55, y: 0.74 + beat, visibility: 1 };
  return points;
}
