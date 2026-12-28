// Addresses are immutable district coordinates, never a frame counter.
// These choices only touch render proxies. The lane layout owns all contacts.
const counts={belvedere:8,spandrel:6,cornice:5,spirelet:4,clockwork:4,lantern:8}
export function avenue(node,i,side=1){
 const ward=node%10, row=Math.floor(node/10), mirror=side===1?0:1
 const select=(family,offset=0)=>{
  const n=counts[family]
  const variant=(row+3*i+ward+mirror+offset)%n
  return family+'-'+(ward+10*variant)
 }
 return {
  pavilion:select('belvedere'),
  wall:select('spandrel'),
  beacon:select('spirelet'),
  plant:select('clockwork',2),
  lamp:select('lantern',3),
  crossing:[select('cornice'),select('cornice',2)]
 }
}
