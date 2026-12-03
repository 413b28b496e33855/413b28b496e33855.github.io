// Sisyphus scene: a shaded, textured ASCII boulder rolling up an endless hill.
// Pure function frame(t) -> array of strings. Shared by the page and by node for testing.
(function (root) {
  const W = 120, H = 44;
  const K = 1.82;                 // cell height / cell width (monospace, line-height 1)
  const TAN = 0.6, SIN = 0.5145, COS = 0.8575;    // hill slope, about 31 degrees
  const X_SUMMIT = 100, Y0 = 2;
  const R = 10.4;                 // boulder radius, in column units (was 16; -35%)
  const SPEED = 0.35;             // ground drift per frame (world units)
  const RAMP = "@%#&8*o+=~-:,. ";  // dense ink (dark) -> blank (lit), black-on-orange

  const groundY = x => Y0 + TAN * Math.min(x, X_SUMMIT);
  const rowOf = y => H - 1 - y / K;

  // ---- value noise -------------------------------------------------------
  function hash3(i, j, k) {
    let n = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const fade = v => v * v * (3 - 2 * v);
  function noise3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
    const l = (a, b, f) => a + (b - a) * f;
    const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
    return l(l(l(c(0,0,0), c(1,0,0), xf), l(c(0,1,0), c(1,1,0), xf), yf),
             l(l(c(0,0,1), c(1,0,1), xf), l(c(0,1,1), c(1,1,1), xf), yf), zf);
  }
  const fbm = (x, y, z) => 0.55 * noise3(x, y, z) + 0.3 * noise3(2.1 * x, 2.1 * y, 2.1 * z) + 0.15 * noise3(4.3 * x, 4.3 * y, 4.3 * z);

  // Light from upper left, toward the viewer.
  const L = (() => { const v = [-0.55, 0.62, 0.56]; const m = Math.hypot(...v); return v.map(c => c / m); })();

  // Boulder rests where it touches the slope at x = CONTACT; its centre sits along the slope normal.
  const CONTACT = 60;
  const CX0 = CONTACT - R * SIN, CY0 = groundY(CONTACT) + R * COS;

  function frame(t) {
    const g = Array.from({ length: H }, () => Array(W).fill(" "));
    const put = (r, c, ch) => { r = Math.round(r); if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = ch; };

    // ---- the hill: surface line + body texture drifting down the slope ----
    const drift = SPEED * t;
    for (let c = 0; c < W; c++) {
      const yg = groundY(c);
      const rs = Math.round(rowOf(yg));
      const rPrev = Math.round(rowOf(groundY(c - 1)));
      put(rs, c, c >= X_SUMMIT ? "_" : (rs !== rPrev ? "/" : "_"));
      for (let r = rs + 1; r < H; r++) {
        const y = (H - 1 - r) * K;
        // move texture down-left along the slope; the summit plateau stays still
        const moving = c < X_SUMMIT - 2;
        const u = moving ? c + drift * COS : c, v = moving ? y + drift * SIN : y;
        const n = fbm(u / 3.2, v / 3.2, 7.7);
        const depth = (yg - y) / K;                       // rows below the surface
        // cast shadow: light comes from the upper left, so it falls uphill-right of the rock
        const SO = 7 * R / 16;                            // shadow offset/size follow the boulder
        const sx = c - (CONTACT + SO), sy = (y - (groundY(CONTACT + SO) - 1)) * 1.6;
        const shade = Math.max(0, 1 - Math.hypot(sx / (13 * R / 16), sy / (7 * R / 16)));
        const tone = n + 0.35 * shade + (depth < 1.5 ? 0.2 : depth < 3.5 ? 0.1 : 0);
        if (tone > 0.86) put(r, c, "%");
        else if (tone > 0.74) put(r, c, ":");
        else if (tone > 0.6) put(r, c, ".");
        else if (tone > 0.5) put(r, c, "`");
      }
    }

    // summit flag, forever out of reach
    const fx = 112, fr = Math.round(rowOf(groundY(fx)));
    put(fr - 1, fx, "|"); put(fr - 2, fx, "|"); put(fr - 3, fx, "|"); put(fr - 3, fx + 1, "\\"); put(fr - 2, fx + 1, "/");

    // ---- dust kicked downhill from the contact point ---------------------
    const contactX = CONTACT, contactY = groundY(CONTACT);
    for (let k = 0; k < 7; k++) {
      const life = 26, age = (t + k * 4) % life;
      const seed = Math.floor((t + k * 4) / life) * 7 + k;
      const vx = -(0.6 + hash3(seed, 1, 2) * 0.9), vy = 0.35 + hash3(seed, 3, 4) * 0.5;
      const x = contactX - 2 + vx * age;
      const y = contactY + 0.5 + vy * age - 0.035 * age * age;
      if (y > groundY(x) - 0.5) put(rowOf(y), Math.round(x), age < 8 ? "," : ".");
    }

    // ---- the boulder --------------------------------------------------------
    const ang = SPEED * t / R;            // clockwise roll, uphill to the right
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const c0 = Math.floor(CX0 - R * 1.2), c1 = Math.ceil(CX0 + R * 1.2);
    const r0 = Math.floor(rowOf(CY0 + R * 1.2)), r1 = Math.ceil(rowOf(CY0 - R * 1.2));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const dx = c - CX0, dy = (H - 1 - r) * K - CY0;
      // body-frame coordinates (undo the roll) so features turn with the rock
      const bx = ca * dx - sa * dy, by = sa * dx + ca * dy;
      const phi = Math.atan2(by, bx);
      // lumpy silhouette that rotates with the rock
      const Rp = R * (0.9 + 0.13 * noise3(Math.cos(phi) * 1.6 + 5, Math.sin(phi) * 1.6 + 5, 1.3)
                          + 0.05 * noise3(Math.cos(phi) * 4.5 + 9, Math.sin(phi) * 4.5 + 9, 2.1));
      const rho = Math.hypot(dx, dy);
      if (rho > Rp) continue;
      const z = Math.sqrt(Math.max(0, Rp * Rp - rho * rho));
      const nx = dx / Rp, ny = dy / Rp, nz = z / Rp;
      const diffuse = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      // surface detail sampled in the body frame
      const TS = 5.5 * R / 16;                                 // texture scale follows boulder size
      const p = [bx / TS, by / TS, z / TS];
      const base = fbm(p[0] + 11, p[1] + 3, p[2] + 7);
      const crack = Math.abs(noise3(p[0] * 1.7 + 2, p[1] * 1.7 + 8, p[2] * 1.7 + 4) - 0.5);
      let albedo = 0.55 + 0.6 * (base - 0.5);
      if (crack < 0.035) albedo *= 0.35;                       // cracks
      if (noise3(p[0] * 2.6 + 30, p[1] * 2.6, p[2] * 2.6) > 0.8) albedo *= 0.6; // pits
      let b = 0.03 + 1.05 * Math.pow(diffuse, 0.85) * (0.35 + albedo);
      if (rho > Rp - 1.1) b *= 0.3;                            // dark outline
      b = Math.min(0.97, Math.max(0, b));
      put(r, c, RAMP[Math.floor(b * (RAMP.length - 1) + 0.5)]);
    }

    return g.map(row => row.join(""));
  }

  // one "push" = one full turn of the boulder
  const framesPerPush = Math.round(2 * Math.PI * R / SPEED);
  const api = { frame, W, H, framesPerPush };
  if (typeof module !== "undefined") module.exports = api; else root.Sisyphus = api;
})(this);
