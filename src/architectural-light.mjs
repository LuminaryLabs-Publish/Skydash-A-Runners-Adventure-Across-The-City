// One instanced material. Physical dimensions distinguish glass from the roof.
export function architecture(base){
 const m=base.clone()
 m.uniforms={...base.uniforms}
 m.vertexShader='varying vec3 span;\n'+base.vertexShader.replace('p=instanceMatrix*p;',`p=instanceMatrix*p;
   span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`)
 m.fragmentShader='varying vec3 span;\n'+base.fragmentShader.replace('gl_FragColor=vec4(lit,1.);',`
   vec3 at=cameraPosition-eye;
   float nearDetail=1.-smoothstep(21.,52.,depth);
   float face=1.-abs(facing.y);
   float glass=step(.73,span.y)*step(span.y,2.45)*step(min(span.x,span.z),.104)*face;
   float bevel=1.-smoothstep(.018,.044,min(min(tex.x,1.-tex.x),min(tex.y,1.-tex.y)));
   vec3 ray=reflect(-normalize(eye),normalize(facing));
   float ribbon=smoothstep(.74,.99,sin(ray.y*14.+ray.x*3.75+ray.z*4.));
   vec3 reflection=mix(vec3(.011,.055,.115),vec3(.29,.68,.82),smoothstep(-.3,.9,ray.y));
   lit=mix(lit,mix(lit,reflection,.33)+ribbon*vec3(.08,.15,.18)-bevel*lit*.49,glass*nearDetail);
   float low=1.-smoothstep(-11.5,-5.8,at.y);
   float rail=1.-smoothstep(.09,1.53,abs(mod(at.x+4.6,9.2)-4.6));
   if(low>.95 && span.x>58.){
    float channel=abs(mod(at.x+4.6,9.2)-4.6);
    lit*=mix(1.,.29,(1.-smoothstep(1.,1.16,channel))*step(.28,channel)*smoothstep(.06,.13,fract(at.z*1.6)));
   }
   float pulse=.66+.34*sin(at.z*1.71+at.x*.22);
   lit=lit*(1.-low*.33)+low*(vec3(.27,.014,.002)+rail*vec3(.82,.127,.008)*pulse);
   if(span.y>4. && face>.8){
    vec2 seam=abs(fract(vec2(at.x+at.z,at.y)/vec2(2.94,2.28))-.5);
    lit*=1.-.25*nearDetail*(1.-smoothstep(.005,.036,min(seam.x,seam.y)));
   }
   gl_FragColor=vec4(lit,1.);`)
 return m
}
