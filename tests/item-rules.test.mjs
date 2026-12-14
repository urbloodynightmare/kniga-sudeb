import test from 'node:test';
import assert from 'node:assert/strict';
import {itemAbilityScore,consumeScroll} from '../app/item-rules.js';
const bonus=(amount,cap)=>({effects:{ability:'str',abilityBonus:amount,abilityCap:cap}});
test('item caps limit the increase without lowering a score already above the cap',()=>{
 assert.equal(itemAbilityScore(19,[bonus(2,20)],'str'),20);
 assert.equal(itemAbilityScore(22,[bonus(2,20)],'str'),22);
 assert.equal(itemAbilityScore(19,[bonus(2)],'str'),21);
 assert.equal(itemAbilityScore(29,[bonus(2)],'str'),30);
 assert.equal(itemAbilityScore(19,[bonus(2,20)],'dex'),19);
});
test('limited and unrestricted item bonuses stack independently of inventory ordering',()=>{
 const a=bonus(2,20),b=bonus(2);
 assert.equal(itemAbilityScore(19,[a,b],'str'),22);
 assert.equal(itemAbilityScore(19,[b,a],'str'),22);
});
test('scroll consumes a single item, preserves spell slots and disappears at zero',()=>{
 const c={spent:{slot:1}},item={id:'scroll',itemType:'scroll',qty:2,imbuedSpells:[{id:'shield'}]};
 assert.equal(consumeScroll(c,item),true);
 assert.equal(c.itemOverrides.scroll.qty,1);
 assert.deepEqual(c.spent,{slot:1});
 const remaining={...item,...c.itemOverrides.scroll};
 assert.equal(consumeScroll(c,remaining),true);
 assert.equal(c.itemOverrides.scroll.removed,true);
 assert.equal(consumeScroll(c,{...item,...c.itemOverrides.scroll}),false);
 assert.equal(consumeScroll(c,{...item,imbuedSpells:[]}),false);
});
