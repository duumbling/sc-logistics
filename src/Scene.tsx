import {matchesCargo} from './operations';
import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {HULLS} from './hulls';
import {hullLayout} from './hullLayout';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Box,Position,dimensions,height} from './model';
import {Ship,zoneId,level} from './fleet';
type Props={ship:Ship;zone:string;showHull:boolean;boxes:Box[];positions:Record<string,Position>;active:string;selected:string;onSelect:(id:string)=>void};
export default function Scene({ship,zone,showHull,boxes,positions,active,selected,onSelect}:Props){
 const host=useRef<HTMLDivElement>(null),callback=useRef(onSelect);callback.current=onSelect;
 const world=useRef<{group:THREE.Group;render:()=>void;origins:Map<string,THREE.Vector3>;hull:THREE.Group;zoneGroups:Map<string,THREE.Group>}|null>(null);
 useEffect(()=>{const el=host.current;if(!el)return;
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{el.textContent='WebGL недоступен. Переключитесь на 2D.';return;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#101c27');const camera=new THREE.PerspectiveCamera(42,1,.1,1000);
 const controls=new OrbitControls(camera,renderer.domElement);controls.minDistance=2;controls.maxDistance=200;controls.maxPolarAngle=Math.PI/2.01;
 scene.add(new THREE.AmbientLight(0xb5d9ff,1.8));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,8,-4);scene.add(light);
 const mesh=(parent:THREE.Group,w:number,h:number,d:number,color:string,x:number,y:number,z:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));m.position.set(x,y,z);parent.add(m);return m;};
 // The hull is a stylized cutaway generated from our original SVG outline.
 const layout=hullLayout(ship),hull=HULLS[ship.id],shell=new THREE.Group();
 const s=layout.scale,top=layout.height+.45,depth=layout.height+.8;
 const svg=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="'+hull.outline+'"/></svg>');
 for(const path of svg.paths)for(const shape of SVGLoader.createShapes(path)){
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:depth/s,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:2,bevelThickness:Math.min(2,.25/s),curveSegments:12});
  geometry.translate(-120,-160,0);geometry.scale(s,s,s);geometry.rotateX(Math.PI/2);geometry.translate(0,top,0);
  const surface=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#6e9dbb',transparent:true,opacity:.13,depthWrite:false,side:THREE.FrontSide,roughness:.7}));
  surface.renderOrder=10;shell.add(surface);
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(geometry,38),new THREE.LineBasicMaterial({color:'#8fc6e5',transparent:true,opacity:.40,depthWrite:false}));
  outline.renderOrder=11;shell.add(outline);
 }
 // Trace major panel seams on the top surface, with the same coordinate system.
 for(const d of hull.panels){const paths=new SVGLoader().parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="'+d+'"/></svg>').paths;
  for(const path of paths)for(const sub of path.subPaths){const pts=sub.getPoints(14).map(p=>new THREE.Vector3((p.x-120)*s,top+.015,(p.y-160)*s));if(pts.length<2)continue;
   const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#749bb2',transparent:true,opacity:.28,depthWrite:false}));line.renderOrder=12;shell.add(line);
  }
 }
 scene.add(shell);
 const origins=new Map<string,THREE.Vector3>();const zoneGroups=new Map<string,THREE.Group>();
 ship.zones.forEach(g=>{const bay=new THREE.Group();zoneGroups.set(g.id,bay);scene.add(bay);const o=layout.origins[g.id],ox=o.x+g.width/2,oz=o.z+g.length/2;origins.set(g.id,new THREE.Vector3(o.x,0,o.z));
 mesh(bay,g.width+.16,.12,g.length+.16,'#273b4d',ox,-.12,oz);mesh(bay,g.width,.08,.23,'#89734b',ox,-.07,oz+g.length/2+.11);
 for(let y=0;y<g.length;y++)for(let x=0;x<g.width;x++)mesh(bay,.95,.025,.95,'#385164',o.x+x+.5,0,o.z+y+.5);
 const wire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(g.width,g.height,g.length)),new THREE.LineBasicMaterial({color:'#4b748d',transparent:true,opacity:.65}));wire.position.set(ox,g.height/2,oz);bay.add(wire);
 });
 // Fit the whole ship once. Zone selection only changes visibility, never the camera.
 const center=new THREE.Vector3(0,layout.height/2,0);
 const radius=Math.hypot(layout.width,layout.length,layout.height)/2;
 const angle=new THREE.Vector3(.82,.85,1.05).normalize();
 controls.target.copy(center);controls.maxDistance=Math.max(200,radius*10);
 const fitCamera=()=>{const halfV=THREE.MathUtils.degToRad(camera.fov/2),halfH=Math.atan(Math.tan(halfV)*camera.aspect),distance=radius/Math.sin(Math.min(halfV,halfH))*1.12;camera.position.copy(center).addScaledVector(angle,distance);controls.update();};
 const group=new THREE.Group();scene.add(group);const render=()=>renderer.render(scene,camera);world.current={group,render,origins,hull:shell,zoneGroups};
 let first=true;const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(first){first=false;fitCamera();}render();};const ro=new ResizeObserver(resize);ro.observe(el);controls.addEventListener('change',render);resize();
 let start=[0,0];const down=(e:PointerEvent)=>{start=[e.clientX,e.clientY];};const up=(e:PointerEvent)=>{if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;const rect=renderer.domElement.getBoundingClientRect();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(group.children,true).find(h=>h.object.userData.id);if(hit)callback.current(hit.object.userData.id);};
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
 return()=>{world.current=null;ro.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointerup',up);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();};
 },[ship]);
 useEffect(()=>{const w=world.current;if(!w)return;w.hull.visible=showHull;for(const [id,bay] of w.zoneGroups)bay.visible=zone==='all'||zone===id;w.render();},[ship,zone,showHull]);
 useEffect(()=>{const w=world.current;if(!w)return;for(const obj of [...w.group.children]){obj.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});w.group.remove(obj);}
 for(const b of boxes){const p=positions[b.id];if(!p)continue;const id=zoneId(p,ship);if(zone!=='all'&&zone!==id)continue;const origin=w.origins.get(id);if(!origin)continue;const [dx,dz]=dimensions(b.size,p.rot),h=height(b.size);const dim=!matchesCargo(b,active);const color=new THREE.Color(b.color).multiplyScalar(dim?.22:.8);const geometry=new THREE.BoxGeometry(dx-.06,h-.08,dz-.06);const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.65}));m.position.set(origin.x+p.x+dx/2,level(p)+h/2,origin.z+p.y+dz/2);m.userData.id=b.id;
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:selected===b.id?0xffffff:dim?0x32404a:b.color}));m.add(edges);w.group.add(m);}
 w.render();
 },[ship,zone,boxes,positions,active,selected]);
 return <div className="scene" ref={host}/>;
}
