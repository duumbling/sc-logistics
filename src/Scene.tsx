import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Box,Position,dimensions} from './model';
type Props={boxes:Box[];positions:Record<string,Position>;active:string;selected:string;onSelect:(id:string)=>void};
export default function Scene({boxes,positions,active,selected,onSelect}:Props){
 const host=useRef<HTMLDivElement>(null);const callback=useRef(onSelect);callback.current=onSelect;
 const world=useRef<{group:THREE.Group;render:()=>void}|null>(null);
 useEffect(()=>{const el=host.current;if(!el)return;
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{el.textContent='WebGL недоступен. Переключитесь на 2D.';return;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));el.appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#101c27');const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(6,7,9);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.15,0);controls.minDistance=5;controls.maxDistance=18;controls.maxPolarAngle=Math.PI/2.05;controls.enableDamping=false;
 scene.add(new THREE.AmbientLight(0xb5d9ff,1.8));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(4,8,-4);scene.add(light);
 const mesh=(w:number,h:number,d:number,color:string,x:number,y:number,z:number)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));m.position.set(x,y,z);scene.add(m);return m;};
 mesh(2.6,.15,4.8,'#243b4c',0,-.12,0);mesh(2.3,.07,0.65,'#536272',0,-.04,2.38);mesh(.12,.65,4.15,'#40586a',-1.18,.25,0);mesh(.12,.65,4.15,'#40586a',1.18,.25,0);mesh(2.4,.65,.12,'#40586a',0,.25,-2.16);
 for(let y=0;y<4;y++)for(let x=0;x<2;x++)mesh(.96,.025,.96,'#385164',x-.5,0,y-1.5);
 const group=new THREE.Group();scene.add(group);const render=()=>renderer.render(scene,camera);world.current={group,render};
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();};const ro=new ResizeObserver(resize);ro.observe(el);controls.addEventListener('change',render);resize();
 let start=[0,0];const down=(e:PointerEvent)=>{start=[e.clientX,e.clientY];};const up=(e:PointerEvent)=>{if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;const rect=renderer.domElement.getBoundingClientRect();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(group.children,true).find(h=>h.object.userData.id);if(hit)callback.current(hit.object.userData.id);};
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
 return()=>{world.current=null;ro.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointerup',up);scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();};
 },[]);
 useEffect(()=>{const w=world.current;if(!w)return;for(const obj of [...w.group.children]){obj.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});w.group.remove(obj);}
 for(const b of boxes){const p=positions[b.id];if(!p)continue;const [dx,dz]=dimensions(b.size,p.rot);const dim=active!=='all'&&active!==b.order;const color=new THREE.Color(b.color).multiplyScalar(dim?.22:.8);const geometry=new THREE.BoxGeometry(dx-.06,.82,dz-.06);const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.65}));m.position.set(p.x+dx/2-1,.43,p.y+dz/2-2);m.userData.id=b.id;
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:selected===b.id?0xffffff:dim?0x32404a:b.color}));m.add(edges);w.group.add(m);}
 w.render();
 },[boxes,positions,active,selected]);
 return <div className="scene" ref={host}/>;
}
