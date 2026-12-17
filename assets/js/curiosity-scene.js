(() => {
  const canvas = document.querySelector('#curiosityScene canvas');
  const host = document.getElementById('curiosityScene');
  if (!canvas || !host) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = matchMedia('(max-width: 720px)').matches || navigator.connection?.saveData;
  if (reduced || lowPower || !('WebGLRenderingContext' in window)) return;

  let renderer, frame = 0, observer, pointerX = 0, pointerY = 0;
  const loadThree = () => import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js');
  const idleLoad = window.requestIdleCallback ? new Promise(resolve => requestIdleCallback(resolve, { timeout: 1800 })) : new Promise(resolve => setTimeout(resolve, 250));
  idleLoad.then(loadThree).then(THREE => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 30);
    camera.position.set(0, 0, 7.8);
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' }); }
    catch (_) { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
    renderer.setClearColor(0x000000, 0);
    const group = new THREE.Group();
    scene.add(group);
    const brass = new THREE.MeshStandardMaterial({ color: 0xa5784e, metalness: .62, roughness: .34 });
    const jade = new THREE.MeshStandardMaterial({ color: 0x557a61, metalness: .28, roughness: .42 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xd1c7a9, metalness: .16, roughness: .48 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 1), new THREE.MeshStandardMaterial({ color: 0x78977b, metalness: .28, roughness: .32, flatShading: true }));
    group.add(core);
    const ringData = [[1.48, .25, brass], [1.94, -.48, jade], [2.34, .68, cream]];
    ringData.forEach(([radius, tilt, material], index) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .012, 5, 84), material);
      ring.rotation.x = Math.PI / 2 + tilt;
      ring.rotation.y = index * .72;
      group.add(ring);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(index === 0 ? .105 : .08, 10, 8), material);
      bead.position.set(radius, 0, 0);
      const orbit = new THREE.Group(); orbit.rotation.copy(ring.rotation); orbit.add(bead); group.add(orbit);
      orbit.userData.speed = (index % 2 ? -1 : 1) * (.12 + index * .025);
    });
    scene.add(new THREE.HemisphereLight(0xf5edd9, 0x435b49, 2.05));
    const key = new THREE.DirectionalLight(0xffddb0, 2.2); key.position.set(-3, 4, 5); scene.add(key);
    const resize = () => {
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height; camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const render = time => {
      frame = requestAnimationFrame(render);
      group.rotation.y += .0015;
      group.rotation.x += (pointerY * .08 - group.rotation.x) * .02;
      group.rotation.z += (pointerX * .08 - group.rotation.z) * .02;
      group.children.forEach(child => { if (child.userData.speed) child.rotation.z += child.userData.speed * .008; });
      core.rotation.y = time * .00012;
      renderer.render(scene, camera);
    };
    observer = new ResizeObserver(resize); observer.observe(host); resize();
    const visible = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !reduced && !frame) frame = requestAnimationFrame(render);
      else if (!entries[0].isIntersecting && frame) { cancelAnimationFrame(frame); frame = 0; }
    });
    visible.observe(host);
    const move = event => { const rect = host.getBoundingClientRect(); pointerX = ((event.clientX - rect.left) / rect.width - .5) * 2; pointerY = ((event.clientY - rect.top) / rect.height - .5) * 2; };
    host.addEventListener('pointermove', move, { passive: true });
    addEventListener('pagehide', () => { cancelAnimationFrame(frame); observer?.disconnect(); visible.disconnect(); renderer.dispose(); host.removeEventListener('pointermove', move); }, { once: true });
  }).catch(() => { /* CSS portrait/gradient is the no-network fallback. */ });
})();
