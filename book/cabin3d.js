/* Captain's Cabin in 3D, for /book. Dec 2026.
   Table positions come from the corrected floor plan (26 Nov 2026, navy/floor.js v7).
   Plan units are the same as that file: x to the right, y down. Everything is drawn from boxes,
   so moving a table means changing its x/y here and nothing else. */
import * as T from './lib/three.module.min.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const UP = 3.1;               // height of the upper floor
// Ground floor, left to right: bar, restaurant, front deck, then the road and the bay.
// Upstairs plans have the ocean at the top, so they are turned to face the bay.
export const AREAS = {
  deck: { name:'Front deck', tag:'Sea view · smoking', y:0, s:.02, ox:12.84, oz:0, box:[10,64,324,592],
    note:'Covered deck looking over the bay.', combos:[['15','16'],['16','17'],['22','23'],['23','24'],['25','26']],
    seat:'bench', tables:[
      {id:'26',seats:4,x:30,y:76,w:48,h:62},{id:'25',seats:4,x:30,y:148,w:50,h:54},{id:'13',seats:4,x:194,y:78,w:118,h:44},
      {id:'14',seats:2,x:286,y:132,w:34,h:56,walkin:true,label:'Window counter'},
      {id:'24',seats:6,x:24,y:290,w:120,h:50},{id:'23',seats:6,x:24,y:346,w:120,h:50},{id:'22',seats:6,x:24,y:408,w:120,h:50},
      {id:'21',seats:6,x:24,y:463,w:124,h:46,high:true,label:'High table'},{id:'20',seats:6,x:24,y:516,w:120,h:56},
      {id:'15',seats:4,x:210,y:300,w:108,h:48},{id:'16',seats:4,x:208,y:358,w:110,h:48},{id:'17',seats:4,x:208,y:416,w:110,h:48},
      {id:'18',seats:2,x:270,y:472,w:46,h:38,label:'Small table'},{id:'19',seats:6,x:200,y:518,w:118,h:54}]},
  restaurant: { name:'Restaurant', tag:'Non-smoking · family', y:0, s:.02, ox:6.24, oz:0, box:[10,10,350,460],
    note:'Indoor restaurant with the sushi bar, fireplace and kids play area.', combos:[['2','3'],['4','5'],['6','7']],
    seat:'chair', tables:[
      {id:'3',seats:6,x:216,y:350,w:100,h:58},{id:'2',seats:4,x:232,y:278,w:84,h:58},{id:'1',seats:6,x:216,y:140,w:100,h:58},
      {id:'4',seats:4,x:54,y:354,w:84,h:56},{id:'5',seats:4,x:54,y:290,w:84,h:56},{id:'6',seats:4,x:54,y:200,w:84,h:56},{id:'7',seats:4,x:54,y:136,w:84,h:56}]},
  bar: { name:'Bar', tag:'18+ only · smoking', y:0, s:.02, ox:0, oz:0, box:[10,10,322,546], adult:true,
    note:'Sport on the screens. Two tables can be booked, the rest is for walk-ins.', combos:[],
    seat:'chair', tables:[
      {id:'B1',seats:4,x:40,y:274,w:78,h:74},{id:'B2',seats:4,x:36,y:376,w:78,h:72},
      {id:'R1',seats:4,x:198,y:118,w:62,h:62,round:true,high:true,walkin:true,label:'High table'},
      {id:'R3',seats:4,x:194,y:240,w:62,h:62,round:true,high:true,walkin:true,label:'Table by the wheel'},
      {id:'R2',seats:2,x:120,y:460,w:62,h:62,round:true,high:true,walkin:true,label:'High table'}]},
  upper: { name:'Upper deck', tag:'Ocean view · Tiki-Bar', y:UP, s:.03, turn:true, ox:20.16, oz:.2, box:[10,28,350,338], openCap:35,
    note:'Open-air deck with the Tiki-Bar. Tables 5 to 10 are loose, so staff set them up for your group.', combos:[],
    seat:'bench', tables:[
      {id:'U4',seats:4,x:18,y:40,w:70,h:56},{id:'U3',seats:4,x:18,y:110,w:70,h:56},{id:'U2',seats:4,x:18,y:194,w:70,h:56},{id:'U1',seats:4,x:18,y:268,w:70,h:56},
      {id:'U8',seats:6,x:116,y:38,w:70,h:62,open:true},{id:'U9',seats:6,x:194,y:38,w:70,h:62,open:true},{id:'U10',seats:6,x:272,y:38,w:66,h:62,open:true},
      {id:'U7',seats:6,x:116,y:122,w:70,h:62,open:true},{id:'U6',seats:6,x:194,y:122,w:70,h:62,open:true},{id:'U5',seats:6,x:272,y:122,w:66,h:62,open:true}]},
  conf: { name:'Conference room', tag:'Private · 5 to 10 people', y:UP, s:.02, turn:true, ox:20.3, oz:11.0, box:[10,50,350,290], conf:true,
    note:'The whole room, booked for your group and confirmed by a manager.', combos:[],
    seat:'chair', tables:[{id:'CONF',seats:10,x:70,y:110,w:200,h:90,ends:true,label:'Whole room'}]}
};
export const ORDER = ['deck','restaurant','bar','upper','conf'];

const C = { free:0x3fb2dd, taken:0x4b4a50, walkin:0x8a5a34, sel:0xe0202b, wood:0x8d5b34, dark:0x3a2a20, cream:0xf1e6d2, on:0xf6ead2, off:0x5b4433 };

export function createCabin(host, on){
  let R;
  try { R = new T.WebGLRenderer({ antialias:true, powerPreference:'low-power', preserveDrawingBuffer:!!on.capture }); }
  catch(e){ return null; }
  R.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  host.prepend(R.domElement);
  R.domElement.setAttribute('aria-hidden','true');

  const scene = new T.Scene();
  scene.background = new T.Color(0xf2b98a); scene.fog = new T.Fog(0xf2b98a, 60, 150);
  const cam = new T.PerspectiveCamera(38, 1, .5, 260);
  const ctl = new OrbitControls(cam, R.domElement);
  ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.maxPolarAngle = 1.42; ctl.enablePan = true; ctl.zoomToCursor = false;

  scene.add(new T.HemisphereLight(0xffe9d2, 0x6b5a55, 1.9));
  const sun = new T.DirectionalLight(0xffdcb0, 3.1);
  sun.position.set(34, 26, 24); sun.target.position.set(10,0,8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left:-18, right:18, top:18, bottom:-18, near:1, far:90 });
  scene.add(sun, sun.target);

  /* ---------- helpers ---------- */
  const mats = {};
  const M = (c, o={}) => { const k=c+JSON.stringify(o); return mats[k] ||= new T.MeshStandardMaterial({ color:c, roughness:.82, ...o }); };
  const glass = new T.MeshStandardMaterial({ color:0xbfe6f2, transparent:true, opacity:.28, roughness:.1, depthWrite:false });
  function box(g, w,h,d, x,y,z, m, shadow=true){ const o=new T.Mesh(new T.BoxGeometry(w,h,d), m); o.position.set(x,y+h/2,z); o.castShadow=shadow; o.receiveShadow=true; g.add(o); return o; }
  function cyl(g, r1,r2,h, x,y,z, m, n=18){ const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n), m); o.position.set(x,y+h/2,z); o.castShadow=o.receiveShadow=true; g.add(o); return o; }
  function planks(base, line, rep, turned){
    const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d');
    x.fillStyle=base; x.fillRect(0,0,256,256);
    for(let i=0;i<8;i++){ x.fillStyle=`rgba(${i%2?'255,220,170':'0,0,0'},${.03+.05*((i*7)%5)/5})`; x.fillRect(0,i*32,256,32); x.fillStyle=line; x.fillRect(0,i*32,256,2); x.fillRect((i*97)%256,i*32,2,32); }
    const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(...rep); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; if(turned){ t.rotation=Math.PI/2; }
    return new T.MeshStandardMaterial({ map:t, roughness:.9 });
  }
  function textTex(txt, {w=256,h=128,font='700 84px "Barlow Condensed",Arial,sans-serif',bg=null,fg='#fff',r=0}={}){
    const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
    if(bg){ x.fillStyle=bg; x.beginPath(); x.roundRect(4,4,w-8,h-8,r); x.fill(); }
    x.fillStyle=fg; x.font=font; x.textAlign='center'; x.textBaseline='middle'; x.fillText(txt,w/2,h/2+5,w-20);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t;
  }
  // plan point -> world
  const at = (a,x,y) => a.turn ? [a.ox-y*a.s, a.oz+x*a.s] : [a.ox+x*a.s, a.oz+y*a.s];
  // plan rectangle -> world centre and size
  const rect = (a,x,y,w,h) => { const [X,Z]=at(a,x+w/2,y+h/2); return a.turn ? [X,Z,h*a.s,w*a.s] : [X,Z,w*a.s,h*a.s]; };
  const slab = (g,a,x,y,w,h,ht,m,y0=0) => { const [X,Z,W,D]=rect(a,x,y,w,h); return box(g,W,ht,D,X,a.y+y0,Z,m); };

  /* ---------- groups ---------- */
  const world=new T.Group(), roofs=new T.Group(), upstairs=new T.Group(), annex=new T.Group(); scene.add(world, roofs, upstairs, annex);
  const areaG={}, wallG={};
  for(const k of ORDER){ const g=new T.Group(), w=new T.Group(); w.position.y=AREAS[k].y; g.add(w); areaG[k]=g; wallG[k]=w; (AREAS[k].y?upstairs:world).add(g); }
  // walls live in their own group so they can be cut down when you look inside
  function wall(k,x1,y1,x2,y2,h=2.6,m=M(0xe9dcc6),t=.14){
    const a=AREAS[k],[ax,az]=at(a,x1,y1),[bx,bz]=at(a,x2,y2), L=Math.hypot(bx-ax,bz-az), along=Math.abs(bx-ax)>Math.abs(bz-az);
    return box(wallG[k], along?L+t:t, h, along?t:L+t, (ax+bx)/2, 0, (az+bz)/2, m);
  }
  function win(k,x1,y1,x2,y2,m=M(0xe9dcc6)){ wall(k,x1,y1,x2,y2,.95,m); const g=wall(k,x1,y1,x2,y2,1.2,glass,.05); g.position.y+=.95; g.castShadow=false; const l=wall(k,x1,y1,x2,y2,.4,m); l.position.y+=2.15; }

  /* ---------- outside: road, bay, boats ---------- */
  const ground=new T.Mesh(new T.PlaneGeometry(260,260), M(0xc9a880)); ground.rotation.x=-Math.PI/2; ground.position.set(-106,-.06,8); ground.receiveShadow=true; scene.add(ground);
  box(scene,3.2,.05,60, 21.4,-.06,8, M(0xbfb3a5),false);
  box(scene,6.4,.04,120, 26.2,-.07,8, M(0x55525a),false);
  for(let i=-9;i<12;i++) box(scene,.14,.02,1.5, 26.2,-.03,i*4, M(0xf4ead8),false);
  box(scene,7,.05,120, 32.9,-.07,8, M(0x8f9a63),false);
  const sea=new T.Mesh(new T.PlaneGeometry(220,300,44,60), new T.MeshStandardMaterial({ color:0x3f9fc0, roughness:.28, metalness:.15, flatShading:true }));
  { const p=sea.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i, Math.sin(i*12.9898)*.16); sea.geometry.computeVertexNormals(); }
  sea.rotation.x=-Math.PI/2; sea.position.set(146,-.5,8); scene.add(sea);
  function boat(x,z,s,c){ const g=new T.Group(); box(g,1.1,.6,3.6,0,0,0,M(c)); box(g,.8,.7,1.1,0,.6,.5,M(0xf6efe2)); cyl(g,.04,.05,2.6,0,.6,-.6,M(0x4a3a2c),6); g.position.set(x,-.45,z); g.scale.setScalar(s); g.rotation.y=.6; scene.add(g); }
  boat(46,-6,1.1,0xd9202a); boat(55,14,1.3,0xf1e6d2); boat(48,27,1,0x2c5f7c); boat(74,2,1.8,0x35404a);
  function tree(x,z,s){ cyl(scene,.09*s,.14*s,1.5*s,x,-.05,z,M(0x6b4a32),7); const m=M(0x6f8a4c,{flatShading:true}); for(const [dx,dy,dz,r] of [[0,2,0,.95],[.5,1.7,.3,.7],[-.45,1.7,-.25,.7]]){ const o=new T.Mesh(new T.IcosahedronGeometry(r*s,1),m); o.position.set(x+dx*s,dy*s,z+dz*s); o.castShadow=true; scene.add(o);} }
  tree(32,-6,1.3); tree(33.4,4,1); tree(32.4,21,1.4); tree(-4,-4,1.5); tree(-5,16,1.2);

  /* ---------- floors ---------- */
  const fDeck=planks('#a5764c','rgba(50,25,10,.55)',[3,5]), fIn=planks('#7b5236','rgba(30,14,6,.6)',[3,4]), fBar=planks('#5a3b29','rgba(20,10,6,.6)',[3,4]), fUp=planks('#b08458','rgba(60,34,16,.5)',[4,4],true);
  slab(areaG.deck,AREAS.deck,10,10,314,582,.1,fDeck,-.1);
  slab(areaG.restaurant,AREAS.restaurant,10,10,340,582,.1,fIn,-.1);
  slab(areaG.bar,AREAS.bar,10,10,312,582,.1,fBar,-.1);
  slab(areaG.upper,AREAS.upper,10,28,340,310,.22,fUp,-.22);
  slab(areaG.conf,AREAS.conf,10,50,340,240,.22,M(0x9a8f86),-.22);
  slab(areaG.conf,AREAS.conf,70,4,220,46,.2,fUp,-.2);

  /* ---------- bar ---------- */
  { const k='bar',a=AREAS[k],g=areaG[k], red=M(0x9c2a26), dk=M(C.dark);
    wall(k,10,10,322,10,2.6,red); wall(k,10,10,10,546,2.6,red); wall(k,10,546,202,546,2.6,red); wall(k,202,462,202,546,2.6,red); wall(k,202,462,322,462,2.6,red);
    win(k,322,14,322,190,red); wall(k,322,190,322,320,2.6,red); win(k,322,320,322,458,red);
    slab(g,a,84,50,234,24,1.08,dk); slab(g,a,60,50,24,142,1.08,dk);
    slab(g,a,80,46,242,32,.07,M(0xb5763f),1.08); slab(g,a,56,46,32,150,.07,M(0xb5763f),1.08);
    for(let r=0;r<3;r++){ slab(wallG.bar,a,60,14,256,8,.05,M(0x6b4428),.95+r*.45); }
    const cols=[0x5a8f3a,0xc98a2c,0xe9dcc6,0x9c2a26,0x2d5a78], bg=new T.CylinderGeometry(.035,.05,.3,7);
    cols.forEach((c,ci)=>{ const im=new T.InstancedMesh(bg,M(c,{roughness:.3}),33), m=new T.Matrix4(); let n=0; for(let r=0;r<3;r++) for(let i=0;i<11;i++){ const [X,Z]=at(a,66+(i*5+ci)*4.4,18); m.makeTranslation(X,1.15+r*.45,Z); im.setMatrixAt(n++,m);} wallG.bar.add(im); });
    const [wx,wz]=at(a,314,256), wh=new T.Group(), wm=M(0xb5763f); wh.add(new T.Mesh(new T.TorusGeometry(.62,.07,8,28),wm)); wh.add(new T.Mesh(new T.TorusGeometry(.18,.08,8,16),wm)); for(let i=0;i<4;i++){ const s=new T.Mesh(new T.BoxGeometry(1.75,.07,.07),wm); s.rotation.z=i*Math.PI/4; wh.add(s);} wh.rotation.y=Math.PI/2; wh.position.set(wx,1.55,wz); wallG.bar.add(wh);
    slab(wallG.bar,a,12,400,4,74,.8,M(0x1a2230,{emissive:0x2a6a8c,emissiveIntensity:.8}),1.4);
  }
  /* ---------- restaurant ---------- */
  { const k='restaurant',a=AREAS[k],g=areaG[k], cr=M(0xeadcc4);
    wall(k,10,10,350,10,2.6,cr); wall(k,10,460,350,460,2.6,cr);
    win(k,350,20,350,206,cr); win(k,350,266,350,456,cr);
    slab(g,a,214,24,126,46,1.05,M(0x2c5f7c)); slab(g,a,210,20,134,54,.07,M(0xf1e6d2),1.05); slab(g,a,224,28,100,14,.28,glass,1.12);
    slab(g,a,130,430,100,28,1.5,M(0x7a4a3a)); slab(g,a,154,426,52,8,.8,M(0xff8a3c,{emissive:0xff6a1c,emissiveIntensity:1.6}),.1);
    [[262,434,0xd9202a],[284,440,0xd4a23a],[306,434,0x3fb2dd],[326,442,0x6f8a4c]].forEach(([x,y,c],i)=>slab(g,a,x,y,14,14,.28+.14*(i%2),M(c)));
    slab(g,a,16,90,8,320,.5,M(0x6b4428));
  }
  /* ---------- front deck ---------- */
  { const k='deck',a=AREAS[k],g=areaG[k], cr=M(0xeadcc4), post=M(0x4a3426), rail=M(0x5d6066,{metalness:.5,roughness:.4});
    wall(k,10,64,324,64,2.6,cr); wall(k,10,592,324,592,2.6,cr);
    for(const y of [66,132,190,288,370,450,520,590]) { const [X,Z]=at(a,322,y); box(wallG.deck,.12,2.7,.12,X,0,Z,post); }
    for(const [y1,y2] of [[66,190],[288,590]]) for(const h of [.35,.65,1]) { const r=wall(k,322,y1,322,y2,.05,rail,.05); r.position.y+=h; }
    slab(g,a,300,194,26,90,.03,M(0xd9202a)); slab(g,a,12,206,24,74,.03,M(0xd9202a));
    slab(wallG.deck,a,12,300,3,90,1.1,M(0x23262b),1.1);
  }
  /* ---------- upper deck ---------- */
  { const k='upper',a=AREAS[k],g=areaG[k], cr=M(0xeadcc4), rail=M(0x5d6066,{metalness:.5,roughness:.4});
    wall(k,10,28,10,338,1.15,M(0x4c6b3a)); wall(k,10,338,266,338,1.15,cr); wall(k,266,198,266,338,1.15,cr); wall(k,266,198,350,198,1.15,cr); wall(k,350,28,350,56,1.15,cr); wall(k,350,168,350,198,1.15,cr);
    const gl=wall(k,10,28,350,28,.95,glass,.04); gl.castShadow=false; for(let i=0;i<=8;i++){ const [X,Z]=at(a,10+42.5*i,28); box(wallG.upper,.06,1.1,.06,X,0,Z,rail);} const top=wall(k,10,28,350,28,.05,rail,.07); top.position.y+=1.05;
    slab(g,a,326,58,22,108,.03,M(0xd9202a));
    // Tiki-Bar with its five red stools
    slab(g,a,178,214,82,112,1.05,M(0x9a6a3c)); slab(g,a,170,208,94,122,.07,M(0xc08a50),1.05);
    for(const [x,y] of [[180,216],[254,216],[180,322],[254,322]]){ const [X,Z]=at(a,x,y); cyl(g,.06,.07,2.3,X,a.y,Z,M(0x6b4428),8); }
    const [tx,tz]=at(a,218,270), th=new T.Mesh(new T.ConeGeometry(2.7,1.25,4,1),M(0xd9b36a,{flatShading:true})); th.rotation.y=Math.PI/4; th.scale.set(1.12,1,.86); th.position.set(tx,a.y+2.85,tz); th.castShadow=true; g.add(th); g.userData.thatch=th;
    for(let i=0;i<5;i++){ const [X,Z]=at(a,158,222+i*24); cyl(g,.17,.17,.05,X,a.y+.75,Z,M(0xc8322a),12); cyl(g,.05,.16,.75,X,a.y,Z,M(0xc8322a),8); }
  }
  /* ---------- conference room ---------- */
  { const k='conf',a=AREAS[k],g=areaG[k], cr=M(0xeadcc4), rail=M(0x5d6066,{metalness:.5});
    wall(k,10,50,70,50,2.5,cr); wall(k,290,50,350,50,2.5,cr); const s=wall(k,70,50,290,50,2.2,glass,.05); s.castShadow=false;
    wall(k,10,50,10,290,2.5,cr); wall(k,350,50,350,290,2.5,cr); wall(k,10,290,350,290,2.5,cr);
    for(const h of [.5,1]) for(const l of [[70,6,290,6],[70,6,70,50],[290,6,290,50]]){ const r=wall(k,...l,.05,rail,.05); r.position.y+=h; }
    slab(wallG.conf,a,344,112,4,86,.95,M(0x1a2230,{emissive:0x2a6a8c,emissiveIntensity:.7}),1.1-UP);   // the wall group already sits at upper-floor height
  }
  // Kitchen and office block under the conference room
  { const [X,Z,W,D]=rect(AREAS.conf,10,50,340,240); box(annex,W+.1,2.86,D-.7,X,-.02,Z+.35,M(0xdccbb0)); for(const dz of [-1.4,1.2]) box(annex,.06,1,1.3,X+W/2+.07,1.1,Z+dz,M(0x5a7f90,{roughness:.3})); }

  /* ---------- roofs and sign: only in the whole-building view ---------- */
  { const rf=M(0x7d2f2a,{flatShading:true}), n=26;
    box(roofs,10.2,.16,11.9, 5.2,2.62,6, M(0x6b2723)); for(let i=0;i<n;i++) box(roofs,10.2,.08,.12, 5.2,2.78,.3+i*.456, rf,false);
    const [X,Z,W,D]=rect(AREAS.conf,10,50,340,240); box(roofs,W+.5,.16,D+.4,X,UP+2.5,Z,M(0x6b2723)); for(let i=0;i<15;i++) box(roofs,W+.5,.08,.12,X,UP+2.66,Z-D/2+i*.48,rf,false);
    const sg=new T.Mesh(new T.PlaneGeometry(7.4,.95), new T.MeshBasicMaterial({ map:textTex("CAPTAIN'S CABIN",{w:1024,h:132,font:'400 104px Anton,Impact,sans-serif',bg:'#15110f',fg:'#f6ead2',r:10}), toneMapped:false })); sg.rotation.y=Math.PI/2; sg.position.set(19.5,2.72,5.6); roofs.add(sg);
    box(roofs,.1,1.05,7.55,19.42,2.2,5.6,M(0xd9202a));
  }

  /* ---------- tables and chairs ---------- */
  const g3=(w,h,d,x,y,z)=>{ const b=new T.BoxGeometry(w,h,d); b.translate(x,y+h/2,z); return b; };
  const chairGeo={
    chair: mergeGeometries([g3(.36,.06,.36,0,.42,0),g3(.36,.42,.05,0,.48,.16),...[[-.15,-.15],[.15,-.15],[-.15,.15],[.15,.15]].map(p=>g3(.04,.42,.04,p[0],0,p[1]))]),
    bench: mergeGeometries([g3(.44,.07,.26,0,.4,0),g3(.05,.4,.2,-.15,0,0),g3(.05,.4,.2,.15,0,0)]),
    stool: mergeGeometries([g3(.3,.06,.3,0,.7,0),...[[-.11,-.11],[.11,-.11],[-.11,.11],[.11,.11]].map(p=>g3(.035,.7,.035,p[0],0,p[1]))])
  };
  const tableObj={}, hits=[];
  for(const k of ORDER){ const a=AREAS[k];
    for(const t of a.tables){
      const [X,Z,W,D]=rect(a,t.x,t.y,t.w,t.h), g=new T.Group(); g.position.set(X,a.y,Z);
      const topY=t.high?1.02:.74, longX=W>=D, kind=t.high?'stool':a.seat, inset=.27;
      const tw=t.round?.72:Math.max(.5,W-(longX&&!t.ends?.08:2*inset)), td=t.round?.72:Math.max(.5,D-(longX?2*inset:t.ends?2*inset:.08));
      const topM=new T.MeshStandardMaterial({ color:C.wood, roughness:.6 });
      const top=t.round?new T.Mesh(new T.CylinderGeometry(.42,.42,.07,26),topM):new T.Mesh(new T.BoxGeometry(tw,.07,td),topM);
      top.position.y=topY; top.castShadow=top.receiveShadow=true; g.add(top);
      if(t.round) cyl(g,.05,.2,topY-.03,0,0,0,M(C.dark),10);
      else for(const sx of [-1,1]) longX?box(g,.08,topY-.03,td*.72,sx*(tw/2-.2),0,0,M(C.dark)):box(g,tw*.72,topY-.03,.08,0,0,sx*(td/2-.2),M(C.dark));
      // chairs round the edge
      const n=t.seats, pos=[];
      if(t.round) for(let i=0;i<n;i++){ const q=i*2*Math.PI/n+Math.PI/4; pos.push([Math.sin(q)*.68,Math.cos(q)*.68,q]); }
      else { const e=t.ends?1:0, side=(n-2*e)/2, L=longX?tw:td, off=(longX?td:tw)/2+.2;
        for(const s of [-1,1]) for(let i=0;i<side;i++){ const u=-L/2+L*(i+.5)/side; pos.push(longX?[u,s*off,s>0?0:Math.PI]:[s*off,u,s>0?Math.PI/2:-Math.PI/2]); }
        if(e) for(const s of [-1,1]) pos.push(longX?[s*(tw/2+.22),0,s>0?Math.PI/2:-Math.PI/2]:[0,s*(td/2+.22),s>0?0:Math.PI]); }
      const chairs=pos.map(([x,z,r])=>{ const c=new T.Mesh(chairGeo[kind], new T.MeshStandardMaterial({ color:C.off, roughness:.8 })); c.position.set(x,0,z); c.rotation.y=r; c.castShadow=true; g.add(c); return c; });
      const lab=new T.Sprite(new T.SpriteMaterial({ transparent:true, depthTest:false, toneMapped:false })); lab.position.y=topY+.42; lab.renderOrder=5; g.add(lab);
      const hit=new T.Mesh(new T.BoxGeometry(Math.max(W,1),1.4,Math.max(D,1)), new T.MeshBasicMaterial({ visible:false })); hit.position.y=.7; hit.userData={area:k,id:t.id}; g.add(hit); hits.push(hit);
      areaG[k].add(g); tableObj[t.id]={ g, top, chairs, lab, t, area:k };
    } }
  const labCache={};
  function setLabel(o,state){ const key=o.t.id+state; const txt=o.t.id==='CONF'?'Whole room':o.t.id.replace(/^U/,''); const wide=o.t.id==='CONF';
    o.lab.material.map = labCache[key] ||= textTex(txt,{ w:wide?512:160, h:128, r:40, font:(wide?'700 74px':'700 86px')+' "Barlow Condensed",Arial,sans-serif',
      bg:{free:'#0c4a63',sel:'#e0202b',taken:'#3a393f',walkin:'#4a3423'}[state], fg:state==='taken'?'#b9b5ae':'#fff' });
    o.lab.material.needsUpdate=true; o.lab.scale.set(wide?1.9:.62,wide?.475:.5,1); if(state==='sel') o.lab.scale.multiplyScalar(1.25); }

  /* ---------- area hit boxes for the whole-building view ---------- */
  const areaHits=ORDER.map(k=>{ const a=AREAS[k],[x1,y1,x2,y2]=a.box,[X,Z,W,D]=rect(a,x1,y1,x2-x1,y2-y1); const m=new T.Mesh(new T.BoxGeometry(W,2.4,D),new T.MeshBasicMaterial({visible:false})); m.position.set(X,a.y+1.2,Z); m.userData.area=k; scene.add(m); a.c=new T.Vector3(X,a.y,Z); a.dim=[W,D]; return m; });
  const pinAt={ deck:[19.3,1.1,3.4], restaurant:[9.2,3.4,2.4], bar:[2.4,3.4,9.6], upper:[18.4,UP+1.2,6.6], conf:[17.4,UP+3.2,14.6] };
  const pins=ORDER.map(k=>{ const b=document.createElement('button'); b.type='button'; b.className='pin'; b.textContent=AREAS[k].name; b.onclick=()=>on.area(k); host.appendChild(b); return {k,b,v:new T.Vector3(...pinAt[k])}; });

  /* ---------- camera ---------- */
  let focus=null, anim=null, dirty=true, w=1, h=1; const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fit(corners,target,dir){ // closest distance along dir that keeps every corner in frame
    const c=cam.clone(); let lo=4,hi=90; for(let i=0;i<18;i++){ const d=(lo+hi)/2; c.position.copy(target).addScaledVector(dir,d); c.lookAt(target); c.updateMatrixWorld(); c.updateProjectionMatrix();
      const ok=corners.every(p=>{ const q=p.clone().project(c); return Math.abs(q.x)<(focus&&w<560?.84:.95)&&Math.abs(q.y)<.88&&q.z<1; }); ok?hi=d:lo=d; } return hi; }
  function goal(){
    let target,dir,cs=[];
    if(focus){ const a=AREAS[focus],[W,D]=a.dim; target=a.c.clone(); target.y+=.4; const wide=w/h>1.15;
      dir=(a.turn?new T.Vector3(-.8,1.05,0):wide?new T.Vector3(.75,1.1,0):new T.Vector3(0,1.25,.72)).normalize();
      for(const x of [-1,1]) for(const z of [-1,1]) for(const y of [0,1]) cs.push(new T.Vector3(a.c.x+x*W/2,a.y+y,a.c.z+z*D/2)); }
    else { target=new T.Vector3(10.4,2.2,8.6); dir=(w/h>1.1?new T.Vector3(.86,.5,.55):new T.Vector3(.9,.78,.42)).normalize(); for(const [x,z,y] of [[0,0,2.9],[0,12,2.9],[13.8,18,5.8],[20.2,18,5.8],[20.2,18,0],[20.2,0,0],[20.2,0,4.4],[10,0,4.4],[13.8,18,0]]) cs.push(new T.Vector3(x,y,z)); }
    return { target, pos:target.clone().addScaledVector(dir,fit(cs,target,dir)) };
  }
  function fly(now){ const g=goal(); ctl.minDistance=3.5; ctl.maxDistance=70;
    if(now||still){ cam.position.copy(g.pos); ctl.target.copy(g.target); ctl.update(); anim=null; }
    else anim={ t0:performance.now(), p0:cam.position.clone(), q0:ctl.target.clone(), ...g };
    dirty=true; }
  function applyFocus(){
    const f=focus, a=f&&AREAS[f], up=!!(a&&a.y);
    roofs.visible=!f; upstairs.visible=!f||up; annex.visible=!f||up; world.visible=true;
    for(const k of ORDER){ wallG[k].scale.y = f ? (AREAS[k].y===a.y ? .42 : 1) : 1; for(const t of AREAS[k].tables) tableObj[t.id].lab.visible = f===k; }
    if(up) for(const k of ['conf','upper']) areaG[k].visible=true;
    const th=areaG.upper.userData.thatch; th.visible=f!=='upper';
    scene.fog.near=f?90:60; host.classList.toggle('inside',!!f);
  }

  /* ---------- picking: a tap, not a drag ---------- */
  const ray=new T.Raycaster(), m2=new T.Vector2(); let down=null;
  const cast=(e,list)=>{ const r=R.domElement.getBoundingClientRect(); m2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1); ray.setFromCamera(m2,cam); return ray.intersectObjects(list,false)[0]; };
  R.domElement.addEventListener('pointerdown',e=>{ down=e.isPrimary?[e.clientX,e.clientY]:null; anim=null; });
  R.domElement.addEventListener('pointerup',e=>{ if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>9) return; down=null;
    if(focus){ const x=cast(e,hits.filter(m=>m.userData.area===focus)); if(x) on.table(x.object.userData.id); }
    else { const x=cast(e,areaHits); if(x) on.area(x.object.userData.area); } });
  R.domElement.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'&&!e.buttons) R.domElement.style.cursor=cast(e,focus?hits.filter(m=>m.userData.area===focus):areaHits)?'pointer':'grab'; });
  ctl.addEventListener('change',()=>dirty=true);

  /* ---------- loop: draws only when something changed ---------- */
  function draw(){ R.render(scene,cam); if(!focus){ const v=new T.Vector3(); const L=pins.map(p=>{ v.copy(p.v).project(cam); const bw=p.b.offsetWidth/2+3; return {b:p.b,bw,x:Math.min(w-bw,Math.max(bw,(v.x+1)/2*w)),y:Math.max(24,(1-v.y)/2*h)}; }).sort((a,b)=>a.y-b.y);
      for(let i=1;i<L.length;i++) for(let n=0;n<4;n++) for(let j=0;j<i;j++) if(Math.abs(L[i].x-L[j].x)<L[i].bw+L[j].bw&&L[i].y-L[j].y<47) L[i].y=L[j].y+47; // names never cover each other
      for(const p of L) p.b.style.transform=`translate(-50%,-50%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; } }
  let running=false;
  function tick(t){ if(!running) return; requestAnimationFrame(tick);
    if(anim){ const u=Math.min(1,(t-anim.t0)/850), e=u<0?0:u*u*(3-2*u); cam.position.lerpVectors(anim.p0,anim.pos,e); ctl.target.lerpVectors(anim.q0,anim.target,e); dirty=true; if(u>=1) anim=null; }
    ctl.update(); if(dirty){ dirty=false; draw(); } }
  function resize(refit){ const r=host.getBoundingClientRect(); if(r.width<2||r.height<2) return; const nw=r.width,nh=r.height, big=Math.abs(nw/nh-w/h)>.12; w=nw; h=nh; R.setSize(w,h); cam.aspect=w/h; cam.updateProjectionMatrix(); if(refit||big) fly(true); dirty=true; }
  const ro=new ResizeObserver(()=>resize(false)); ro.observe(host);
  applyFocus();

  return {
    start(){ if(running) return; running=true; resize(true); requestAnimationFrame(tick); },
    stop(){ running=false; },
    focus(k){ focus=k; applyFocus(); fly(false); },
    reset(){ fly(false); },
    turn(d){ anim=null; const o=cam.position.clone().sub(ctl.target).applyAxisAngle(new T.Vector3(0,1,0),d); anim={ t0:performance.now(), p0:cam.position.clone(), q0:ctl.target.clone(), pos:ctl.target.clone().add(o), target:ctl.target.clone() }; if(still){ cam.position.copy(anim.pos); anim=null; } dirty=true; },
    zoom(f){ const o=cam.position.clone().sub(ctl.target).multiplyScalar(f); o.setLength(Math.min(70,Math.max(3.5,o.length()))); cam.position.copy(ctl.target).add(o); anim=null; dirty=true; },
    // states: {tableId:'free'|'taken'|'walkin'|'sel'}, chairs: how many are wanted at the chosen tables
    paint(states,chairs){ let left=chairs||0;
      for(const id in tableObj){ const o=tableObj[id], s=states[id]||'free'; o.top.material.color.setHex(C[s]); setLabel(o,s); o.g.position.y=AREAS[o.area].y+(s==='sel'?.02:0);
        o.chairs.forEach(c=>{ const lit=s==='sel'&&left>0; if(lit) left--; c.material.color.setHex(lit?C.on:C.off); c.material.emissive.setHex(lit?0x6a4a20:0); }); }
      dirty=true; },
    draw, cam
  };
}
