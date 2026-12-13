(function renderHeroCircuit() {
  const canvas = document.querySelector(".hero-circuit");
  const hero = canvas?.closest(".hero");
  const context = canvas?.getContext("2d");
  if (!context || !hero) return;

  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const chipX = 1.04;
  const chipZ = -0.12;
  const boardWidth = 5.25;
  const boardDepth = 3.38;
  const height = .19;
  const corners = (x, z, w, d, y) => [
    [x - w, z - d, y], [x + w, z - d, y],
    [x + w, z + d, y], [x - w, z + d, y]
  ];
  const board = corners(0, 0, boardWidth, boardDepth, 0);
  const packageBase = corners(chipX, chipZ, 1.02, .84, .035);
  const packageTop = corners(chipX, chipZ, 1.02, .84, height);
  const die = corners(chipX, chipZ, .55, .44, height + .008);
  const dieBorder = corners(chipX, chipZ, .72, .6, height + .006);
  const pinSets = [
    { x: -1, z: 0, reach: 5.83, edge: 1.02 },
    { x: 1, z: 0, reach: 3.86, edge: 1.02 },
    { x: 0, z: -1, reach: 2.92, edge: .84 },
    { x: 0, z: 1, reach: 3.12, edge: .84 }
  ];
  const traces = [];
  for (const side of pinSets) {
    for (let i = 0; i < 7; i++) {
      const lane = (i - 3) * .208;
      const point = (distance, offset, y = .015) => [
        chipX + side.x * distance - side.z * offset,
        chipZ + side.z * distance + side.x * offset, y
      ];
      const pin = point(side.edge - .025, lane, .092);
      const lead = point(side.edge + .22, lane);
      const fan = side.edge + .75 + (3 - Math.abs(i - 3)) * .125;
      const route = [
        lead, point(fan, lane), point(fan + .47, lane * 2.23),
        point(side.reach - .21 * Math.abs(i - 3), lane * 2.23)
      ];
      const lengths = route.slice(1).map((p, j) => Math.hypot(p[0] - route[j][0], p[1] - route[j][1]));
      const length = lengths.reduce((sum, span) => sum + span, 0);
      traces.push({ route, lengths, length, pin, phase: (i * .129 + traces.length * .071) % 1 });
    }
  }

  let width = 0;
  let depth = 0;
  let pixelRatio = 1;
  let frame = 0;
  let previousTime = 0;
  let activeUntil = 0;
  let inView = true;
  let tiltX = 0;
  let tiltY = 0;
  let targetX = 0;
  let targetY = 0;

  function draw(time, moving) {
    const small = width < 650;
    const scale = Math.min(width / (small ? 8.6 : 12.5), depth / 6.6);
    const originX = width * (small ? .60 : .665);
    const originY = depth * (small ? .44 : .53);
    const azimuth = -.33 + tiltX * .16;
    const elevation = .58 + tiltY * .145;
    const yawCos = Math.cos(azimuth);
    const yawSin = Math.sin(azimuth);
    const pitchCos = Math.cos(elevation);
    const pitchSin = Math.sin(elevation);

    // Project the board, pins and raised package through the same perspective camera.
    function project([x, z, y]) {
      const horizontal = x * yawCos - z * yawSin;
      const forward = x * yawSin + z * yawCos;
      const vertical = forward * pitchSin - y * pitchCos;
      const distance = forward * pitchCos + y * pitchSin;
      const perspective = 13.8 / (13.8 - distance);
      return [originX + horizontal * scale * perspective, originY + vertical * scale * perspective];
    }

    function path(points, close = false) {
      const [first, ...rest] = points.map(project);
      context.beginPath();
      context.moveTo(...first);
      for (const point of rest) context.lineTo(...point);
      if (close) context.closePath();
    }

    function stroke(points, color, thickness = 1) {
      path(points);
      context.strokeStyle = color;
      context.lineWidth = thickness;
      context.stroke();
    }

    function surface(points, color, edge) {
      path(points, true);
      context.fillStyle = color;
      context.fill();
      context.strokeStyle = edge;
      context.lineWidth = 1;
      context.stroke();
    }

    function contact(point, radius, color) {
      const [x, y] = project(point);
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    }

    function signalPoint(trace, progress) {
      let distance = trace.length * Math.max(0, Math.min(1, progress));
      let segment = 0;
      while (segment < trace.lengths.length - 1 && distance > trace.lengths[segment]) {
        distance -= trace.lengths[segment++];
      }
      const fraction = distance / trace.lengths[segment];
      const start = trace.route[segment];
      const end = trace.route[segment + 1];
      return start.map((value, index) => value + (end[index] - value) * fraction);
    }

    context.clearRect(0, 0, width, depth);
    context.lineCap = "round";
    context.lineJoin = "round";
    surface(board, "#111d16b8", "#74995485");

    for (let i = -10; i <= 10; i++) {
      const x = i * .47;
      stroke([[x, -boardDepth, .004], [x, boardDepth, .004]], "#86a8751d");
    }
    for (let i = -6; i <= 6; i++) {
      const z = i * .47;
      stroke([[-boardWidth, z, .004], [boardWidth, z, .004]], "#86a8751d");
    }
    const inner = corners(0, 0, boardWidth - .11, boardDepth - .11, .008);
    stroke([...inner, inner[0]], "#b1cc8253");

    for (const [i, trace] of traces.entries()) {
      stroke(trace.route, i % 3 === 0 ? "#a4d5797c" : "#6d9c586d", small ? .85 : 1.12);
      stroke([trace.pin, trace.route[0]], "#bdce8daf", small ? 1.2 : 1.7);
      contact(trace.route.at(-1), small ? 1.65 : 2.3, "#b4d97d9b");
      if (!moving && i % 4 !== 0) continue;
      const progress = moving ? (time / 2350 + trace.phase) % 1 : trace.phase;
      const tail = [0, .026, .052, .078].map(offset => signalPoint(trace, progress - offset));
      stroke(tail, "#bdff7775", small ? 2.1 : 3.8);
      stroke(tail, "#d8f69aee", small ? 1 : 1.5);
      contact(tail[0], small ? 1.8 : 2.4, "#ecffc6");
    }

    for (const x of [-4.66, 4.65]) {
      for (const z of [-2.85, 2.84]) {
        contact([x, z, .012], small ? 3 : 5, "#617c4b");
        contact([x, z, .02], small ? 1.4 : 2.4, "#111b15");
      }
    }

    surface([packageBase[2], packageBase[3], packageTop[3], packageTop[2]], "#142118", "#85a46287");
    surface([packageBase[0], packageBase[3], packageTop[3], packageTop[0]], "#263720", "#a3c47979");
    surface(packageTop, "#1c2b1f", "#b6de82aa");
    surface(dieBorder, "#111a16", "#729c5ab8");
    surface(die, "#384d2b", "#b6de82a9");
    for (let i = -2; i <= 2; i++) {
      const offset = i * .12;
      stroke([
        [chipX - .4, chipZ + offset, height + .014],
        [chipX + .4, chipZ + offset, height + .014]
      ], "#b8de8c45", .9);
      stroke([
        [chipX + offset, chipZ - .31, height + .014],
        [chipX + offset, chipZ + .31, height + .014]
      ], "#b8de8c45", .9);
    }
    contact([chipX - .84, chipZ - .65, height + .018], small ? 1.6 : 2, "#d8f69a");
  }

  function tick(time) {
    frame = 0;
    if (!width || !depth || !inView || document.hidden) return;
    const moving = motion.matches && time < activeUntil;
    const elapsed = previousTime ? Math.min(45, time - previousTime) : 16;
    previousTime = time;
    const ease = 1 - Math.exp(-elapsed / 105);
    tiltX = motion.matches ? tiltX + (targetX - tiltX) * ease : 0;
    tiltY = motion.matches ? tiltY + (targetY - tiltY) * ease : 0;
    draw(time, moving);
    if (moving) requestFrame();
  }

  function requestFrame() {
    if (!frame && inView && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.round(rect.width);
    depth = Math.round(rect.height);
    pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(depth * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    requestFrame();
  }

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(hero);
  else window.addEventListener("resize", resize);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) requestFrame();
    }).observe(hero);
  }

  hero.addEventListener("pointermove", event => {
    if (!motion.matches || !pointer.matches || event.pointerType !== "mouse") return;
    const rect = hero.getBoundingClientRect();
    targetX = ((event.clientX - rect.left) / rect.width - .5) * 2;
    targetY = ((event.clientY - rect.top) / rect.height - .5) * 2;
    activeUntil = performance.now() + 1800;
    requestFrame();
  }, { passive: true });

  hero.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
    if (motion.matches) activeUntil = performance.now() + 600;
    requestFrame();
  });

  motion.addEventListener("change", () => {
    activeUntil = motion.matches ? performance.now() + 4000 : 0;
    targetX = targetY = 0;
    requestFrame();
  });
  document.addEventListener("visibilitychange", requestFrame);
  if (motion.matches) activeUntil = performance.now() + 4200;
  resize();
})();
