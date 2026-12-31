import test from "node:test";
import assert from "node:assert/strict";
import {validBasket,codes,names,commitment} from "../src/lib/store.ts";
test("Store quantity and catalog validation",()=>{
 for(const items of [null,[],{},{other:1},{mug:0},{mug:-1},{mug:"1"},{tote:1.5},{notebook:21}])assert.equal(validBasket(items),false);
 assert.equal(validBasket({mug:1,notebook:20,tote:10}),true);
});
test("Every locale has the full product list and impact pledge",()=>{
 for(const locale of ["fr","en","es"]){
  assert.match(commitment[locale],/100\s?%/);
  for(const code of codes)assert.ok(names[locale][code]);
 }
});
