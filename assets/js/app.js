/*
 * The page itself: which tab is open, what each chart shows, and how the page moves between sections.
 * The numbers are in assets/data, the texts are in index.html.
 */
class ThesisPage extends View {
  constructor() {
    super();
    this.state = {
      tab: 0,
      site: -1,
      z: 1,
      cx: 50,
      cy: 50,
      drag: false,
      cat: -1,
      am: 1,
      fc: 0,
      ax: 0,
      zv: 'us',
      zb: -1,
      zt: -1,
      sub: 0,
      pad: 0,
      pmin: 620,
      dr: 'A',
      ds: 0,
      pm: 1,
      note: false,
    };
  }
  componentDidMount() {
    this._spy = () => {
      if (this._lock && Date.now() < this._lock) return;
      const ids = this.ids(this.state.tab),
        line = this.bar() + 70;
      let k = 0;
      ids.forEach((id, i) => {
        const e = document.getElementById(id);
        if (e && e.getBoundingClientRect().top <= line) k = i;
      });
      const end = document.getElementById('conclusion');
      if (end && end.getBoundingClientRect().top <= line) k = -1;
      if (ids.length && k !== this.state.sub) this.setState({ sub: k });
    };
    this._fit = () => this.fit();
    window.addEventListener('scroll', this._spy, { passive: true });
    this._whl = (e) => this.wheel(e);
    this._tch = (e) => {
      if (e.type !== 'keydown' || /^(Arrow|Page|Home|End)/.test(e.key)) this.free();
    };
    window.addEventListener('wheel', this._whl, { passive: true });
    window.addEventListener('touchmove', this._tch, { passive: true });
    window.addEventListener('pointerdown', this._tch);
    window.addEventListener('keydown', this._tch);
    window.addEventListener('resize', this._fit);
    this._size = () => {
      this._zk = '';
      this.zip();
    };
    window.addEventListener('resize', this._size);
    this.fit();
    this.zip();
  }
  componentDidUpdate() {
    if (this._fitted !== this.state.tab) this.fit();
    this.show();
    this.zip();
  }
  // On narrow screens the two rows scroll sideways; this keeps the active button in view.
  show() {
    const key = this.state.tab + '-' + this.state.sub;
    if (this._shown === key) return;
    this._shown = key;
    document.querySelectorAll('#tabbar [aria-selected="true"], #tabbar [aria-current="true"]').forEach((b) => {
      const n = b.parentElement,
        r = b.getBoundingClientRect(),
        q = n.getBoundingClientRect();
      if (n.scrollWidth > n.clientWidth) n.scrollLeft += r.left - q.left - (q.width - r.width) / 2;
    });
  }
  componentWillUnmount() {
    this._gid = -1;
    window.removeEventListener('scroll', this._spy);
    window.removeEventListener('wheel', this._whl);
    window.removeEventListener('touchmove', this._tch);
    window.removeEventListener('pointerdown', this._tch);
    window.removeEventListener('keydown', this._tch);
    window.removeEventListener('resize', this._fit);
    window.removeEventListener('resize', this._size);
    if (this._io) this._io.disconnect();
    cancelAnimationFrame(this._zr);
  }
  ids(t) {
    return (
      { 0: ['d0', 'd1', 'd2', 'd3'], 1: ['f0', 'f1', 'f2', 'f3'], 2: ['m0', 'm1'], 3: ['r0', 'r1', 'r2'], 4: ['i0', 'i1', 'i2', 'i3'] }[
        t
      ] || []
    );
  }
  calm() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  bar() {
    const b = document.getElementById('tabbar');
    return b ? b.offsetHeight : 0;
  }
  // One entry per ZIP code, nearest first: code (blank below five drivers), drivers, distance band, position on the three maps in thousandths of the map width.
  zips() {
    return THESIS.zips;
  }
  // One dot per driver, scattered around the center of the ZIP code. The scatter is the same on every visit.
  zdots(v) {
    this._zd = this._zd || {};
    if (this._zd[v]) return this._zd[v];
    const k = { us: 3, ca: 4, bay: 5 }[v],
      sd = { us: 2.6, ca: 4, bay: 9 }[v],
      o = [];
    let a = 7;
    const rnd = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    this.zips().forEach((z) => {
      for (let i = 0; i < z[1]; i++) {
        const m = sd * Math.sqrt(-2 * Math.log(1 - rnd() * 0.95)),
          w = rnd() * 6.2832;
        if (z[k]) o.push(z[k][0] + m * Math.cos(w), z[k][1] + m * Math.sin(w), z[2]);
      }
    });
    return (this._zd[v] = o);
  }
  // Draws the driver map. Dots add light, so overlapping drivers look brighter.
  zip(play) {
    const c = document.getElementById('zipmap');
    if (!c) {
      this._zc = null;
      return;
    }
    const { zv, zb } = this.state,
      key = zv + zb,
      W = c.clientWidth;
    if (!W) return;
    if (this._zc !== c) {
      this._zc = c;
      this._zk = '';
      if (typeof IntersectionObserver === 'function' && !this._seen) {
        this._io = new IntersectionObserver(
          (e) => {
            if (e[0].isIntersecting && !this._seen) {
              this._seen = true;
              this._io.disconnect();
              this.zip(true);
            }
          },
          { threshold: 0.35 },
        );
        this._io.observe(c);
      }
    }
    if (!play && this._zk === key) return;
    play = !this.calm() && (play || (this._zk && this._zk.slice(0, 2) !== key.slice(0, 2)));
    this._zk = key;
    const q = Math.min(2, window.devicePixelRatio || 1),
      g = c.getContext('2d'),
      P = this.zdots(zv),
      n = P.length / 3,
      near = this.zips().reduce((t, z) => t + (z[2] < 3 ? z[1] : 0), 0);
    const u = 1000 / W,
      R0 = { us: 2.6, ca: 2.4, bay: 2.3 }[zv],
      R = Math.max(R0, 1.15 * u),
      A = { us: 0.62, ca: 0.45, bay: Math.max(0.08, 0.2 * Math.pow(R0 / R, 1.5)) }[zv];
    c.width = Math.round(W * q);
    c.height = Math.round(W * 0.6 * q);
    g.scale(c.width / 1000, c.width / 1000);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(168,112,255,' + (zb < 0 ? A : Math.min(0.75, A * 1.4)) + ')';
    const run = (i, j) => {
      for (; i < j; i++) {
        if (zb >= 0 && P[i * 3 + 2] !== zb) continue;
        g.beginPath();
        g.arc(P[i * 3], P[i * 3 + 1], R, 0, 6.2832);
        g.fill();
      }
    };
    cancelAnimationFrame(this._zr);
    if (!play) {
      run(0, n);
      return;
    }
    let t0 = 0,
      d = 0;
    const step = (t) => {
      t0 = t0 || t;
      const p = Math.min(1, (t - t0) / 2200),
        to = Math.min(
          n,
          Math.round(p < 0.45 ? (p / 0.45) * Math.min(near, n) : Math.min(near, n) + ((p - 0.45) / 0.55) * Math.max(0, n - near)),
        );
      run(d, to);
      d = to;
      if (p < 1) this._zr = requestAnimationFrame(step);
    };
    this._zr = requestAnimationFrame(step);
  }
  // Page position at which the tab bar touches the top of the window. It is the same for every tab.
  top() {
    const a = document.getElementById('tabtop');
    return a ? Math.round(a.getBoundingClientRect().top + window.scrollY) : 0;
  }
  // Keeps every tab tall enough for that position, and lets even a short last section start right below the bar.
  fit() {
    this._fitted = this.state.tab;
    const ids = this.ids(this.state.tab),
      last = document.getElementById(ids[ids.length - 1]),
      now = this.state.pad,
      H = window.innerHeight;
    const end = document.getElementById('conclusion'),
      pmin = Math.max(320, H - this.bar() - 48 - (end ? end.offsetHeight : 0)),
      h = document.documentElement.scrollHeight - now;
    const pad = last ? Math.max(0, Math.ceil(H - this.bar() - 28 - (h - last.getBoundingClientRect().top - window.scrollY))) : 0;
    if (Math.abs(pad - now) > 1 || pmin !== this.state.pmin) this.setState({ pad, pmin });
  }
  // Moves the page to the position that f returns and checks for about a second that it is still there.
  // The browser's own smooth scrolling ends halfway when anything else touches the scroll position.
  glide(f, quick) {
    const id = (this._gid = (this._gid || 0) + 1),
      y0 = window.scrollY,
      t0 = Date.now(),
      w = this._w;
    const T = quick || this.calm() ? 0 : Math.min(600, 260 + Math.abs(f() - y0) / 8);
    this._lock = t0 + T + 1400;
    this._w = w && t0 - w.t < 140 ? { t: w.t, d: w.d, old: true, sum: 0 } : null;
    const step = () => {
      if (id !== this._gid) return;
      const t = Date.now() - t0,
        p = T ? Math.min(1, t / T) : 1,
        y = Math.round(y0 + (f() - y0) * (1 - Math.pow(1 - p, 3)));
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y);
      if (t < T + 1000) requestAnimationFrame(step);
      else this.free();
    };
    step();
  }
  // Ends the check and lets the highlighted sub-tab follow the position again.
  free() {
    if (!this._lock) return;
    this._gid = (this._gid || 0) + 1;
    this._lock = 0;
    this._spy();
  }
  // A new swipe by the reader ends the check. The tail of the swipe before the press and a resting finger do not.
  wheel(e) {
    const d = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1),
      t = Date.now(),
      w = this._w,
      same = w && t - w.t < 140;
    const old = !!(same && w.old && d <= w.d * 1.6 + 12),
      sum = (same && !(w.old && !old) ? w.sum : 0) + d;
    this._w = { t, d, old, sum };
    if (this._lock && !old && sum > 24) this.free();
  }
  // Opens a tab with the bar at the top of the window, whatever the scroll position was.
  open(i) {
    const y = this.top(),
      above = window.scrollY < y - 1;
    if (!above) window.scrollTo(0, y);
    this.setState({ tab: i, sub: 0 });
    this.glide(() => this.top(), !above);
  }
  // Opens a tab at one of its sections, for the links in the conclusion.
  openAt(t, k) {
    this.setState({ tab: t });
    setTimeout(() => this.jump(k), 60);
  }
  // Scrolls so that the element starts just below whatever is fixed at the top.
  go(id, off) {
    if (!document.getElementById(id)) return;
    this.glide(() => {
      const e = document.getElementById(id);
      return e ? e.getBoundingClientRect().top + window.scrollY - off : window.scrollY;
    });
  }
  jump(i) {
    this.setState({ sub: i });
    if (!i) {
      this.glide(() => this.top());
      return;
    }
    this.go(this.ids(this.state.tab)[i], this.bar() + 28);
  }
  renderVals() {
    const s = this.state,
      set = (o) => () => this.setState(o);
    // name, address, latitude, longitude, label side, chargers, type, places per category, nearest place per category (m), pc1, pc2, places, map
    const S = THESIS.sites;
    const at = (lat, lon, clat, clon, z) => {
      const k = (256 * Math.pow(2, z)) / 360;
      return [(960 + (lon - clon) * k - 350) / 15, (523.5 - ((lat - clat) * k) / Math.cos((clat * Math.PI) / 180) - 60) / 9];
    };
    const city = (la, lo) => at(la, lo, 37.43514, -122.14372, 15);
    const z = s.z,
      clamp = (v) => Math.min(0, Math.max(100 - 100 * z, v));
    const tx = clamp(50 - s.cx * z),
      ty = clamp(50 - s.cy * z);
    const put = (p) => ({ x: p[0] * z + tx + '%', y: p[1] * z + ty + '%' });
    const still = s.drag || this.calm();
    const sites = S.map(([n, a, la, lo, side, ch, , , , , , tot], i) => {
      const p = city(la, lo),
        on = s.site === i;
      return {
        n,
        a,
        side,
        ch,
        tot,
        ss: [40160, 34422, 35138, 33776, 26912, 14271, 17159, 25891][i].toLocaleString('en-US'),
        st: [127, 131, 126, 144, 108, 145, 116, 108][i] + ' min',
        ...put(p),
        on,
        zi: on ? 8 : 5,
        bg: on ? '#ffffff' : '#7c4ff0',
        fg: on ? '#5b2fb8' : '#ffffff',
        dot: on ? '#5b2fb8' : '#7c4ff0',
        go: set({ site: i, am: i, z: 3, cx: p[0], cy: p[1] }),
      };
    });
    const zoom = (n) => {
      const q = Math.min(4, Math.max(1, n));
      return { z: q, cx: (50 - tx) / z, cy: (50 - ty) / z };
    };
    const down = (e) => {
      if (z <= 1) return;
      const b = e.currentTarget.parentElement.getBoundingClientRect();
      this._d = { x: e.clientX, y: e.clientY, cx: (50 - tx) / z, cy: (50 - ty) / z, w: b.width, h: b.height };
      this.setState({ drag: true });
    };
    const move = (e) => {
      const d = this._d;
      if (d) this.setState({ cx: d.cx - (((e.clientX - d.x) / d.w) * 100) / z, cy: d.cy - (((e.clientY - d.y) / d.h) * 100) / z });
    };
    const up = () => {
      if (this._d) {
        this._d = null;
        this.setState({ drag: false });
      }
    };
    // OpenStreetMap places: category, meters east and north of 37.4160, -122.1765, name
    const PT = THESIS.places,
      cat = {};
    const mxy = (la, lo) => [(lo + 122.1765) * 111320 * Math.cos((37.435 * Math.PI) / 180), (la - 37.416) * 111320];
    const M = S[s.am],
      [ox, oy] = mxy(M[2], M[3]),
      px = (x) => 50 + (x - ox) / 11.6 + '%',
      py = (y) => 50 - (y - oy) / 11.6 + '%';
    const here = PT.filter((p) => Math.hypot(p[1] - ox, p[2] - oy) <= 500),
      all = s.cat < 0;
    for (let i = 0; i < 9; i++) {
      const on = s.cat === i;
      cat['p' + i] = here
        .filter((p) => p[0] === i)
        .map((p) => ({
          x: px(p[1]),
          y: py(p[2]),
          n: p[3] || 'No name',
          side: p[1] > ox ? 'right: calc(100% + 5px)' : 'left: calc(100% + 5px)',
        }));
      cat['g' + i] = {
        on,
        go: set({ cat: on ? -1 : i }),
        n: M[7][i],
        w: (M[7][i] / 79) * 100 + '%',
        bg: on ? 'rgba(255, 255, 255, .18)' : 'transparent',
        s: all ? 'clamp(9px, 1.15vw, 15px)' : on ? 'clamp(16px, 2vw, 27px)' : 'clamp(5px, .6vw, 7px)',
        o: all || on ? 1 : 0.45,
        io: on ? 1 : 0,
        z: on ? 5 : 1,
      };
    }
    cat.gA = { on: all, go: set({ cat: -1 }), bg: all ? 'rgba(255, 255, 255, .18)' : 'transparent' };
    const two = (v) => (v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(2);
    const site = {
      n: M[0],
      a: M[1] + ', ' + { D: 'downtown', N: 'neighborhood', P: 'public facility' }[M[6]],
      ch: M[5],
      tot: M[11],
      img: M[12],
      pc1: two(M[9]),
      pc2: two(M[10]),
    };
    const chip = (i) => ({
      n: S[i][0],
      on: s.am === i,
      go: set({ am: i }),
      bg: s.am === i ? '#4a2596' : '#ffffff',
      fg: s.am === i ? '#ffffff' : '#4a2596',
    });
    const near = S.map((q, i) => [q, i])
      .filter(([q, i]) => {
        const [x, y] = mxy(q[2], q[3]);
        return i !== s.am && Math.abs(x - ox) < 520 && Math.abs(y - oy) < 550;
      })
      .map(([q, i]) => {
        const [x, y] = mxy(q[2], q[3]);
        return { n: q[0], x: px(x), y: py(y), go: set({ am: i }) };
      });
    const CN = ['Cafe', 'Dining', 'Shopping', 'Convenience', 'Accommodation', 'Business_Work', 'Residential', 'Culture_Park', 'School'],
      f = CN[s.fc],
      n0 = M[7][s.fc];
    const fcat = [
      'Cafe',
      'Dining',
      'Shopping',
      'Convenience',
      'Accommodation',
      'Business and work',
      'Residential',
      'Culture and park',
      'School',
    ].map((n, i) => ({
      n,
      on: s.fc === i,
      go: set({ fc: i }),
      bd: s.fc === i ? '#4a2596' : '#cfc3e6',
      bg: s.fc === i ? '#4a2596' : '#ffffff',
      fg: s.fc === i ? '#ffffff' : '#3a1b7d',
    }));
    const REP = THESIS.ratings[s.am].map((q) => q[s.fc].toLocaleString('en-US', { minimumFractionDigits: 1 }));
    const fm = [
      ['_cnt', 'Number of places within 500 m, n', 'Raw count', '' + n0],
      ['_density', 'ln(1 + n)', 'Density. Each additional place matters less as the count grows', Math.log(1 + n0).toFixed(2)],
      ['_rel', 'Mean of r, where r = rating \u00d7 ln(1 + number of reviews)', 'Mean reputation', REP[0]],
      ['_rel_max', 'Largest r in the category', 'Reputation of the best-known place', REP[1]],
      ['_rel_sum', 'Sum of r over the category', 'Pulling power of the commercial area', REP[2]],
      ['_near', 'Distance to the nearest place in meters, 500 if none', 'Accessibility', M[8][s.fc] + ' m'],
      ['_share', 'Category count \u00f7 all places', 'Composition, regardless of size', ((n0 / M[11]) * 100).toFixed(1) + '%'],
      ['_has', '1 if at least one place exists', 'Presence', n0 ? '1' : '0'],
    ].map(([c, q, m, v]) => ({ c: f + c, f: q, m, v }));
    const AX = THESIS.axes;
    // Two ends of each axis: thesis Table 16, with means of the lowest and highest tenth of the drivers. Histograms leave out bars with fewer than five drivers.
    const IC = THESIS.axisIcons,
      EN = THESIS.axisEnds,
      HI = THESIS.axisDrivers;
    const axes = AX.map(([t, v], i) => ({
      n: 'U' + i,
      k: EN[i][0],
      v: v.toFixed(2) + '%',
      w: (v / 19.74) * 100 + '%',
      on: s.ax === i ? 'true' : 'false',
      go: set({ ax: i }),
    }));
    const en = EN[s.ax],
      hi = HI[s.ax],
      side = (k, w) => ({ i: IC[en[k][0]], t: en[k][1], s: w + ' U' + s.ax, a: en[3][k], b: en[4][k] });
    const US = THESIS.axisShare; // share of the summed mean |SHAP| of the 16 axes
    const ax = {
      n: 'U' + s.ax,
      k: en[0],
      r: AX[s.ax][1].toFixed(2) + '% of the variance, ' + US[s.ax].toFixed(1) + '% of the effect of the 16 axes on the ranking',
      lo: side(1, 'Low'),
      hi: side(2, 'High'),
      m1: en[3][0],
      m2: en[4][0],
      prev: set({ ax: (s.ax + 15) % 16 }),
      next: set({ ax: (s.ax + 1) % 16 }),
      pa: hi[1] + '%',
      pd: hi[2] + '%',
      h: hi[0].map((h, i) => ({
        h: h + '%',
        c: ((i + 1) / 32) * 100 <= hi[3] + 1.6 || (i / 32) * 100 >= hi[4] - 1.6 ? '#4a2596' : '#c6b0ee',
      })),
      l: AX[s.ax][2].map(([c, v]) => ({
        c,
        v: (v > 0 ? '+' : '\u2212') + Math.abs(v).toFixed(2),
        x: (v > 0 ? 50 : 50 + (v / 0.8) * 50) + '%',
        w: (Math.abs(v) / 0.8) * 50 + '%',
        k: v > 0 ? '#5b2fb8' : '#a787e2',
      })),
    };
    Object.assign(cat, {
      site,
      near,
      mD: [0, 1, 2, 3].map(chip),
      mN: [4, 5].map(chip),
      mP: [6, 7].map(chip),
      fcat,
      fm,
      axes,
      ax,
      toF1: () => this.jump(1),
      toF2: () => this.jump(2),
      toF3: () => this.jump(3),
      zoomed: z >= 1.8 ? 1 : 0,
      detail: (this._detail = this._detail || z >= 1.8),
    });
    const pill = (on) => ({ on, bg: on ? '#4a2596' : '#ffffff', fg: on ? '#ffffff' : '#4a2596' });
    const G = ['#e3d9f6', '#cdbdf0', '#a787e2', '#6f45c9', '#2b1560'];
    const openTab = (i) => () => this.open(i),
      TN = ['Data', 'Features', 'Models', 'Ranking', 'Interpretation'];
    const nx =
      s.tab < 4
        ? { l: 'Next: ' + TN[s.tab + 1], go: openTab(s.tab + 1) }
        : {
            l: 'Go to the conclusion',
            go: () => {
              this.setState({ sub: -1 });
              this.go('conclusion', this.bar());
            },
          };
    const names =
      {
        0: ['Overview', 'Amenity map', 'Driver origins', 'Time split'],
        1: ['Overview', 'Time and distance', 'Nearby amenities', 'User context'],
        2: ['Model lineup', 'Training and evaluation'],
        3: ['RQ1 Amenities or charger', 'RQ2 Interaction', 'RQ3 Across models'],
        4: ['RQ4 Whom and where', 'Driver cases', 'Feature contribution', 'User and site'],
      }[s.tab] || [];
    const subs = names.map((t, i) => ({
      t,
      on: s.sub === i,
      go: () => this.jump(i),
      bd: s.sub === i ? '#4a2596' : 'transparent',
      fg: s.sub === i ? '#3a1b7d' : '#5c5270',
    }));
    const tabs = ['Data', 'Features', 'Models', 'Ranking', 'Interpretation'].map((t, i) => ({
      t,
      i: i + 1,
      on: s.tab === i,
      go: openTab(i),
      c: s.tab === i ? '#4a2596' : G[i],
      f: i > 2 || s.tab === i ? '#ffffff' : '#2b1560',
      bg: s.tab === i ? '#efe9fa' : '#ffffff',
      bd: s.tab === i ? '#4a2596' : '#e2dbef',
    }));
    const w = (v) => (Math.abs(v) / 0.0603) * 100;
    const divs = [
      ['Nearby amenities', 0.0177, '#5b2fb8'],
      ['Charger identifier', 0.0055, '#aaa1ba'],
      ['Charging power', -0.0024, '#aaa1ba'],
      ['Identifier and power', -0.0426, '#aaa1ba'],
    ].map(([t, v, c]) => ({
      t,
      c,
      v: (v > 0 ? '+' : '\u2212') + Math.abs(v).toFixed(4),
      w: w(v) + '%',
      l: (v > 0 ? 70.6 : 70.6 - w(v)) + '%',
    }));
    // Thesis Tables 23 and 24: Recall@1, Recall@5, Recall@10, MRR, ROC-AUC for Phases 1 to 3, then the standard deviation of five runs.
    const PM = THESIS.models,
      PX = THESIS.metrics;
    // The five metrics share one axis, so a position means the same value whichever metric is selected.
    const phase = (() => {
      const p0 = 0,
        p1 = 0.8,
        [, prnd, pmd] = PX[s.pm],
        q = s.pm,
        at = (v) => ((v - p0) / (p1 - p0)) * 100,
        pc = (v) => v.toFixed(2) + '%';
      const pmet = PX.map(([n], i) => ({
        n,
        on: s.pm === i ? 'true' : 'false',
        go: set({ pm: i }),
        bd: s.pm === i ? '#4a2596' : '#cfc3e6',
        bg: s.pm === i ? '#4a2596' : '#ffffff',
        fg: s.pm === i ? '#ffffff' : '#3a1b7d',
      }));
      const ptk = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((v) => ({ x: pc(at(v)), t: v ? v.toFixed(1) : '0' })),
        pz = { x: pc(at(prnd)), t: prnd.toFixed(4) };
      const pmod = PM.map(([n, ...f], i) => {
        const v = [0, 1, 2].map((k) => (f[k] && f[k][q] != null ? f[k][q] : null)),
          has = v.filter((x) => x !== null),
          lo = has.length ? Math.min(...has) : p0,
          hi = has.length ? Math.max(...has) : p0,
          sd = f[3] ? f[3][q] : 0,
          base = i === 6;
        const o = {
          n,
          bt: i === 0 || i === 3 || i === 6 ? '2px solid #cfc3e6' : '1px solid #f0ebf8',
          l: pc(at(lo)),
          w: pc(at(hi) - at(lo)),
          sl: pc(at((v[2] || p0) - sd)),
          sw: pc(((sd * 2) / (p1 - p0)) * 100),
          so: sd ? 1 : 0,
          vc: base ? '#5c5270' : '#4a2596',
        };
        [0, 1, 2].forEach((k) => {
          o['x' + (k + 1)] = pc(at(v[k] === null ? lo : v[k]));
          o['o' + (k + 1)] = v[k] === null ? 0 : 1;
          o['v' + (k + 1)] = v[k] === null ? '\u2013' : v[k].toFixed(4);
          o['c' + (k + 1)] = base ? '#8d82a3' : ['#cdbdf0', '#9163dd', '#4a2596'][k];
          o['b' + (k + 1)] = '#ffffff';
          o['s' + (k + 1)] = v[k] !== null && v.some((w, j) => j > k && w !== null && Math.abs(w - v[k]) < 0.0065) ? '27px' : '17px';
        });
        return o;
      });
      return { pmet, pmd, ptk, pz, pmod };
    })();
    // SHAP of U0 and U3 by site type, from web_shap.json of notebook 15_shap_figures. For each type: dots, line, height of the label.
    const sv = THESIS.userSite,
      SL = sv.l;
    const sx = {
      d0: SL[0][0],
      d1: SL[1][0],
      d2: SL[2][0],
      l0: SL[0][1],
      l1: SL[1][1],
      l2: SL[2][1],
      y0: SL[0][2] + '%',
      y1: SL[1][2] + '%',
      y2: SL[2][2] + '%',
      a: sv.a + '%',
      d: sv.d + '%',
      lo: 'Parks and schools',
      hi: 'Cafés and dining',
      alt: 'From parks and schools to cafés and dining, public facility sites fall from about plus 1 to minus 1.4 and downtown sites rise from minus 0.6 to plus 0.9.',
      p: 'Driver A charged near parks and schools, so public facility sites go up. For drivers who charged near cafés and restaurants, the same sites go down and downtown sites go up. This agrees with RQ2, where amenities add more once the user is known.',
    };
    const shap = [
      ['User embedding', 49.2, '#2b1560'],
      ['Static amenities', 28.9, '#6f45c9'],
      ['Opening hours', 17.4, '#a787e2'],
      ['Distance', 2.8, '#aaa1ba'],
      ['Time and space', 1.8, '#aaa1ba'],
    ].map(([t, v, c]) => ({ t, c, v: v + '%', w: v + '%' }));
    // Driver cases, thesis Tables 41 to 45 and Figures 15 and 17. Sites by position in S; counts add up to five.
    const D = THESIS.cases[s.dr];
    const PC = ['#ff8f5a', '#cdbdf0', '#9163dd', '#4a2596'],
      pos = (i) => {
        const p = city(S[i][2], S[i][3]);
        return { x: p[0] + '%', y: p[1] + '%' };
      },
      st = s.ds,
      hit = (k) => D.m[k].some(([i]) => i === D.ans),
      mark = (k) => (hit(k) ? 'M5 12.5 10 17.5 19 7' : 'M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5'),
      nUsed = D.u.length + (D.u.length > 1 ? ' sites' : ' site');
    const act = st ? D.m[st - 1] : D.u,
      big = new Set(act.map((q) => q[0]).concat([D.ans])),
      list = (q, e) => q.map(([i, v]) => S[i][0] + ' ' + v + e).join(', ');
    const cases = {
      goA: set({ dr: 'A', ds: 0 }),
      goD: set({ dr: 'D', ds: 0 }),
      onA: s.dr === 'A' ? 'true' : 'false',
      onD: s.dr === 'D' ? 'true' : 'false',
      dPt: [
        ['A', 26.5, 91.4],
        ['D', 80.1, 36.7],
      ].map(([k, x, y]) => ({
        t: 'Driver ' + k,
        o: k === 'A' ? 'translate(27px, -50%)' : 'translate(-50%, 21px)',
        x: x + '%',
        y: y + '%',
        q: s.dr === k ? 4 : 2,
        d: s.dr === k ? '44px' : '36px',
        c: s.dr === k ? '#4a2596' : '#9b7fd6',
        lb: s.dr === k ? '#4a2596' : '#ffffff',
        lf: s.dr === k ? '#ffffff' : '#3a1b7d',
      })),
      gt: {
        v: nUsed,
        k: D.n + ' test sessions',
        go: set({ ds: 0 }),
        on: st === 0 ? 'true' : 'false',
        bg: st ? '#ffffff' : '#fff1e9',
        bd: st ? '#ffc7a8' : '#e0692f',
      },
      dS: D.r.map((v, k) => ({
        t: 'Phase ' + (k + 1),
        u: ['Time and distance', '+ Nearby amenities', '+ User context'][k],
        v: v.toFixed(3),
        w: v * 100 + '%',
        c: PC[k + 1],
        f: k ? '#ffffff' : '#2b1560',
        h: hit(k) ? 'Found' : 'Missed',
        i: mark(k),
        on: st === k + 1 ? 'true' : 'false',
        go: set({ ds: k + 1 }),
        bd: st === k + 1 ? '#4a2596' : '#e2dbef',
        bg: st === k + 1 ? '#efe8fb' : '#ffffff',
      })),
      dN: S.map((q, i) => ({
        n: q[0],
        ...pos(i),
        tp: !i && big.has(i) ? '-47px' : '-13px',
        s:
          !i && big.has(i)
            ? 'right: -12px'
            : (i === 1 || i === 3 || i === 5 || i === 6 ? 'left: ' : 'right: ') +
              (i === D.ans ? 33 : act.some((q) => q[0] === i && (st || q[1] > 9)) ? 24 : 13) +
              'px',
        o: big.has(i) ? 1 : 0.62,
      })),
      dA: true,
      dAx: pos(D.ans).x,
      dAy: pos(D.ans).y,
      dM: act.map(([i, v]) => ({
        ...pos(i),
        n: st ? v : v < 10 ? '' : v + '%',
        c: PC[st],
        f: st > 1 ? '#ffffff' : '#221a33',
        z: st ? 'clamp(13px, 1.5vw, 18px)' : '13px',
        d: st ? 'clamp(22px, 3.1vw, 36px)' : v < 10 ? 'clamp(10px, 1.3vw, 15px)' : v < 50 ? '34px' : '40px',
      })),
      dK: {
        l: st ? 'Phase ' + st + ', this session' : 'Ground truth',
        t: st ? (hit(st - 1) ? 'Found' : 'Missed') : S[D.ans][0],
        c: st ? (hit(st - 1) ? '#4a2596' : '#5c5270') : '#a83a0a',
        b: PC[st],
        f: st > 1 ? '#ffffff' : '#2b1560',
        i: st ? mark(st - 1) : 'M6 21.5V3.5M6 4.500H18.500L15.500 8.800 18.500 13H6',
        sl: st ? 'Top five, chargers per site' : 'Share of test sessions',
        s: list(act.slice(0, 3), st ? '' : '%'),
        p: D.p[st],
      },
    };
    const mp = 'left .6s, top .6s, width .6s',
      num = (v) => v.toLocaleString('en-US');
    const VW = THESIS.driverMaps,
      ZC = THESIS.driverMapCities,
      ZR = THESIS.driverMapRings,
      ZP = THESIS.driverMapChargers;
    const xy = (x, y) => ({ x: x / 10 + '%', y: y / 6 + '%' }),
      tip = s.zt >= 0 ? this.zips()[s.zt] : null,
      tp = tip && tip[VW[s.zv][2]];
    const zip = {
      zv: Object.keys(VW).map((k) => ({ n: VW[k][0], go: set({ zv: k, zt: -1 }), ...pill(s.zv === k) })),
      zimg: VW[s.zv][1],
      zalt:
        'Map of ' +
        { us: 'the United States', ca: 'California', bay: 'the San Francisco Bay Area' }[s.zv] +
        ' with distance rings around the chargers',
      zcity: ZC[s.zv].map(([n, x, y, side]) => ({
        n,
        ...xy(x, y),
        t: side ? 'translate(calc(-100% - 16px), -50%)' : 'translate(-50%, -190%)',
      })),
      zring: ZR[s.zv].map(([n, x, y]) => ({ n: num(n) + ' km', ...xy(x, y) })),
      zpx: ZP[s.zv][0] / 10 + '%',
      zpy: ZP[s.zv][1] / 6 + '%',
      ztip: !!tp,
      zt: tp ? { ...xy(...tp), d: num(tip[1]) + ' drivers', z: tip[0] } : {},
      zmove: (e) => {
        if (e.pointerType === 'touch' && e.type !== 'click') return;
        const b = e.currentTarget.getBoundingClientRect(),
          x = ((e.clientX - b.left) / b.width) * 1000,
          y = ((e.clientY - b.top) / b.width) * 1000,
          k = VW[s.zv][2];
        let f = -1,
          m = 14;
        this.zips().forEach((z, i) => {
          if (!z[0] || !z[k]) return;
          const h = Math.hypot(z[k][0] - x, z[k][1] - y);
          if (h < m) {
            m = h;
            f = i;
          }
        });
        if (f !== this.state.zt) this.setState({ zt: f });
      },
      zout2: () => {
        if (this.state.zt >= 0) this.setState({ zt: -1 });
      },
      zband: [
        ['All distances', 19846, 874],
        ['Within 10 km', 5555, 20],
        ['10 to 25 km', 6897, 56],
        ['25 to 50 km', 5506, 140],
        ['50 to 100 km', 1040, 105],
        ['100 to 500 km', 340, 165],
        ['Over 500 km', 508, 388],
      ].map(([n, d, z], i) => ({
        n,
        p: i ? ((d / 19846) * 100).toFixed(1) + '%' : '100%',
        d: num(d) + ' drivers',
        z: z + ' ZIP codes',
        on: s.zb === i - 1,
        go: set({ zb: i - 1 }),
        bd: s.zb === i - 1 ? '#4a2596' : '#e2dbef',
        bg: s.zb === i - 1 ? '#efe8fb' : '#ffffff',
      })),
    };
    const out = {
      note: s.note,
      toggleNote: set({ note: !s.note }),
      sites,
      cur: sites[s.site] || sites[0],
      hasSite: s.site >= 0,
      noSite: s.site < 0,
      cardc: s.site < 0 ? 'card hint' : 'card',
      ringW: 17.57 * z + '%',
      tf: 'translate(' + tx + '%,' + ty + '%) scale(' + z + ')',
      tr: still ? 'none' : 'transform .6s',
      trPin: still ? 'none' : mp,
      cursor: z > 1 ? (s.drag ? 'grabbing' : 'grab') : 'default',
      touch: z > 1 ? 'none' : 'pan-y',
      down,
      move,
      up,
      zin: () => this.setState(zoom(z * 1.5)),
      zout: () => this.setState(zoom(z / 1.5)),
      all: set({ site: -1, z: 1, cx: 50, cy: 50 }),
      pick: (e) => {
        const i = +e.target.value;
        if (i >= 0) sites[i].go();
      },
      toAmen: () => {
        this.setState({ tab: 0 });
        setTimeout(() => this.jump(1), 30);
      },
      padH: s.pad + 'px',
      pmin: s.pmin + 'px',
      nx,
      toR1: () => this.openAt(3, 0),
      toR2: () => this.openAt(3, 1),
      toR3: () => this.openAt(3, 2),
      toP: () => this.openAt(1, 0),
      tabs,
      subs,
      hasSubs: subs.length > 0,
      ...cat,
      ...zip,
      divs,
      ...phase,
      shap,
      sx,
      topFeatures: THESIS.topFeatures.map((f) => ({ ...f, kind: f.depends ? 'dr dp' : 'dr' })),
      driverDots: THESIS.driverDots.map(([x, y, r]) => ({ x, y, r })),
      ...cases,
    };
    for (let i = 0; i < 5; i++) out['is' + i] = s.tab === i;
    return out;
  }
}

new ThesisPage().mount(document.getElementById('page'), document.getElementById('app'));
