// Shadow coordinates are measured along the light camera basis.
// Match each axis to its own texel spacing even for an asymmetric frustum.
export function snapOffset(t,span,pixels){
 const spacing=span/pixels
 return Math.round(t/spacing)*spacing-t
}
export const wardSky=[0x49c7ff,0xffaa67,0x66d6fc,0x92aff9,0x40d9c5,0xffb077,0x75ddab,0xdf74a7,0xa18bf6,0x71c9fd]
export const wayfinding={shelter:'#7effdf',resident:'#ceff64',gate:0x26ce80,beacon:0x83ffc6,ink:'#0a1f38'}
export function routeMark(i,d,side,station,exit){
 if(station)return 'gate'
 if(exit==='gap')return 'gap'
 if(d!==side)return null
 return i%3===0?'pennant':'turn'
}

// Translate only the paint channel of a known gameplay object. Keep characters,
// secondary metal, white symbols and district architecture intact.
export const routeInk=Object.freeze({
 player:0xd6ff43,route:0x20cee3,shelter:0x3de093,vault:0x2086be,
 jump:0xff4235,slide:0xa05aff,moving:0xff8226,rescue:0xffc533
})
export function cueFor(id,slot){
 const family=id.split('-')[0]
 if(family==='arrow')return 'route'
 if(family==='marker'&&slot==='ffca32')return 'rescue'
 if(family==='hurdle'&&slot==='ff5635')return 'jump'
 if(family==='slide'&&slot==='7c45df')return 'slide'
 if(family==='vault'&&slot==='1589a3')return 'vault'
 if(family==='sweeper'&&slot==='ff5635')return 'moving'
 if(family==='shuttle'&&!['19223d','677b96','fff5d8','ffffff','16ccda'].includes(slot))return 'moving'
 if(family==='gate'&&slot==='b3ff45')return 'shelter'
 if(/^(terrace|landing|bridge|ramp)$/.test(family)&&/^(ff4829|04cbaa|ffb727|fff5d8|16ccda|14b8c2|23b9bb|ff923a|9972ff|ffca32)$/.test(slot))return 'route'
 if(family==='links'&&slot==='ffbd2b')return 'route'
 return null
}
