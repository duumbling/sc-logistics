import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Box,Position,dimensions,height} from './model';
import {Ship,zoneId,level} from './fleet';
type Props={ship:Ship;zone:string;boxes:Box[];positions:Record<string,Position>;active:string;selected:string;onSelect:(id:string)=>void};
export default function Scene({ship,zone,boxes,positions,active,selected,onSelect}:Props){
 const host=useRef<HTMLDivElement>(null),callback=useRef(onSelect);callback.current=onSelect;
 const world=useRef<{group:THREE.Group;render:()=>void;origins:Map<string,THREE.Vector3>}|null>(null);
 useEffect(()=>{const el=host.current;if(!el)return;
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{el.textContent='WebGL недоступен. Переключитесь на 2D.';return;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#101c27');const camera=new THREE.PerspectiveCamera(42,1,.1,1000);
 const controls=new OrbitControls(camera,renderer.domElement);controls.minDistance=2;controls.maxDistance=200;controls.maxPolarAngle=Math.PI/2.01;
 scene.add(new THREE.AmbientLight(0xb5d9ff,1.8));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,8,-4);scene.add(light);
 const mesh=(w:number,h:number,d:number,color:string,x:number,y:number,z:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));m.position.set(x,y,z);scene.add(m);return m;};
 // Separate logical zones shown side by side in rows. Not an extracted ship mesh.
 const origins=new Map<string,THREE.Vector3>();const grids=zone==='all'?ship.zones:ship.zones.filter(g=>g.id===zone);
 const columns=grids.length>4?3:grids.length>1?2:1,slotW=Math.max(...grids.map(g=>g.width))+2,slotD=Math.max(...grids.map(g=>g.length))+2;
 grids.forEach((g,i)=>{const ox=(i%columns-(columns-1)/2)*slotW,oz=(Math.floor(i/columns)-(Math.ceil(grids.length/columns)-1)/2)*slotD;origins.set(g.id,new THREE.Vector3(ox-g.width/2,0,oz-g.length/2));
 mesh(g.width+.35,.12,g.length+.35,'#273b4d',ox,-.12,oz);mesh(g.width,.08,.48,'#89734b',ox,-.07,oz+g.length/2+.24);
 for(let y=0;y<g.length;y++)for(let x=0;x<g.width;x++)mesh(.95,.025,.95,'#385164',ox-g.width/2+x+.5,0,oz-g.length/2+y+.5);
 const wire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(g.width,g.height,g.length)),new THREE.LineBasicMaterial({color:'#4b748d',transparent:true,opacity:.65}));wire.position.set(ox,g.height/2,oz);scene.add(wire);
 });
 const extent=Math.max(slotW*columns,slotD*Math.ceil(grids.length/columns),5);camera.position.set(extent*.82,extent*.85,extent*1.05);controls.target.set(0,.5,0);controls.update();
 const group=new THREE.Group();scene.add(group);const render=()=>renderer.render(scene,camera);world.current={group,render,origins};
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();};const ro=new ResizeObserver(resize);ro.observe(el);controls.addEventListener('change',render);resize();
 let start=[0,0];const down=(e:PointerEvent)=>{start=[e.clientX,e.clientY];};const up=(e:PointerEvent)=>{if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;const rect=renderer.domElement.getBoundingClientRect();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(group.children,true).find(h=>h.object.userData.id);if(hit)callback.current(hit.object.userData.id);};
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
 return()=>{world.current=null;ro.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointerup',up);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();};
 },[ship,zone]);
 useEffect(()=>{const w=world.current;if(!w)return;for(const obj of [...w.group.children]){obj.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});w.group.remove(obj);}
 for(const b of boxes){const p=positions[b.id];if(!p)continue;const origin=w.origins.get(zoneId(p,ship));if(!origin)continue;const [dx,dz]=dimensions(b.size,p.rot),h=height(b.size);const dim=active!=='all'&&active!==b.order;const color=new THREE.Color(b.color).multiplyScalar(dim?.22:.8);const geometry=new THREE.BoxGeometry(dx-.06,h-.08,dz-.06);const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.65}));m.position.set(origin.x+p.x+dx/2,level(p)+h/2,origin.z+p.y+dz/2);m.userData.id=b.id;
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:selected===b.id?0xffffff:dim?0x32404a:b.color}));m.add(edges);w.group.add(m);}
 w.render();
 },[ship,zone,boxes,positions,active,selected]);
 return <div className="scene" ref={host}/>;
}
