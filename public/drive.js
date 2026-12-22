(()=>{const {BoxGeometry,Vector3}=THREE;

const _tempNormal = new Vector3();

function getUv( faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength ) {

	const totArcLength = 2 * Math.PI * radius / 4;

	// length of the planes between the arcs on each axis
	const centerLength = Math.max( sideLength - 2 * radius, 0 );
	const halfArc = Math.PI / 4;

	// Get the vector projected onto the Y plane
	_tempNormal.copy( normal );
	_tempNormal[ projectionAxis ] = 0;
	_tempNormal.normalize();

	// total amount of UV space alloted to a single arc
	const arcUvRatio = 0.5 * totArcLength / ( totArcLength + centerLength );

	// the distance along one arc the point is at
	const arcAngleRatio = 1.0 - ( _tempNormal.angleTo( faceDirVector ) / halfArc );

	if ( Math.sign( _tempNormal[ uvAxis ] ) === 1 ) {

		return arcAngleRatio * arcUvRatio;

	} else {

		// total amount of UV space alloted to the plane between the arcs
		const lenUv = centerLength / ( totArcLength + centerLength );
		return lenUv + arcUvRatio + arcUvRatio * ( 1.0 - arcAngleRatio );

	}

}

class RoundedBoxGeometry extends BoxGeometry {

	constructor( width = 1, height = 1, depth = 1, segments = 2, radius = 0.1 ) {

		// ensure segments is odd so we have a plane connecting the rounded corners
		segments = segments * 2 + 1;

		// ensure radius isn't bigger than shortest side
		radius = Math.min( width / 2, height / 2, depth / 2, radius );

		super( 1, 1, 1, segments, segments, segments );

		// if we just have one segment we're the same as a regular box
		if ( segments === 1 ) return;

		const geometry2 = this.toNonIndexed();

		this.index = null;
		this.attributes.position = geometry2.attributes.position;
		this.attributes.normal = geometry2.attributes.normal;
		this.attributes.uv = geometry2.attributes.uv;

		//

		const position = new Vector3();
		const normal = new Vector3();

		const box = new Vector3( width, height, depth ).divideScalar( 2 ).subScalar( radius );

		const positions = this.attributes.position.array;
		const normals = this.attributes.normal.array;
		const uvs = this.attributes.uv.array;

		const faceTris = positions.length / 6;
		const faceDirVector = new Vector3();
		const halfSegmentSize = 0.5 / segments;

		for ( let i = 0, j = 0; i < positions.length; i += 3, j += 2 ) {

			position.fromArray( positions, i );
			normal.copy( position );
			normal.x -= Math.sign( normal.x ) * halfSegmentSize;
			normal.y -= Math.sign( normal.y ) * halfSegmentSize;
			normal.z -= Math.sign( normal.z ) * halfSegmentSize;
			normal.normalize();

			positions[ i + 0 ] = box.x * Math.sign( position.x ) + normal.x * radius;
			positions[ i + 1 ] = box.y * Math.sign( position.y ) + normal.y * radius;
			positions[ i + 2 ] = box.z * Math.sign( position.z ) + normal.z * radius;

			normals[ i + 0 ] = normal.x;
			normals[ i + 1 ] = normal.y;
			normals[ i + 2 ] = normal.z;

			const side = Math.floor( i / faceTris );

			switch ( side ) {

				case 0: // right

					// generate UVs along Z then Y
					faceDirVector.set( 1, 0, 0 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 1: // left

					// generate UVs along Z then Y
					faceDirVector.set( - 1, 0, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 2: // top

					// generate UVs along X then Z
					faceDirVector.set( 0, 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 3: // bottom

					// generate UVs along X then Z
					faceDirVector.set( 0, - 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 4: // front

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, 1 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

				case 5: // back

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, - 1 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

			}

		}

	}

}

const T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,S=new T.Scene,C=new T.PerspectiveCamera(73,1,.025,230),R=new T.WebGLRenderer({antialias:true});
document.body.append(R.domElement);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
onresize=()=>{R.setPixelRatio(Math.min(1.5,devicePixelRatio));R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};onresize()
const put=(p,m,x=0,y=0,z=0)=>{p.add(m);m.position.set(x,y,z);return m},
group=(p,...a)=>put(p,new T.Group(),...a),mat=(color,roughness=.65,metalness=0,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more}),
mesh=(p,g,m,...a)=>{let o=put(p,new T.Mesh(g,m.isMaterial?m:mat(m)),...a);o.castShadow=o.receiveShadow=true;return o},
box=(p,m,x,y,z,w,h,d,r)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z),
cyl=(p,m,x,y,z,r,h,axis='y',n=32)=>{let o=mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);if(axis=='x')o.rotation.z=pi/2;if(axis=='z')o.rotation.x=pi/2;return o},
ring=(p,m,x,y,z,r,t)=>mesh(p,new T.TorusGeometry(r,t,12,56),m,x,y,z),
bar=(p,m,a,b,r)=>{let d=V(...b).sub(V(...a)),o=cyl(p,m,...V(...a).addScaledVector(d,.5).toArray(),r,d.length());o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o},
texture=(w,h,fn)=>{let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t},
label=(p,s,x,y,z,w,h,ang=0,bg='#182832',fg='white')=>{let map=texture(512,160,c=>{c.fillStyle=bg;c.fillRect(0,0,512,160);c.fillStyle=fg;c.font='bold 112px Arial';c.textAlign='center';c.fillText(s,256,119,482)}),o=mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.7,0,{map}),x,y,z);o.rotation.y=ang;return o};
const dark=mat(0x1b2024),black=mat(0x0d1013),grey=mat(0x394147),steel=mat(0xabb3b5,.35,.48),white=mat(0xf1f1e9,.22,.21),yellow=mat(0xf7a222),glass=mat(0x92bbc7,.13,.3,{transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}),red=mat(0x990c08),lamp=mat(0xd0d8d6,.18,.3),sides=[-1,1];
S.fog=new T.FogExp2(0xe4e1d6,.012)
let sky=mesh(S,new T.SphereGeometry(180,32,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){vec3 n=normalize(v);gl_FragColor=vec4(mix(vec3(.94,.91,.84),vec3(.21,.49,.74),pow(max(n.y,0.),.47))+vec3(.6,.44,.25)*pow(max(0.,dot(n,normalize(vec3(-10.,9.,-8.)))),32.),1.);}' }));sky.castShadow=false
S.add(new T.HemisphereLight(0xddeeff,0xc0ad99,1.85))
let sun=put(S,new T.DirectionalLight(0xffe6bd,3),-10,9,-8);S.add(sun.target);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.1,far:48});sun.shadow.normalBias=.012;sun.shadow.bias=-.00015
let seed=72,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
let road=texture(1024,1024,(c,w,h)=>{let a=c.createImageData(w,h);for(let i=0;i<a.data.length;i+=4){let n=102+rnd()*65;a.data.set([n,n,n-2,255],i)}c.putImageData(a,0,0);for(let i=0;i<500;i++){c.fillStyle='rgba(36,30,27,.04)';c.beginPath();c.arc(rnd()*w,rnd()*w,rnd()*90,0,7);c.fill()}for(let i=0;i<9;i++){c.beginPath();let x=rnd()*w,y=rnd()*w;c.moveTo(x,y);for(let j=0;j<20;j++)c.lineTo(x+=rnd()*25-9,y+=rnd()*20-8);c.strokeStyle='#2226';c.stroke()}})
road.wrapS=road.wrapT=T.RepeatWrapping;road.repeat.set(18,18)
box(S,mat(0xffffff,1,0,{map:road,bumpMap:road,bumpScale:.012}),0,-.08,0,144,.16,144)
for(let i=-6;i<=6;i++){
 let z=i*6;box(S,0xb6b8b5,26,4,z,10,8,6);box(S,0xa53826,20.94,6.85,z,.16,.54,6)
 box(S,dark,20.9,2.4,z,.3,4.8,4.5);for(let j=0;j<16;j++)box(S,0x69757a,20.72,.15+j*.29,z,.08,.28,4.1)
 label(S,String(i+7).padStart(2,'0'),20.8,5.6,z,1.3,.85,-pi/2)
 for(let s of sides){cyl(S,yellow,20,.57,z+s*2.35,.105,1.14);for(let y of [.5,.84])cyl(S,black,20,y,z+s*2.35,.11,.14)}
 box(S,0xe2dac1,14,.004,z+3,12,.006,.105)
 box(S,0x898c88,-26,1.25,z,.3,2.5,6)
 for(let s of sides)box(S,0x949794,i*4,1.25,s*39,4,2.5,.25)
}
const forest=texture(1024,512,c=>{
 function twig(x,y,l,a,n){
 let u=x+Math.sin(a)*l,v=y-Math.cos(a)*l
 c.strokeStyle='#403e32';c.lineWidth=n*n*.3;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 if(n>1){for(let j of sides)twig(u,v,l*(.63+rnd()*.29),a+j*(.18+rnd()*.48),n-1)}
 else for(let j=0;j<52;j++){let r=rnd()*31,t=rnd()*6.28;c.fillStyle=['#454e34','#59623b','#767642','#363f2a','#686c35'][Math.floor(rnd()*5)];c.fillRect(u+r*Math.sin(t),v+r*Math.cos(t),rnd()*9+2,6)}
 }
 for(let i=0;i<14;i++)twig(21+i*76,512,65+rnd()*72,0,7)
})
for(let i=-4;i<=4;i++)for(let j of [-1,1,0]){
 let tree=mesh(S,new T.PlaneGeometry(34,17),mat(0xb8bca7,1,0,{map:forest,side:T.DoubleSide,alphaTest:.55}),j?i*26:-31,7+rnd()*2,j?j*(43+rnd()*4):i*25)
 if(!j)tree.rotation.y=pi/2;tree.castShadow=false
}
for(let i=-4;i<=4;i++){let z=i*8;box(S,0xe1dfd4,-10,.005,z,.13,.008,4);cyl(S,steel,-24,4,z,.09,8);box(S,grey,-23.4,8,z,1.4,.15,.4)}
const car=group(S), wheels=[],doors=[],rear=[],mirrors=[];
box(car,black,0,.61,.45,1.32,.22,5.75)
box(car,grey,0,.83,1.38,2.16,.14,4.28)
box(car,0xe5e5de,0,3.04,1.38,2.18,.09,4.28,.035)
box(car,0xcacbc8,0,1.96,-.73,2.16,2.2,.09)
for(let s of sides){
 box(car,0xdedfdc,1.05*s,1.96,1.38,.08,2.17,4.23)
 for(let y of [.94,2.98])box(car,steel,1.095*s,y,1.38,.035,.09,4.3)
 for(let z of [-.71,3.47])box(car,steel,1.093*s,1.96,z,.045,2.18,.09)
 for(let i=0;i<12;i++)box(car,i%3?yellow:red,1.114*s,.94,-.56+i*.352,.012,.048,.29)
 label(car,'СЕВЕР',s*1.093,2.15,1.35,2.32,.65,s*pi/2,'#203646','#f4f1e8')
 box(car,yellow,s*1.096,1.71,1.35,.01,.09,2.32)
 let d=group(car,1.07*s,0,3.54);rear.push(d)
 box(d,steel,-s*.535,1.96,0,1.067,2.14,.08,.02);box(d,0xe8e6df,-s*.535,1.96,.044,.98,2.04,.018)
 for(let y of [1.13,1.98,2.8]){box(d,steel,-s*.16,y,.07,.32,.06,.03);cyl(d,grey,0,y,.07,.03,.13)}
 cyl(d,steel,-s*.84,1.96,.095,.025,2.1);box(d,dark,-s*.73,1.52,.13,.28,.05,.05,.02)
 box(car,black,s*.76,.69,3.48,.46,.2,.13,.03);box(car,red,s*.71,.69,3.56,.29,.15,.05,.02);box(car,yellow,s*.9,.69,3.56,.09,.15,.05)
 box(car,steel,.74*s,.47,.19,.16,.12,1.56)
 for(let z of [-.5,.83])box(car,grey,.7*s,.6,z,.07,.32,.08)
}
box(car,steel,0,.4,3.53,2,.11,.13);label(car,'М 204 РС 74',0,.67,3.51,.53,.13,0,'white','black')
for(let i=0;i<20;i++)box(car,0x917456,0,.908,-.57+i*.205,2,.016,.202)
for(let x of [-.5,.5])for(let i=0;i<3;i++){box(car,0xb58958,x,1.15+i*.462,-.17,.83,.46,.77,.012);box(car,0xd6b882,x,1.15+i*.462,.219,.1,.46,.006)}
// Cab. Local -Z is forward, dimensions in metres.
box(car,white,0,1.43,-.92,1.98,1.74,.19,.085)
box(car,white,0,2.24,-1.47,1.98,.14,1.24,.068)
box(car,grey,0,.78,-1.59,1.94,.13,1.34)
box(car,white,0,1.045,-2.53,1.91,.54,.67,.1)
box(car,white,0,1.36,-2.41,1.93,.105,.91,.048).rotation.x=-.14
box(car,dark,0,.576,-2.77,1.99,.39,.39,.09)
box(car,white,0,.819,-2.82,1.98,.19,.27,.055)
box(car,black,0,1.126,-2.876,1.15,.42,.1,.047)
for(let i=0;i<5;i++)box(car,steel,0,.97+i*.074,-2.933,1.08,.017,.024)
box(car,black,0,.546,-2.97,1.14,.18,.04,.019)
label(car,'М 204 РС 74',0,.76,-2.974,.52,.13,pi,'white','black')
label(car,'С',0,1.12,-2.95,.139,.14,pi)
box(car,dark,0,1.417,-2.16,1.83,.038,.44,.014)
let win=box(car,glass,0,1.814,-2.191,1.86,.94,.018);win.rotation.x=.446;win.castShadow=false
for(let s of sides){
 let x=.935*s
 bar(car,white,[x,1.36,-2.42],[x,2.23,-1.99],.069)
 bar(car,dark,[x*.94,1.36,-2.39],[x*.94,2.2,-1.98],.039)
 bar(car,black,[.45*s,1.43,-2.416],[.45*s-.64,1.49,-2.39],.014)
 box(car,dark,.775*s,1.116,-2.846,.397,.328,.093,.046)
 for(let j of [.691,.843]){cyl(car,steel,j*s,1.13,-2.907,.077,.035,'z');cyl(car,lamp,j*s,1.13,-2.932,.057,.024,'z')}
 box(car,yellow,.782*s,1.008,-2.907,.32,.034,.025)
 cyl(car,lamp,.79*s,.57,-2.96,.062,.025,'z')
 box(car,dark,x,.61,-1.31,.155,.29,.69,.04)
 box(car,steel,x,.505,-1.31,.19,.04,.67)
 let d=group(car,.97*s,0,-2.22);doors.push(d)
 box(d,white,0,1.12,.592,.105,.538,1.17,.029)
 box(d,white,0,.817,.91,.104,.143,.54,.02)
 box(d,grey,-s*.064,1.112,.59,.056,.44,1.11,.02)
 box(d,black,-s*.118,1.204,.66,.09,.062,.49,.026)
 box(d,steel,-s*.102,1.273,.54,.039,.037,.14)
 box(d,dark,s*.062,1.264,1.012,.045,.056,.206,.019)
 box(d,black,0,1.4,.59,.105,.03,1.16)
 box(d,white,0,1.79,1.145,.097,.8,.075,.025)
 box(d,white,0,2.175,.698,.098,.064,.96,.027)
 box(car,white,x,1.39,-2.292,.12,.17,.22)
 let shape=new T.Shape();shape.moveTo(-.12,1.412);shape.lineTo(1.115,1.412);shape.lineTo(1.115,2.156);shape.lineTo(.227,2.156);shape.closePath()
 let side=mesh(d,new T.ShapeGeometry(shape),glass);side.rotation.y=-pi/2;side.castShadow=false
 bar(d,dark,[0,1.41,-.12],[0,2.16,.22],.028)
 for(let y of [1.46,1.78])bar(d,black,[0,y,.09],[s*.28,y,.08],.023)
 box(d,dark,s*.288,1.65,.074,.23,.47,.105,.048)
 let target=new T.WebGLRenderTarget(192,384)
 let mirror=mesh(d,new T.PlaneGeometry(.193,.414),new T.MeshBasicMaterial({map:target.texture}),s*.288,1.65,.14)
 mirror.rotation.y=-s*.28
 target.texture.repeat.x=-1;target.texture.offset.x=1
 let cam=new T.PerspectiveCamera(67,.5,.06,88);cam.rotation.y=pi+s*.18
 put(d,cam,s*.288,1.65,.15);mirrors.push({target,cam,mirror})
 for(let z of [-2.092,2.02]){
 let f=z<0,a=group(car,s*.858,.39,z),wheel=group(a);wheels.push({wheel,a,f})
 cyl(wheel,black,0,0,0,.367,.258,'x',56)
 for(let u of [-.095,-.031,.031,.095])ring(wheel,dark,u,0,0,.351,.036).rotation.y=pi/2
 cyl(wheel,steel,s*.133,0,0,.234,.034,'x')
 ring(wheel,grey,s*.155,0,0,.202,.014).rotation.y=pi/2
 cyl(wheel,grey,s*.162,0,0,.085,.064,'x')
 for(let j=0;j<8;j++){let t=j*pi/4;for(let r of [.151,.064])cyl(wheel,r>.1?black:steel,s*(r>.1?.154:.201),r*Math.cos(t),r*Math.sin(t),r>.1?.032:.011,.016,'x',8)}
 let arch=mesh(car,new T.TorusGeometry(.441,.054,12,44,pi),f?white:grey,x,.39,z);arch.rotation.y=pi/2
 box(car,black,s*.86,.35,z+.43,.29,.42,.035)
 }
 let seat=group(car,s*.51,0,-1.44)
 box(seat,black,0,.926,0,.53,.2,.48,.058);box(seat,grey,0,1.052,0,.555,.14,.51,.063)
 box(seat,grey,0,1.393,.235,.532,.757,.147,.067).rotation.x=.12
 box(seat,dark,0,1.86,.267,.33,.23,.142,.069)
 for(let j of sides)box(seat,dark,j*.224,1.39,.18,.087,.6,.129,.04).rotation.x=.12
}
box(car,dark,0,1.26,-2.134,1.84,.388,.445,.072)
box(car,black,-.5,1.478,-2.028,.511,.237,.25,.083)
let needles=[]
for(let x of [-.627,-.383]){
 cyl(car,steel,x,1.509,-1.9,.097,.02,'z')
 let map=texture(256,256,c=>{c.fillStyle='#101417';c.fillRect(0,0,256,256);c.translate(128,128);c.fillStyle='white';c.font='bold 18px Arial';c.textAlign='center';for(let j=0;j<=40;j++){let a=2.3+j*.12;c.save();c.rotate(a);c.fillRect(98,0,j%4?9:19,3);c.restore();if(!(j%4))c.fillText(j*(x<-.5?.25:5),80*Math.cos(a),80*Math.sin(a)+6)}})
 mesh(car,new T.CircleGeometry(.09,56),new T.MeshBasicMaterial({map}),x,1.509,-1.88)
 let needle=group(car,x,1.509,-1.875);box(needle,0xff3610,.035,0,0,.086,.004,.003);needles.push(needle)
}
for(let x of [-.836,-.174,.174,.836]){cyl(car,steel,x,1.36,-1.9,.066,.036,'z');cyl(car,black,x,1.36,-1.875,.058,.02,'z');for(let i=-2;i<=2;i++)box(car,grey,x,1.36+.018*i,-1.86,.088,.007,.013)}
box(car,black,0,1.268,-1.91,.235,.35,.095,.03)
label(car,'FM  101.4',0,1.345,-1.86,.197,.085,0,'#102630','#71dbfa')
for(let i of [-1,0,1])cyl(car,steel,i*.071,1.19,-1.85,.029,.035,'z')
bar(car,dark,[0,.82,-1.72],[0,1.17,-1.59],.021);cyl(car,black,0,1.18,-1.59,.046,.071)
for(let x of [-.67,-.51,-.381])box(car,black,x,.901,-1.959,.072,.097,.035).rotation.x=-.3
let steering=group(car,-.505,1.285,-1.795);steering.rotation.x=-.39
bar(car,grey,[-.505,1.285,-1.795],[-.505,1.27,-1.99],.052)
let rim=group(steering);ring(rim,black,0,0,0,.199,.019)
box(rim,dark,0,0,0,.183,.127,.069,.03);box(rim,grey,0,0,0,.39,.048,.03,.013);box(rim,grey,0,-.116,0,.058,.159,.029)
label(rim,'С',0,0,.036,.046,.038)
let beams=[]
for(let s of sides){let l=put(car,new T.SpotLight(0xffefd0,0,36,.48,.56),.77*s,1.14,-3);l.target=group(car,s*2,.1,-14);beams.push(l)}
const person=group(S),jacket=mat(0x243748),jeans=mat(0x354655),skin=mat(0xca8863),body=box(person,jacket,0,1.265,.043,.433,.538,.277,.118),limbs=[]
box(person,black,0,1.057,0,.44,.066,.275,.03)
function segment(m,r){let o=mesh(person,new T.CapsuleGeometry(r,1,6,12),m);return (a,b)=>{let d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=d.length()/(1+r);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}}
for(let s of sides){
 let upper=segment(jacket,.075),lower=segment(jacket,.061),thigh=segment(jeans,.098),calf=segment(jeans,.079)
 let palm=group(person),boot=box(person,black,0,0,0,.146,.142,.294,.048)
 box(palm,skin,0,0,0,.081,.099,.063,.029)
 for(let i=0;i<4;i++)box(palm,skin,-s*.029,i*.021-.032,-.023,.053,.019,.049,.009)
 box(palm,skin,-s*.043,.025,.023,.049,.032,.039,.015)
 limbs.push(t=>{
 let hip=V(s*.116,1.03,0),knee=inside?V(s*.154,.994,-.413):V(s*.124,.572,-.055+t*.149),foot=inside?V(s*.148,.746,-.548):V(s*.132,.081+Math.max(0,Math.sin(phase+pi*(s<0)))*stride*.105,t*.304)
 thigh(hip,knee);calf(knee,foot);boot.position.copy(foot);boot.position.z-=.054
 let shoulder=V(s*.222,1.491,0),elbow=inside?V(s*.277,1.15,-.167):V(s*.289,1.173,-.043-t*.09)
 let hand=inside?V(s*.199,0,.012).applyAxisAngle(V(0,0,1),rim.rotation.z).applyAxisAngle(V(1,0,0),steering.rotation.x).add(V(0,.165,-.472)):V(s*.268,.914,-.175-t*.235)
 upper(shoulder,elbow);lower(elbow,hand);palm.position.copy(hand);palm.rotation.z=inside?rim.rotation.z:0
 })
}
const keys={},walker=V(-4.38,0,-6.32),ui=document.querySelector('footer'),hint=document.querySelector('#use'),speed=document.querySelector('#speed'),canvas=R.domElement
let inside=false,ign=false,lights=false,open=[false,false,false],yaw=-2.51,pitch=-.083,v=0,turn=0,phase=0,stride=0,last=performance.now(),active=false
function near(){
 let p=car.worldToLocal(walker.clone())
 if(Math.abs(p.x)<2.2&&p.z>3.44&&p.z<5.96)return 2
 if(Math.abs(p.x)<3.05&&p.z> -3&&p.z<-.21)return +(p.x>0)
 return -1
}
function reset(){car.position.set(0,0,0);car.rotation.y=0;walker.set(-4.38,0,-6.32);inside=ign=lights=false;open.fill(false);yaw=-2.51;pitch=-.083;turn=v=0}
canvas.onclick=()=>{active=true;canvas.requestPointerLock()?.catch(()=>{})}
onmousemove=e=>{if((document.pointerLockElement||e.buttons)&&Math.abs(e.movementX)+Math.abs(e.movementY)<420){yaw-=e.movementX*.0023;if(inside)yaw=T.MathUtils.clamp(yaw,-2.14,2.14);pitch=T.MathUtils.clamp(pitch-e.movementY*.0023,-1.49,1.25)}}
function stop(){for(let k in keys)keys[k]=false;active=false;v=0}
onblur=stop;document.onpointerlockchange=()=>{if(!document.pointerLockElement)stop();else active=true}
onkeyup=e=>keys[e.code]=false
onkeydown=e=>{
 let k=e.code;keys[k]=true;if(e.repeat)return
 if(k=='KeyR')reset()
 if(!active)return
 let n=inside?0:near()
 if(k=='KeyF'&&n>=0&&!v)open[n]=!open[n]
 if(k=='KeyE'&&!v&&n===0){
 if(inside){walker.copy(car.localToWorld(V(-1.94,0,-1.33)));yaw=car.rotation.y-pi/2;pitch=-.17;inside=false;open[0]=true}
 else{inside=true;open[0]=false;yaw=0;pitch=-.32}
 }
 if(inside&&k=='KeyI')ign=!ign
 if(inside&&k=='KeyL')lights=!lights
}
const key=k=>+!!keys[k],clamp=T.MathUtils.clamp
function frame(now){
 let dt=Math.min(.07,(now-last)/1000);last=now
 let go=key('KeyW')-key('KeyS'),lr=key('KeyD')-key('KeyA')
 let n=near()
 if(!inside){
 let step=V(lr,0,-go).normalize().applyAxisAngle(V(0,1,0),yaw).multiplyScalar(active?dt*(keys.ShiftLeft?4.6:2.1):0)
 stride=T.MathUtils.damp(stride,+!!step.length(),10,dt);phase+=step.length()*5
 for(let k of ['x','z']){
 let p=walker.clone();p[k]+=step[k];let local=car.worldToLocal(p.clone())
 if(!(Math.abs(local.x)<1.29&&local.z> -3.2&&local.z<3.86)&&p.x> -23.6&&p.x<19.45&&Math.abs(p.z)<38.6)walker.copy(p)
 }
 person.position.copy(walker);person.position.y=stride*.033*Math.sin(phase*2);person.rotation.y=yaw
 }else{
 turn=T.MathUtils.damp(turn,-lr*.52,6,dt)
 let brake=keys.Space||open.some(Boolean)||!active
 if(ign&&!brake&&go)v=clamp(v+dt*go*(go*v<0?8:3.3),-4,10)
 else v=Math.sign(v)*Math.max(0,Math.abs(v)-dt*(brake?10:1.55))
 let pos=car.position.clone(),a=car.rotation.y
 car.translateZ(2.02);car.rotation.y+=v*dt*Math.tan(turn)/4.11;car.translateZ(-2.02-v*dt)
 for(let x of [-1.4,1.4])for(let z of [-3.1,3.8]){let p=car.localToWorld(V(x,0,z));if(p.x< -23.5||p.x>19.4||Math.abs(p.z)>38.5){v=0;car.position.copy(pos);car.rotation.y=a}}
 person.position.copy(car.localToWorld(V(-.505,.12,-1.323)));person.rotation.y=car.rotation.y
 }
 wheels.forEach(({wheel,a,f})=>{wheel.rotation.x-=v*dt/.39;if(f)a.rotation.y=turn})
 for(let i=0;i<2;i++){doors[i].rotation.y=T.MathUtils.damp(doors[i].rotation.y,sides[i]*1.14*open[i],8,dt);rear[i].rotation.y=T.MathUtils.damp(rear[i].rotation.y,-sides[i]*1.69*open[2],8,dt);beams[i].intensity=lights?145:0}
 lamp.emissive.setHex(lights?0xffefcf:0);red.emissive.setHex(keys.Space?0xff1100:0)
 needles[0].rotation.z=-2.3-(ign?.4+Math.abs(v)*.13:0);needles[1].rotation.z=-2.3-Math.abs(v)*.0864
 rim.rotation.z=turn*1.35;limbs.forEach((f,i)=>f(sides[i]*stride*Math.cos(phase)))
 C.position.copy(person.localToWorld(inside?V(0,1.635,-.037):V(0,1.72,-.132)))
 C.rotation.set(pitch,yaw+(inside?car.rotation.y:0),0,'YXZ')
 sky.position.copy(C.position);sun.target.position.copy(car.position);sun.position.copy(car.position).add(V(-10,9,-8))
 speed.innerHTML=inside?'<b>'+Math.round(Math.abs(v)*3.6)+'</b> км/ч · '+(ign?'Двигатель запущен':'Зажигание выкл.'):''
 hint.innerHTML=!active?'<b>Кликните по сцене</b> для управления':inside?(open.some(Boolean)?'Закройте двери перед поездкой':!ign?'<b>I</b> &nbsp; Запустить двигатель':''):n<0?'':(n===0?'<b>E</b> Сесть за руль　':'')+'<b>F</b> '+(open[n]?'Закрыть ':'Открыть ')+(n==2?'кузов':'дверь')
 ui.style.bottom=inside?'auto':'25px';ui.style.top=inside?'65px':'auto';ui.style.fontSize=inside?'12px':'14px';hint.style.bottom=inside?'auto':'86px';hint.style.top=inside?'116px':'auto'
 ui.innerHTML=inside?'<kbd>WASD</kbd> Ехать <kbd>Пробел</kbd> Тормоз <kbd>I</kbd> Мотор <kbd>L</kbd> Фары <kbd>F</kbd> Дверь <kbd>E</kbd> Выйти':'<kbd>WASD</kbd> Идти <kbd>Shift</kbd> Бег <kbd>Мышь</kbd> Осмотр <kbd>E</kbd> Сесть <kbd>F</kbd> Двери <kbd>R</kbd> Сброс'
 if(inside){
 R.shadowMap.autoUpdate=false
 for(let {target,cam} of mirrors){R.setRenderTarget(target);R.render(S,cam)}
 R.setRenderTarget(null);R.shadowMap.autoUpdate=true
 }
 R.render(S,C);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})()
