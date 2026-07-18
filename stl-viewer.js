/* <stl-viewer> — interactive CAD viewer for airable engineering section */
(function () {
  const THREE_URL = "https://unpkg.com/three@0.160.0/build/three.min.js";
  let threeReady = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (!threeReady) threeReady = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = THREE_URL; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    return threeReady;
  }
  function parseBinarySTL(buf) {
    const dv = new DataView(buf);
    const n = dv.getUint32(80, true);
    const pos = new Float32Array(n * 9), norm = new Float32Array(n * 9);
    let o = 84;
    for (let i = 0; i < n; i++) {
      const nx = dv.getFloat32(o, true), ny = dv.getFloat32(o + 4, true), nz = dv.getFloat32(o + 8, true);
      o += 12;
      for (let v = 0; v < 3; v++) {
        const k = i * 9 + v * 3;
        pos[k] = dv.getFloat32(o, true); pos[k + 1] = dv.getFloat32(o + 4, true); pos[k + 2] = dv.getFloat32(o + 8, true);
        norm[k] = nx; norm[k + 1] = ny; norm[k + 2] = nz;
        o += 12;
      }
      o += 2;
    }
    return { pos, norm };
  }
  class STLViewer extends HTMLElement {
    connectedCallback() {
      if (this._init) return; this._init = true;
      this.style.display = "block";
      this.style.width = "100%";
      this.style.height = this.getAttribute("height") || "560px";
      this.style.position = "relative";
      this.style.touchAction = "none";
      this._explode = 0; this._auto = true;
      this._setup();
    }
    async _setup() {
      await loadThree();
      const T = window.THREE;
      const w = this.clientWidth || 800, h = this.clientHeight || 560;
      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(w, h);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;cursor:grab";
      this.appendChild(renderer.domElement);
      const scene = new T.Scene();
      const cam = new T.PerspectiveCamera(32, w / h, 1, 5000);
      scene.add(new T.AmbientLight(0xffffff, 0.55));
      const key = new T.DirectionalLight(0xffffff, 1.15); key.position.set(1, 2, 1.5); scene.add(key);
      const fill = new T.DirectionalLight(0xdde4ee, 0.5); fill.position.set(-2, -1, -1); scene.add(fill);
      const group = new T.Group(); scene.add(group);
      const mat = (c) => new T.MeshStandardMaterial({ color: c, metalness: 0.55, roughness: 0.38 });
      const attr = (n) => this.getAttribute(n) || this.getAttribute(n.replace("-", ""));
      const parts = [
        { url: attr("face-src"), color: 0xe8e8ec, dir: 1 },
        { url: attr("back-src"), color: 0x9aa0ab, dir: -1 }
      ];
      const meshes = [];
      for (const p of parts) {
        if (!p.url) continue;
        const buf = await (await fetch(p.url)).arrayBuffer();
        const { pos, norm } = parseBinarySTL(buf);
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.BufferAttribute(pos, 3));
        g.setAttribute("normal", new T.BufferAttribute(norm, 3));
        g.computeBoundingBox();
        const c = new T.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z);
        const m = new T.Mesh(g, mat(p.color));
        m.userData.dir = p.dir;
        group.add(m); meshes.push(m);
      }
      // frame the assembly
      const box = new T.Box3().setFromObject(group);
      const size = new T.Vector3(); box.getSize(size);
      const R = Math.max(size.x, size.y, size.z);
      group.rotation.x = -Math.PI / 3.2;
      cam.position.set(0, R * 0.5, R * 2.1);
      cam.lookAt(0, 0, 0);
      this._span = size.z || R * 0.2;
      // interaction
      let dragging = false, px = 0, py = 0, vx = 0, vy = 0;
      const el = renderer.domElement;
      el.addEventListener("pointerdown", (e) => { dragging = true; this._auto = false; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; });
      el.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        vx = (e.clientX - px) * 0.008; vy = (e.clientY - py) * 0.008;
        group.rotation.y += vx; group.rotation.x += vy;
        px = e.clientX; py = e.clientY;
      });
      const up = () => { dragging = false; el.style.cursor = "grab"; };
      el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      this._setExplode = (t) => {
        this._explode = t;
        for (const m of meshes) m.position.y = m.userData.dir * t * this._span * 2.2;
      };
      this._setAuto = (v) => { this._auto = v; };
      const tick = () => {
        if (!this.isConnected) return;
        if (this._auto && !dragging) group.rotation.y += 0.004;
        vx *= 0.9; vy *= 0.9;
        renderer.render(scene, cam);
        requestAnimationFrame(tick);
      };
      tick();
      new ResizeObserver(() => {
        const w2 = this.clientWidth, h2 = this.clientHeight;
        if (!w2 || !h2) return;
        cam.aspect = w2 / h2; cam.updateProjectionMatrix(); renderer.setSize(w2, h2);
      }).observe(this);
      this.dispatchEvent(new CustomEvent("stl-ready"));
    }
    set explode(t) { if (this._setExplode) this._setExplode(t); }
    set autorotate(v) { if (this._setAuto) this._setAuto(v); }
  }
  if (!customElements.get("stl-viewer")) customElements.define("stl-viewer", STLViewer);
})();
