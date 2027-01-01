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
  // 8-Biome Indian World Tour textures
  roadRoughWet: THREE.Texture;
  delhiAsphaltAlbedo: THREE.Texture;
  delhiAsphaltNormal: THREE.Texture;
  farmRoadAlbedo: THREE.Texture;
  farmRoadNormal: THREE.Texture;
  templeStoneAlbedo: THREE.Texture;
  templeStoneNormal: THREE.Texture;
  mountainRoadAlbedo: THREE.Texture;
  mountainRoadNormal: THREE.Texture;
  desertRoadAlbedo: THREE.Texture;
  desertRoadNormal: THREE.Texture;
  desertSandAlbedo: THREE.Texture;
  desertSandNormal: THREE.Texture;
  desertFortAlbedo: THREE.Texture;
  desertFortNormal: THREE.Texture;
  coastalRoadAlbedo: THREE.Texture;
  coastalRoadNormal: THREE.Texture;
  monsoonRoadAlbedo: THREE.Texture;
  monsoonRoadNormal: THREE.Texture;
  grassGroundAlbedo: THREE.Texture;
  delhiFacadeOchre: THREE.Texture;
  delhiFacadeTerracotta: THREE.Texture;
  delhiFacadeTeal: THREE.Texture;
  delhiFacadeNormal: THREE.Texture;
  neemLeaf: THREE.Texture;
  palmFrond: THREE.Texture;
  marigold: THREE.Texture;
  truckRearArt: THREE.Texture;
  highwaySign: THREE.Texture;
  highwaySignL2: THREE.Texture;
}

function loadTex(
  loader: THREE.TextureLoader,
  file: string,
  srgb: boolean,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
  clampX = false
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      `./textures/${file}`,
      (tex) => {
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.wrapS = clampX ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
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
    barnAlbedo, barnNormal, timberAlbedo, timberNormal,
    hayAlbedo, hayNormal, hayEndAlbedo, hayEndNormal,
    rockAlbedo, rockNormal, pumpkinAlbedo, pumpkinNormal,
    roofSlateAlbedo, roofSlateNormal, rampAlbedo, rampNormal,
    siloAlbedo, siloNormal, finishCheck, spruceBranch, particlePuff,
    roadRoughWet,
    delhiAsphaltAlbedo, delhiAsphaltNormal,
    farmRoadAlbedo, farmRoadNormal,
    templeStoneAlbedo, templeStoneNormal,
    mountainRoadAlbedo, mountainRoadNormal,
    desertRoadAlbedo, desertRoadNormal,
    desertSandAlbedo, desertSandNormal,
    desertFortAlbedo, desertFortNormal,
    coastalRoadAlbedo, coastalRoadNormal,
    monsoonRoadAlbedo, monsoonRoadNormal,
    grassGroundAlbedo,
    delhiFacadeOchre, delhiFacadeTerracotta, delhiFacadeTeal, delhiFacadeNormal,
    neemLeaf, palmFrond, marigold, truckRearArt, highwaySign, highwaySignL2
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
    loadTex(loader, 'spruce_branch_rgba.png', true, aniso, 1, 1, true),
    loadTex(loader, 'particle_puff.png', true, 1, 1, 1, true),
    loadTex(loader, 'journey/road_rough_wet.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/delhi_asphalt_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/delhi_asphalt_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/farm_road_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/farm_road_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/temple_stone_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/temple_stone_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'journey/mountain_road_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/mountain_road_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/desert_road_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/desert_road_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/desert_sand_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/desert_sand_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'journey/desert_fort_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/desert_fort_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'journey/coastal_road_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/coastal_road_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/monsoon_road_albedo.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/monsoon_road_normal.png', false, aniso, 1, 1, true),
    loadTex(loader, 'journey/grass_ground_albedo.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/delhi_facade_ochre.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/delhi_facade_terracotta.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/delhi_facade_teal.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/delhi_facade_normal.png', false, aniso, 1, 1),
    loadTex(loader, 'journey/neem_leaf_rgba.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/palm_frond_rgba.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/marigold_rgba.png', true, aniso, 1, 1),
    loadTex(loader, 'journey/truck_rear_art.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/highway_sign.png', true, aniso, 1, 1, true),
    loadTex(loader, 'journey/highway_sign_l2.png', true, aniso, 1, 1, true)
  ]);

  spruceBranch.wrapT = THREE.ClampToEdgeWrapping;
  particlePuff.wrapT = THREE.ClampToEdgeWrapping;
  neemLeaf.wrapT = THREE.ClampToEdgeWrapping;
  palmFrond.wrapT = THREE.ClampToEdgeWrapping;
  marigold.wrapT = THREE.ClampToEdgeWrapping;
  truckRearArt.wrapT = THREE.ClampToEdgeWrapping;
  highwaySign.wrapT = THREE.ClampToEdgeWrapping;
  highwaySignL2.wrapT = THREE.ClampToEdgeWrapping;

  return {
    snowAlbedo, snowNormal, snowRough,
    barnAlbedo, barnNormal, timberAlbedo, timberNormal,
    hayAlbedo, hayNormal, hayEndAlbedo, hayEndNormal,
    rockAlbedo, rockNormal, pumpkinAlbedo, pumpkinNormal,
    roofSlateAlbedo, roofSlateNormal, rampAlbedo, rampNormal,
    siloAlbedo, siloNormal, finishCheck, spruceBranch, particlePuff,
    roadRoughWet,
    delhiAsphaltAlbedo, delhiAsphaltNormal,
    farmRoadAlbedo, farmRoadNormal,
    templeStoneAlbedo, templeStoneNormal,
    mountainRoadAlbedo, mountainRoadNormal,
    desertRoadAlbedo, desertRoadNormal,
    desertSandAlbedo, desertSandNormal,
    desertFortAlbedo, desertFortNormal,
    coastalRoadAlbedo, coastalRoadNormal,
    monsoonRoadAlbedo, monsoonRoadNormal,
    grassGroundAlbedo,
    delhiFacadeOchre, delhiFacadeTerracotta, delhiFacadeTeal, delhiFacadeNormal,
    neemLeaf, palmFrond, marigold, truckRearArt, highwaySign, highwaySignL2
  };
}
