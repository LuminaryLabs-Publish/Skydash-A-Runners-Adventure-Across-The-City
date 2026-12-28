// Shadow coordinates are measured along the light camera basis.
// Match each axis to its own texel spacing even for an asymmetric frustum.
export function snapOffset(t,span,pixels){
 const spacing=span/pixels
 return Math.round(t/spacing)*spacing-t
}
export const wardSky=[0x49c7ff,0xffaa67,0x66d6fc,0x92aff9,0x40d9c5,0xffb077,0x75ddab,0xdf74a7,0xa18bf6,0x71c9fd]
export const wayfinding={shelter:'#7effdf',resident:'#ceff64',gate:0x45d69f,beacon:0x7bffcf,ink:'#0a1f38'}
export function routeMark(i,d,side,station,exit){
 if(station)return 'gate'
 if(exit==='gap')return 'gap'
 if(d!==side)return null
 return i%3===0?'pennant':'turn'
}
