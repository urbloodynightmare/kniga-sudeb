export function itemAbilityScore(base,items,ability){
 const effects=items.map(x=>x.effects||{}).filter(x=>x.ability===ability);
 const limited=effects.filter(x=>Number(x.abilityCap)>0).sort((a,b)=>a.abilityCap-b.abilityCap);
 const unlimited=effects.filter(x=>!(Number(x.abilityCap)>0));
 let score=base;
 for(const fx of [...limited,...unlimited]){
  const bonus=Number(fx.abilityBonus)||0,cap=Number(fx.abilityCap)||30;
  score=bonus>0?Math.max(score,Math.min(cap,score+bonus)):score+bonus;
 }
 return Math.max(1,Math.min(30,score));
}
export function consumeScroll(character,item){
 if(item.itemType!=='scroll'||item.removed||!Number.isInteger(Number(item.qty))||Number(item.qty)<1||!item.imbuedSpells?.[0]?.id)return false;
 character.itemOverrides??={};
 const qty=Number(item.qty)-1;
 character.itemOverrides[item.id]={...(character.itemOverrides[item.id]||{}),qty,removed:qty===0};
 return true;
}
