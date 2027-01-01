import * as THREE from 'three';

export interface PBRTextureSet {
  snowAlbedo: THREE.Texture;
  snowNormal: THREE.Texture;
  snowRough: THREE.Texture;
  barnAlbedo: THREE.Texture;
  barnNormal: THREE.Texture;
  timberAlbedo: THREE.Texture;
  timberNormal: THREE.Texture;
  hayAlbedo: THREE.Texture;
  hayNormal: THREE.Texture;
  hayEndAlbedo: THREE.Texture;
  hayEndNormal: THREE.Texture;
  rockAlbedo: THREE.Texture;
  rockNormal: THREE.Texture;
  pumpkinAlbedo: THREE.Texture;
  pumpkinNormal: THREE.Texture;
  roofSlateAlbedo: THREE.Texture;
  roofSlateNormal: THREE.Texture;
  rampAlbedo: THREE.Texture;
  rampNormal: THREE.Texture;
  siloAlbedo: THREE.Texture;
  siloNormal: THREE.Texture;
  finishCheck: THREE.Texture;
  spruceBranch: THREE.Texture;
  particlePuff: THREE.Texture;
  asphaltAlbedo: THREE.Texture;
  asphaltNormal: THREE.Texture;
  ballastAlbedo: THREE.Texture;
  ballastNormal: THREE.Texture;
  concreteAlbedo: THREE.Texture;
  concreteNormal: THREE.Texture;
  indianCoachBlue: THREE.Texture;
  vandeBharatSide: THREE.Texture;
  // v2 rich Indian street & railway textures
  facadeOchre: THREE.Texture;
  facadeTerracotta: THREE.Texture;
  facadeTeal: THREE.Texture;
  neemFoliage: THREE.Texture;
  stationDadar: THREE.Texture;
  stationRajiv: THREE.Texture;
  steelTruss: THREE.Texture;
  // v3 photorealistic railway upgrades
  rajdhaniSide: THREE.Texture;
  warningChevron: THREE.Texture;
  billboardMetro: THREE.Texture;
  billboardChai: THREE.Texture;
  // v4 premium multi-level textures
  facadeNormal: THREE.Texture;
  canyonIceAlbedo: THREE.Texture;
  canyonIceNormal: THREE.Texture;
  canyonCliffAlbedo: THREE.Texture;
  canyonCliffNormal: THREE.Texture;
  jungleFrond: THREE.Texture;
  neonMumbai: THREE.Texture;
  neonExpress: THREE.Texture;
}

function loadTex(
  loader: THREE.TextureLoader,
  file: string,
  srgb: boolean,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
  clampX = false,
  clampY = false
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      `./textures/${file}`,
      (tex) => {
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = clampX ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        tex.wrapT = clampY ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = aniso;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(new Error(`Failed to load texture ${file}: ${String(err)}`))
    );
  });
}

export async function loadAllTextures(renderer: THREE.WebGLRenderer): Promise<PBRTextureSet> {
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const [
    snowAlbedo, snowNormal, snowRough,
    barnAlbedo, barnNormal,
    timberAlbedo, timberNormal,
    hayAlbedo, hayNormal, hayEndAlbedo, hayEndNormal,
    rockAlbedo, rockNormal,
    pumpkinAlbedo, pumpkinNormal,
    roofSlateAlbedo, roofSlateNormal,
    rampAlbedo, rampNormal,
    siloAlbedo, siloNormal,
    finishCheck, spruceBranch, particlePuff,
    asphaltAlbedo, asphaltNormal,
    ballastAlbedo, ballastNormal,
    concreteAlbedo, concreteNormal,
    indianCoachBlue, vandeBharatSide,
    facadeOchre, facadeTerracotta, facadeTeal,
    neemFoliage, stationDadar, stationRajiv, steelTruss,
    rajdhaniSide, warningChevron, billboardMetro, billboardChai,
    facadeNormal, canyonIceAlbedo, canyonIceNormal,
    canyonCliffAlbedo, canyonCliffNormal, jungleFrond,
    neonMumbai, neonExpress
  ] = await Promise.all([
    loadTex(loader, 'snow_albedo.png', true, aniso, 2, 74),
    loadTex(loader, 'snow_normal.png', false, aniso, 2, 74),
    loadTex(loader, 'snow_rough.png', false, aniso, 2, 74),
    loadTex(loader, 'barn_wood_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'barn_wood_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'timber_albedo.png', true, aniso, 2, 1),
    loadTex(loader, 'timber_normal.png', false, aniso, 2, 1),
    loadTex(loader, 'hay_albedo.png', true, aniso, 2, 1),
    loadTex(loader, 'hay_normal.png', false, aniso, 2, 1),
    loadTex(loader, 'hay_end_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'hay_end_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'rock_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'rock_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'pumpkin_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'pumpkin_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'roof_slate_albedo.png', true, aniso, 2, 2),
    loadTex(loader, 'roof_slate_normal.png', false, aniso, 2, 2),
    loadTex(loader, 'ramp_chevron_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'ramp_chevron_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'silo_metal_albedo.png', true, aniso, 2, 2),
    loadTex(loader, 'silo_metal_normal.png', false, aniso, 2, 2),
    loadTex(loader, 'finish_check_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'spruce_branch_rgba.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'particle_puff.png', true, 1, 1, 1, true, true),
    loadTex(loader, 'asphalt_albedo.png', true, aniso, 1, 110, true),
    loadTex(loader, 'asphalt_normal.png', false, aniso, 1, 110, true),
    loadTex(loader, 'ballast_albedo.png', true, aniso, 1, 155, true),
    loadTex(loader, 'ballast_normal.png', false, aniso, 1, 155, true),
    loadTex(loader, 'concrete_albedo.png', true, aniso, 2, 1),
    loadTex(loader, 'concrete_normal.png', false, aniso, 2, 1),
    loadTex(loader, 'indian_coach_blue.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'vande_bharat_side.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'facade_ochre.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'facade_terracotta.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'facade_teal.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'neem_foliage_rgba.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'station_dadar.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'station_rajiv.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'steel_truss_rgba.png', true, aniso, 3, 1, false, true),
    loadTex(loader, 'rajdhani_side.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'warning_chevron_rgba.png', true, aniso, 1, 3, true, false),
    loadTex(loader, 'billboard_metro.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'billboard_chai.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'facade_normal.png', false, aniso, 1, 1, true, true),
    loadTex(loader, 'canyon_ice_albedo.png', true, aniso, 2, 72),
    loadTex(loader, 'canyon_ice_normal.png', false, aniso, 2, 72),
    loadTex(loader, 'canyon_cliff_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'canyon_cliff_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'jungle_frond_rgba.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'neon_mumbai.png', true, aniso, 1, 1, true, true),
    loadTex(loader, 'neon_express.png', true, aniso, 1, 1, true, true)
  ]);

  return {
    snowAlbedo, snowNormal, snowRough,
    barnAlbedo, barnNormal,
    timberAlbedo, timberNormal,
    hayAlbedo, hayNormal, hayEndAlbedo, hayEndNormal,
    rockAlbedo, rockNormal,
    pumpkinAlbedo, pumpkinNormal,
    roofSlateAlbedo, roofSlateNormal,
    rampAlbedo, rampNormal,
    siloAlbedo, siloNormal,
    finishCheck, spruceBranch, particlePuff,
    asphaltAlbedo, asphaltNormal,
    ballastAlbedo, ballastNormal,
    concreteAlbedo, concreteNormal,
    indianCoachBlue, vandeBharatSide,
    facadeOchre, facadeTerracotta, facadeTeal,
    neemFoliage, stationDadar, stationRajiv, steelTruss,
    rajdhaniSide, warningChevron, billboardMetro, billboardChai,
    facadeNormal, canyonIceAlbedo, canyonIceNormal,
    canyonCliffAlbedo, canyonCliffNormal, jungleFrond,
    neonMumbai, neonExpress
  };
}
