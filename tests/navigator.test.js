import test from 'node:test';
import assert from 'node:assert/strict';
import { mountNavigator } from '../src/navigator.js';

function session(pro){
  const elements={};
  const root={addEventListener(type,handler){this["on"+type]=handler},host:{parentElement:{}},querySelector:key=>elements[key]??={scrollIntoView(){}}};
  mountNavigator(root,pro,()=>{},()=>{},()=>root.upgrade=true);
  return {root,elements,go:action=>root.onclick({target:{dataset:{action:String(action)}}}),enter:(key,value)=>root.oninput({target:{dataset:{key},value}})};
}
test('Emergency symptoms stay free and plans check entitlement',async()=>{
  const {root,elements,go,enter}=session(false);
  await go(3);await go('sym7');enter('Seizures','Active');
  assert.match(elements['#alert'].innerHTML,/immediate/);
  await go(5);assert.ok(root.upgrade);assert.doesNotMatch(root.innerHTML,/Agreed actions/);
});
test('All steps, independent symptom and cause, escaped draft, reassessment',async()=>{
  const {root,go,enter,elements}=session(true);
  await go(0);enter('Current concerns','<img src=x>');
  await go(1);enter('Cause • Constipation','Possible contributor');
  await go(2);await go(3);await go('sym8');enter('Constipation','Controlled');
  await go(4);assert.match(elements['#med'].innerHTML,/pharmacist/);
  await go(5);await go(6);
  assert.match(root.innerHTML,/Constipation: Controlled/);
  assert.match(root.innerHTML,/Possible contributor/);
  assert.match(root.innerHTML,/&lt;img/);
  await go('SBAR');assert.match(root.innerHTML,/Situation/);
  await go('Family leaflet');assert.doesNotMatch(root.innerHTML,/Controlled/);
  await go(7);enter('Change since review','Improving');
  assert.match(elements['#alert'].innerHTML,/Reassess/);
});
test('NI fixed cases calculate independently of assessment and clear on second click',async()=>{
  const {root,go,enter}=session(false);
  for(const page of [-1,4]){
    await go(page);
    enter('Medication context','9999');
    assert.match(root.innerHTML,/NI opioid calculations/);
    for(const [i,value] of [30,15,5,2.5,5,10].entries()){
      const target={dataset:{action:'ni'+i},nextElementSibling:{textContent:''}};
      await root.onclick({target});
      assert.ok(target.nextElementSibling.textContent.includes('= '+value+' mg ('));
      assert.ok(!target.nextElementSibling.textContent.includes('9999'));
      await root.onclick({target});
      assert.equal(target.nextElementSibling.textContent,'');
    }
  }
});
