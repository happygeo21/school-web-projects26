/* 배경지도 6종 — 순서·주소·출처 문구는 기존 두 지도와 같다(시험으로 확인) */
const SAT_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const DEM_TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{y}/{x}.png';
const LBL_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const TOPO_OTM = 'https://tile.opentopomap.org/{z}/{x}/{y}.png';
const TOPO_ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';
const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const DARK_BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const DARK_REF = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}';
const TERRAIN_PHYS = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}';
const TERRAIN_RELIEF = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}';
const TERRAIN_HILL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}';

export const BASEMAPS = [
  { id:'satlabel', label:'위성 + 라벨',          icon:'🏷️', layers:['satellite','labels'],   maxzoom:19, bg:'#08121a', credit:'satlabel' },
  { id:'sat',      label:'위성 (Esri)',          icon:'🛰️', layers:['satellite'],           maxzoom:19, bg:'#08121a', credit:'sat' },
  { id:'topo',     label:'지형도 (OpenTopoMap)', icon:'⛰️', layers:['topo'],                maxzoom:17, bg:'#dfe7e2', credit:'topo' },
  { id:'terrain',  label:'지형도 (라벨 없음)',   icon:'🏔️', layers:['terrainPhys','terrainRelief','terrainHill'], maxzoom:11.5, bg:'#a9c7dc', credit:'terrain' },
  { id:'osm',      label:'OSM 표준',             icon:'🗺️', layers:['osm'],                 maxzoom:19, bg:'#dfe7e2', credit:'osm' },
  { id:'dark',     label:'어두운 지도 (Esri)',   icon:'🌙', layers:['darkBase','darkRef'],  maxzoom:16, bg:'#0b1220', credit:'dark' }
];

/* 각 서비스의 공식 저작권 문구 */
export const CREDIT_TEXT = {"osm":{"main":"© OpenStreetMap contributors","rest":""},
  "topo":{"main":"지도 데이터 © OpenStreetMap contributors, SRTM","rest":" · 지도 표현 © OpenTopoMap (CC-BY-SA)"},
  "topoEsri":{"main":"Powered by Esri","rest":" · Sources: Esri, HERE, Garmin, Intermap, increment P Corp., GEBCO, USGS, FAO, NPS, NRCAN, GeoBase, IGN, Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), © OpenStreetMap contributors, and the GIS User Community"},
  "terrain":{"main":"Powered by Esri","rest":" · World Physical Map: Source: US National Park Service · World Shaded Relief: © 2014 Esri · World Hillshade: Sources: Esri, Vantor, Airbus DS, USGS, NGA, NASA, CGIAR, N Robinson, NCEAS, NLS, OS, NMA, Geodatastyrelsen, Rijkswaterstaat, GSA, Geoland, FEMA, Intermap, and the GIS user community"},
  "sat":{"main":"Powered by Esri","rest":" · World Imagery: Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community"},
  "satlabel":{"main":"Powered by Esri","rest":" · World Imagery: Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community · 라벨: Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community"},
  "dark":{"main":"Powered by Esri","rest":" · Dark Gray Canvas: Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community"}};
export const DEM_CREDIT = "3D 지형 높이: Terrain Tiles(Mapzen·AWS 공개 데이터) — USGS 3DEP·SRTM·GMTED2010, NOAA ETOPO1, EU-DEM(Copernicus) 등";

export const BASEMAP_LAYERS = ['osm', 'topo', 'terrainPhys', 'terrainRelief', 'terrainHill', 'satellite', 'labels', 'darkBase', 'darkRef'];
export const TOPO_FALLBACK = TOPO_ESRI;
/* 무라벨 지형도는 한국에서만 한 단계 더 확대된다(기존과 같음) */
export const maxZoomFor = (bm, mode) => (bm.id === 'terrain' && mode === 'korea' ? 12.5 : bm.maxzoom);

export const MAP_STYLE = {
    version:8,
    sources:{
      osm:{ type:'raster', tiles:[OSM_TILES], tileSize:256, minzoom:0, maxzoom:19, attribution:'© OpenStreetMap contributors' },
      topo:{ type:'raster', tiles:[TOPO_OTM], tileSize:256, minzoom:0, maxzoom:17, attribution:'© OpenStreetMap contributors, SRTM · © OpenTopoMap (CC-BY-SA)' },
      satellite:{ type:'raster', tiles:[SAT_TILES], tileSize:256, minzoom:0, maxzoom:19, attribution:'Powered by Esri · Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community' },
      labels:{ type:'raster', tiles:[LBL_TILES], tileSize:256, minzoom:0, maxzoom:19, attribution:'Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community' },
      darkBase:{ type:'raster', tiles:[DARK_BASE], tileSize:256, minzoom:0, maxzoom:16, attribution:'Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community' },
      darkRef:{ type:'raster', tiles:[DARK_REF], tileSize:256, minzoom:0, maxzoom:16, attribution:'Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS user community' },
      terrainPhys:{ type:'raster', tiles:[TERRAIN_PHYS], tileSize:256, minzoom:0, maxzoom:8, attribution:'Source: US National Park Service' },
      terrainRelief:{ type:'raster', tiles:[TERRAIN_RELIEF], tileSize:256, minzoom:0, maxzoom:10, attribution:'© 2014 Esri' },
      terrainHill:{ type:'raster', tiles:[TERRAIN_HILL], tileSize:256, minzoom:0, maxzoom:13, attribution:'Sources: Esri, Vantor, Airbus DS, USGS, NGA, NASA, CGIAR, N Robinson, NCEAS, NLS, OS, NMA, Geodatastyrelsen, Rijkswaterstaat, GSA, Geoland, FEMA, Intermap, and the GIS user community' },
      terrainSource:{ type:'raster-dem', tiles:[DEM_TILES], tileSize:256, encoding:'terrarium', minzoom:0, maxzoom:15, attribution:'Terrain Tiles: Mapzen, AWS Open Data — USGS, NOAA, Copernicus EU-DEM 외' }
    },
    layers:[
      { id:'bg', type:'background', paint:{ 'background-color':'#08121a' } },
      { id:'osm', type:'raster', source:'osm', layout:{ visibility:'none' }, paint:{ 'raster-opacity':1, 'raster-fade-duration':80 } },
      { id:'topo', type:'raster', source:'topo', layout:{ visibility:'none' }, paint:{ 'raster-opacity':1, 'raster-fade-duration':80 } },
      { id:'satellite', type:'raster', source:'satellite', layout:{ visibility:'visible' }, paint:{ 'raster-opacity':1, 'raster-fade-duration':80 } },
      { id:'labels', type:'raster', source:'labels', layout:{ visibility:'none' }, paint:{ 'raster-opacity':0.95, 'raster-fade-duration':80 } },
      { id:'darkBase', type:'raster', source:'darkBase', layout:{ visibility:'none' }, paint:{ 'raster-opacity':1, 'raster-fade-duration':80 } },
      { id:'darkRef', type:'raster', source:'darkRef', layout:{ visibility:'none' }, paint:{ 'raster-opacity':0.95, 'raster-fade-duration':80 } },
      { id:'terrainPhys', type:'raster', source:'terrainPhys', layout:{ visibility:'none' },
        paint:{ 'raster-opacity':['interpolate',['linear'],['zoom'],0,1,7,1,8.5,0], 'raster-fade-duration':80 } },
      { id:'terrainRelief', type:'raster', source:'terrainRelief', layout:{ visibility:'none' },
        paint:{ 'raster-opacity':['interpolate',['linear'],['zoom'],0,0,7,0,8.5,1], 'raster-fade-duration':80,
                'raster-contrast':0.22, 'raster-saturation':0.45 } },
      { id:'terrainHill', type:'raster', source:'terrainHill', layout:{ visibility:'none' },
        paint:{ 'raster-opacity':['interpolate',['linear'],['zoom'],0,0,8,0,9.5,0.32,13,0.30], 'raster-fade-duration':80,
                'raster-contrast':0.1 } }
    ]
};
