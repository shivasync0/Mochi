import {turnPrep,impact} from "./generated/engine/gait.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {readModel,release} from "./generated/pets/loader.ts";
import {Vector3} from "three";

async function model(){
 const b=readFileSync("generated/characters/mochi/model.glb");
 return readModel(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
}

test("a glance leads with eyes, then head, then chest",async()=>{
 const pet=await model();
 const part=id=>pet.root.getObjectByName(id);
 const frame=(i)=>{
   pet.update(i/60,1/60);pet.follow(i/60,1/60,1,0,"idle",0);
   return [part("Eye_L").position.x/.03,part("Head").rotation.y/.217,part("Chest").rotation.y/.081]
 };
 const first=frame(1);
 assert.ok(first[0]>.08&&first[1]<.02&&first[2]<.002);
 for(let i=2;i<16;i++)frame(i);
 const next=frame(16);
 assert.ok(next[0]>next[1] && next[1]>next[2] && next[2]>0);
 release(pet);
});

test("breathing continues in a held sit and a paused walk keeps the paws still",async()=>{
 const pet=await model();
 const part=id=>pet.root.getObjectByName(id);
 pet.play("sit");
 const heights=[];
 for(let i=1;i<=240;i++){
  pet.update(i/30,1/30);pet.follow(i/30,1/30,0,0,"sit",0);
  if(i>90)heights.push(part("Chest").scale.y);
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)>.032);
 pet.play("walk");
 const contacts=["Paw_L","Paw_R","Foot_L","Foot_R"].map(part);
 let start;
 for(let i=0;i<120;i++){
   pet.update(8,1/30);pet.follow(8,1/30,.4,.27,"walk",0);
   const current=contacts.map(b=>b.getWorldPosition(new Vector3()));
   if(i===12)start=current;
   if(i>12)current.forEach((p,j)=>assert.ok(p.distanceTo(start[j])<1e-6));
 }
 release(pet);
});


test("a directional glance and weight shift precede a turn and impact is bounded",()=>{
 for(const side of [-1,1]){
   assert.equal(turnPrep(.04,side).gaze,side);
   assert.equal(turnPrep(.18,side).turn,false);
   assert.equal(turnPrep(.18,side).load,side);
   assert.equal(turnPrep(.2,side).turn,true);
   assert.ok(Math.abs(turnPrep(.5,side).load)<.001);
 }
 assert.ok(impact(80)<impact(800));
 assert.equal(impact(1200),impact(3000));
});
