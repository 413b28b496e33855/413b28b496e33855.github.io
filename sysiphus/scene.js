// Sisyphus scene renderer. Pure function: frame(t) -> array of strings.
// Shared by the page and by node for testing.
(function (root) {
  const W = 64, H = 20;
  const SUMMIT_ROW = 2;

  // Ground: rises 1 row every 3 columns, then a plateau with a flag at the summit.
  function groundRow(x) { return Math.max(SUMMIT_ROW, H - 1 - Math.floor(x / 3)); }

  // Small deterministic hash -> [0,1)
  function h(a, b) {
    let n = (a * 374761393 + b * 668265263) | 0;
    n = (n ^ (n >>> 13)) * 1274126177 | 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  const BOULDER = [
    "  ____  ",
    " /    \\ ",
    "|      |",
    " \\____/ ",
  ];
  // Interior cells in clockwise order (top moves right when rolling uphill to the right).
  const SPIN = [[1,2],[1,3],[1,4],[1,5],[2,6],[2,5],[2,4],[2,3],[2,2],[2,1]];

  const MAN = [
    [ // stride A
      "   o ",
      "  /|=",
      "  /  ",
      " / \\ ",
    ],
    [ // stride B
      "   o ",
      "  /|=",
      "  /  ",
      "  |\\ ",
    ],
  ];

  const BX = 30; // boulder left column (fixed: the treadmill moves, the boulder doesn't)

  function frame(t) {
    const g = Array.from({ length: H }, () => Array(W).fill(" "));
    const put = (r, c, ch) => { if (r >= 0 && r < H && c >= 0 && c < W) g[r][c] = ch; };

    // Ground surface + underground texture. Texture uses an along-slope coordinate
    // u = x + t, so it drifts down the hill while the hill itself stays put.
    for (let x = 0; x < W; x++) {
      const r = groundRow(x);
      const prev = x === 0 ? r : groundRow(x - 1);
      put(r, x, r !== prev ? "/" : "_");
      if (x >= 51) {             // the summit is solid and still
        for (let d = 1; r + d < H; d++) if (h(x, d * 7 + 3) < 0.12) put(r + d, x, ".");
        continue;
      }
      const u = x + t;
      for (let d = 1; r + d < H; d++) {
        const v = h(Math.floor(u / 1), d * 7 + 3);
        if (v < 0.10) put(r + d, x, ".");
        else if (v < 0.13) put(r + d, x, ":");
        else if (v < 0.145) put(r + d, x, "'");
      }
      // pebbles sliding down the surface
      if (h(u, 991) < 0.05 && x < BX - 6) put(r - 1, x, ",");
    }

    // Summit flag, forever out of reach.
    const fx = 57, fr = groundRow(fx);
    put(fr - 1, fx, "|"); put(fr - 2, fx, "|"); put(fr - 2, fx + 1, ">"); put(fr - 3, fx, "|");

    // Boulder: bottom row sits just above the ground under its middle.
    const bBottom = groundRow(BX + 4) - 1;
    const bTop = bBottom - (BOULDER.length - 1);
    BOULDER.forEach((line, i) => {
      for (let j = 0; j < line.length; j++) {
        const inside = (i === 1 && j >= 2 && j <= 5) || (i === 2 && j >= 1 && j <= 6);
        if (line[j] !== " " || inside) put(bTop + i, BX + j, inside ? " " : line[j]);
      }
    });
    // clear ground poking through the boulder's lower half
    for (let i = 1; i < BOULDER.length; i++) for (let j = 1; j < 7; j++) {
      if (BOULDER[i][j] === " ") put(bTop + i, BX + j, " ");
    }
    const a = SPIN[t % SPIN.length], b = SPIN[(t + 5) % SPIN.length];
    put(bTop + a[0], BX + a[1], "o");
    put(bTop + b[0], BX + b[1], ".");

    // Sisyphus, hands on the boulder, feet on the slope.
    const man = MAN[Math.floor(t / 3) % 2];
    const mx = BX - man[0].length;          // right edge touches boulder
    const mBottom = groundRow(mx + 2) - 1;
    const mTop = mBottom - (man.length - 1);
    man.forEach((line, i) => {
      for (let j = 0; j < line.length; j++) if (line[j] !== " ") put(mTop + i, mx + j, line[j]);
    });

    return g.map(row => row.join(""));
  }

  const api = { frame, W, H };
  if (typeof module !== "undefined") module.exports = api; else root.Sisyphus = api;
})(this);
