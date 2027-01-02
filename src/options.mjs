import {labels} from './quality.mjs'
import {freshSave} from './rules.mjs'
export const defaults={up:'KeyW',left:'KeyA',down:'KeyS',right:'KeyD',jump:'Space',slide:'KeyC',act:'KeyE'}
export const commandNames={up:'Forward',left:'Left',down:'Back',right:'Right',jump:'Jump / kick',slide:'Slide',act:'Ability'}
export const keyName=k=>k.replace(/^Key|^Digit/,'').replace('ShiftLeft','Left Shift')
export function keymap(save){
 const chosen={...defaults,...save.bindings}
 if(new Set(Object.values(chosen)).size<7)return {...defaults}
 return chosen
}
export function resetOptions(save){
 const clean=freshSave()
 for(const k of ['shadows','reduced','volume','music','ambience','sound','spatial','menuFx','distance','contrast','detail','scale','hud','swap','buttons','particles','arrival','circuit','bindings'])save[k]=clean[k]
}
export function makeOptions(save,tab,listen){
 const nav=['Video','Audio','Controls','Access'].map((t,i)=>'<button class="tab" aria-pressed="'+(i===tab)+'" data-action="tab'+i+'">'+t+'</button>').join('')
 const toggle=(id,name)=>'<button class="option" data-action="'+id+'" aria-pressed="'+save[id]+'">'+name+'<span>'+(save[id]?'On':'Off')+'</span></button>'
 const slider=(id,name,min,max,step)=>'<label class="option">'+name+'<input type="range" aria-label="'+name+'" data-value="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+save[id]+'"><output>'+save[id]+'%</output></label>'
 const action=(id,name,value)=>'<button class="option" data-action="'+id+'">'+name+'<span>'+value+'</span></button>'
 const keys=keymap(save)
 let page=''
 if(tab===0)page=action('detail','Graphics',labels[save.detail])+slider('scale','Resolution',60,100,5)+slider('distance','Camera distance',85,125,5)+toggle('shadows','Dynamic shadows')+toggle('particles','Trails & particles')+(document.fullscreenEnabled?action('fullscreen','Fullscreen',document.fullscreenElement?'Exit':'Enter'):'')+'<p>Auto adapts detail and resolution during play. High keeps a fixed resolution.</p>'
 if(tab===1)page=toggle('sound','Game audio')+slider('volume','Effects',0,100,5)+slider('music','Music',0,100,1)+slider('ambience','Ambience',0,100,1)+toggle('spatial','Stereo panning')+toggle('menuFx','Menu sounds')+action('testSound','Preview effects','Test　›')+'<p id="audioState" aria-live="polite">Stereo panning follows your position on the roof.</p>'
 if(tab===2)page='<p id="listen" aria-live="polite">'+(listen?'Press a letter, number, Space or left Shift. Escape cancels.':'Choose an action to rebind. Arrow keys and P stay available.')+'</p><div class="keygrid">'+Object.entries(keys).map(([k,v])=>action('bind-'+k,commandNames[k],listen===k?'Press…':keyName(v))).join('')+action('keyReset','Keys','Reset')+'</div>'+action('buttons','Touch controls',['Auto','Always','Hidden'][save.buttons])+toggle('swap','Left-handed touch layout')
 if(tab===3)page=toggle('reduced','Reduced motion')+toggle('contrast','High contrast')+toggle('arrival','Animated entrance')+toggle('circuit','10 km circuit · new runs')+slider('hud','HUD size',85,125,5)+'<p>Reduced motion skips the entrance and limits camera banking, zoom and particles. Touch controls stay available on narrow screens in Auto mode.</p>'
 return '<h2>Settings</h2><nav class="tabs" aria-label="Settings sections">'+nav+'</nav><div class="options">'+page+'</div>'
}
