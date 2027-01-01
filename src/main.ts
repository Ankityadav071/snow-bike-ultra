import './ui/style.css';
import * as THREE from 'three';
import { createRenderPipeline } from './engine/Renderer';
import { createPhysicalSky } from './engine/SkyShader';
import { loadAllTextures } from './engine/Textures';
import { ParticleSystem } from './engine/ParticleSystem';
import { AudioEngine } from './engine/AudioEngine';
import { loadEmpireTextures } from './empire/EmpireWorld';
import { EmpireGame } from './empire/EmpireGame';
import { EmpireUI } from './empire/EmpireUI';

async function bootstrap(): Promise<void> {
  const shell = document.getElementById('app')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const hudRoot = document.getElementById('hud-root')!;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#c6b49d', 0.0085);

  const camera = new THREE.PerspectiveCamera(64, 9 / 16, 0.15, 720);
  const pipeline = createRenderPipeline(canvas, scene, camera, 'ultra');
  const sky = createPhysicalSky('indian-subway');
  scene.add(sky.mesh);
  scene.environment = sky.setTheme('indian-subway', pipeline.renderer);
  pipeline.bloomPass.strength = 0.24;

  const audio = new AudioEngine();
  const baseTex = await loadAllTextures(pipeline.renderer);
  const empTex = await loadEmpireTextures(pipeline.renderer, baseTex.neemFoliage);
  const particles = new ParticleSystem(baseTex.particlePuff, 240, 420);
  scene.add(particles.points);
  scene.add(particles.snowfall);

  let ui: EmpireUI | null = null;
  const game = new EmpireGame(scene, pipeline.renderer, empTex, sky, particles, audio, {
    onHUD: (st) => ui?.updateHUD(st),
    onToast: (msg, kind, dur) => ui?.showToast(msg, kind, dur),
    onCaption: (txt) => ui?.showBanter(txt),
    onOpenPanel: (p) => ui?.openPanel(p),
    onOrdersChanged: (orders) => ui?.onOrdersChanged(orders)
  });

  scene.add(game.world.group);
  scene.add(game.avatar);

  ui = new EmpireUI(hudRoot, game, () => {
    audio.unlock();
    audio.setMuted(!audio.muted);
    return audio.muted;
  });

  // Desktop WASD + Keyboard controls (smooth alongside mobile joystick & swipe!)
  const keys = new Set<string>();
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code === 'KeyE') game.triggerInteract();
    else if (e.code === 'KeyP' || e.code === 'Tab') { e.preventDefault(); ui?.openPanel('msgs'); }
    else if (e.code === 'KeyM') ui?.openPanel('map');
    else if (e.code === 'KeyR') game.toggleWeather();
    else if (e.code === 'KeyC') game.toggleCamera();
    else if (e.code === 'KeyB') game.toggleBoard();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  const handleResize = (): void => {
    const rect = shell.getBoundingClientRect();
    pipeline.resize(rect.width, rect.height);
  };
  handleResize();
  new ResizeObserver(handleResize).observe(shell);
  window.addEventListener('resize', handleResize);

  // Start scene directly inside warm lantern-lit Old Delhi Chai Lab looking toward the entrance & street!
  game.activate();

  let lastTime = performance.now();
  let elapsed = 0;

  function loop(now: number): void {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    const joy = ui!.getMove();
    let moveX = joy.x;
    let moveY = joy.y;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveY += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveY -= 1;
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) { moveX /= mag; moveY /= mag; }

    game.step(dt, elapsed, moveX, moveY, camera, pipeline.sunLight);
    ui!.tick(dt);
    pipeline.render(0, 0, 0);
  }

  // Expose debug helper for automated testing
  (window as unknown as { __EMPIRE__: unknown }).__EMPIRE__ = {
    openPanel: (p: 'mix' | 'mandi' | 'phone') => ui?.openPanel(p),
    closePanel: () => ui?.closePanel(),
    toggleWeather: () => game.toggleWeather(),
    toggleCamera: () => game.toggleCamera(),
    stepOutside: () => {
      game.addLookDelta(360, 0);
    },
    getCash: () => game.save.cash,
    getOrders: () => game.orders
  };

  requestAnimationFrame(loop);
}

bootstrap().catch((err) => { console.error('Failed to launch Dilli Chai Lab:', err); });
