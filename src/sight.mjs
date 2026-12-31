import {Lens} from './profiles.mjs'
// Signed separation over the shared interval of two affine lines. A tower
// outside the eye-to-runner corridor retains every floor, even behind the player.
export function cutDepth(p,z,eye,runnerX){
 if(!eye)return z
 const start=-eye.z,lo=Math.max(start,p.z-p.d*.5),hi=Math.min(z,p.z+p.d*.5)
 if(lo>hi||z<=start)return start-1
 const dx=(runnerX-eye.x)/(z-start)-p.slope
 const a=eye.x-p.x-(start-p.z)*p.slope+dx*(lo-start),b=a+dx*(hi-lo)
 const gap=(a*b<=0?0:Math.min(Math.abs(a),Math.abs(b)))-p.w*.5
 const u=Math.max(0,Math.min(1,(gap-Lens.edgeMargin)/Lens.feather))
 return z-(z-start+1)*u*u*(3-2*u)
}
