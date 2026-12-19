import { T, TAU, V } from './core.js'
import { randomStream } from './surfaces.js'

// Feed the same two-sided, wind-animated mesh as the flowering shrubs.
// A separate seed keeps additions to a garden from reshuffling the street.
export function gardens(tri, trunks) {
  const rand = randomStream(71914)
  const petals = [0xfff5d7, 0xff9373, 0xffcd52, 0xffb2a2]
  function rosette(x, z, scale, tone) {
    const phase = rand(0, TAU)
    const base = new T.Color(0x22613e)
    const tip = new T.Color(tone)
    for (let leaf=0; leaf<10; leaf++) {
      const a=phase+leaf*2.4, u=Math.cos(a), v=Math.sin(a)
      const length=scale*rand(.24,.39)*(1-leaf*.056)
      const lift=scale*(.19+leaf*.022)*rand(.86,1.2)
      const width=scale*rand(.044,.082)
      const curl=rand(-.09,.09)*scale
      const at=(t,side)=>{
        const r=length*t, w=width*Math.sin(t*Math.PI)
        const b=curl*t*t+side*w
        const h=lift*(1.62*t-.93*t*t)-Math.abs(side)*w*.35-.01
        return [x+u*r-v*b,h,z+v*r+u*b]
      }
      for(const side of [-1,1]) {
        const n=[-side*v*.38-u*.29,.88,side*u*.38-v*.29]
        let p=at(0,0), q=p
        for(let j=1;j<=4;j++){
          const r=at(j/4,0), b=at(j/4,side)
          const color=base.clone().lerp(tip,j*.216).multiplyScalar(side>0?1:.85)
          if(j>1)tri(p,side>0?q:r,side>0?r:q,color,n)
          if(j<4)tri(q,side>0?b:r,side>0?r:b,color,n)
          p=r
          q=b
        }
      }
    }
  }
  function flower(x,z,h,size,color) {
    const a=rand(0,TAU)
    const n=V(Math.sin(a)*.65,.76,Math.cos(a)*.65).normalize()
    const u=V(Math.cos(a),0,-Math.sin(a)), v=V().crossVectors(n,u)
    const head=V(x+n.x*.08,h,z+n.z*.08)
    const from=V(x,.04,z)
    const offset=u.clone().multiplyScalar(.006)
    const corner=(p,k)=>p.clone().addScaledVector(offset,k).toArray()
    tri(corner(from,1),corner(from,-1),corner(head,1),0x478736,[0,1,0])
    tri(corner(from,-1),corner(head,-1),corner(head,1),0x539446,[0,1,0])
    const ring=(angle,r,y)=>head.clone().addScaledVector(u,Math.cos(angle)*size*r)
      .addScaledVector(v,Math.sin(angle)*size*r).addScaledVector(n,y*size).toArray()
    const normal=n.toArray()
    for(let j=0;j<6;j++){
      const angle=a+j*TAU/6
      const left=ring(angle-.49,.64,.22), right=ring(angle+.49,.64,.22)
      const tip=ring(angle,1,.3)
      tri(head.toArray(),left,right,color,normal)
      tri(left,tip,right,color,normal)
      tri(ring(0,0,.31),ring(angle,.33,.14),ring(angle+TAU/6,.33,.14),0xffac23,normal)
    }
  }
  function bed(x,z,r,shade,flowers) {
    for(let i=0;i<6;i++){
      const a=i*2.4, d=r*Math.sqrt(i)*.33
      const px=x+Math.cos(a)*d, pz=z+Math.sin(a)*d
      rosette(px,pz,r*rand(.7,1.17),shade)
      if(flowers!==undefined && i%2===0)
        for(let j=0;j<3;j++)flower(px+rand(-.13,.13),pz+rand(-.13,.13),r*rand(.32,.56),r*rand(.044,.072),flowers)
    }
  }
  for(const [x,z,k] of trunks){
    if(z>51 || (x>0 && z>0 && z<15))continue
    const side=Math.sign(x)
    // Leave part of the root flare exposed and the mailbox side open.
    const scale=Math.min(.94,.75*k)
    bed(x+side*.54,z+.47,scale,0x88bc50,z<0?0xfff5d7:undefined)
    if(z<0 || z>21)bed(x-side*.37,z-.59,scale*.8,0x6eae53)
  }
  for(const side of [-1,1]){
    for(let i=1;i<=2;i++){
      const drive=9.35+i*15.5+(side<0?1.45:0)
      const hue=petals[(i+(side<0?2:0))%4]
      bed(side*11.6,drive+5.45,.9,0x8abe56,hue)
      bed(side*11.2,drive+6.52,.68,0x69ae57)
      bed(side*14.17,drive-4.16,.87,0x81c352,petals[(i+1)%4])
    }
  }
  // Small drifts at the wooded ends of the pile. Keep the intake lane clear.
  for(const [x,z,r,c] of [[-13.9,-6.1,.98,1],[-15.4,-6.5,.75,0],[-10.4,-4.7,.71,2],
      [13.6,-5.24,.9,0],[14.65,-5.78,.66,2],[17,-6.52,.87,1],[18.23,-6.66,.89,0]]){
    bed(x,z,r,0x9bcf54,petals[c])
  }
}
