import { getMoonIllumination } from "suncalc";

export function moonState(date: Date) {
  const illumination = getMoonIllumination(date);
  const { fraction, phase, waxing, angle } = illumination;
  const name = fraction < 0.005 ? "New Moon"
    : fraction > 0.995 ? "Full Moon"
    : Math.abs(fraction - 0.5) < 0.015 ? (waxing ? "First Quarter" : "Last Quarter")
    : `${waxing ? "Waxing" : "Waning"} ${fraction < 0.5 ? "Crescent" : "Gibbous"}`;
  // Phase angle at the Moon: fraction = (1 + cos(i)) / 2.
  const z = 2 * fraction - 1;
  const limb = Math.sqrt(Math.max(0, 1 - z * z));
  const radians = angle * Math.PI / 180;
  return {
    fraction, phase, name,
    // North is up; celestial east is left. No location permission is needed.
    light: { x: -Math.sin(radians) * limb, y: -Math.cos(radians) * limb, z },
  };
}

export type MoonState = ReturnType<typeof moonState>;

/** Orthographic sphere with a sunlight terminator, plus faint earthshine. */
export function moonPixels(size: number, state: MoonState, texture?: ImageData) {
  const pixels = new Uint8ClampedArray(size * size * 4);
  const radius = size / 2 - 1;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = (col + 0.5 - size / 2) / radius;
      const y = (row + 0.5 - size / 2) / radius;
      const r2 = x * x + y * y;
      if (r2 >= 1) continue;
      const z = Math.sqrt(1 - r2);
      const sunlight = Math.max(0, x * state.light.x + y * state.light.y + z * state.light.z);
      const brightness = 0.025 + 0.975 * Math.pow(sunlight, 0.45);
      // NASA's equirectangular map is centered on lunar longitude 0 degrees.
      const u = 0.5 + Math.atan2(x, z) / (2 * Math.PI);
      const v = 0.5 + Math.asin(y) / Math.PI;
      const source = texture ? (Math.min(texture.height - 1, Math.floor(v * texture.height)) * texture.width
        + Math.min(texture.width - 1, Math.floor(u * texture.width))) * 4 : 0;
      const dest = (row * size + col) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const albedo = texture ? texture.data[source + channel] : 205;
        pixels[dest + channel] = albedo * brightness;
      }
      pixels[dest + 3] = Math.min(1, (1 - Math.sqrt(r2)) * radius) * 255;
    }
  }
  return pixels;
}
