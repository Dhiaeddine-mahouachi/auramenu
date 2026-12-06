import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { webcrypto } from 'node:crypto';

const source=readFileSync(new URL('../am2/signin.js',import.meta.url),'utf8');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function page({search='',hash='',verified=true,status=200,storage={},existing=false}={}) {
  const ids=['msg','normalLogin','auraConnect','verifyEmail','loginForm','loginSubmit','loginEmail','loginPassword','forgotPassword','menuTurnstile','verifyPending','resendVerify'];
  const elements=Object.fromEntries(ids.map(id=>[id,{dataset:{},hidden:['verifyEmail','verifyPending','menuTurnstile'].includes(id),disabled:id==='loginSubmit',classList:{toggle(){}}}]));
  elements.loginEmail.value='qa@example.test'; elements.loginPassword.value='synthetic-fixture';
  const calls=[],redirects=[];
  let signed=existing;
  const location=new URL('https://auramenu.space/signin.html'+search+hash);
  location.assign=url=>redirects.push(String(url));
  location.replace=url=>redirects.push(String(url));
  runInNewContext(source,{
    window:{AuraSite:{lang:'en',init(){}}},document:{getElementById:id=>elements[id],querySelector:()=>({dataset:{}})},
    location,history:{replaceState(_,__,url){location.href=new URL(url,location).href;}},
    URL,URLSearchParams,TextEncoder,AbortSignal,btoa,crypto:webcrypto,
    sessionStorage:{setItem:(k,v)=>{storage[k]=v;},getItem:k=>storage[k]??null,removeItem:k=>delete storage[k]},
    fetch:async(path,opts)=>{
      calls.push({path,body:opts?.body?JSON.parse(opts.body):null});
      let code=200,data={};
      if(path.endsWith('/capabilities'))data={turnstile:''};
      if(path.endsWith('/session'))data={user:signed?{emailVerified:verified}:null};
      if(path.endsWith('/login')){code=status;if(code===200)signed=true;}
      return {ok:code===200,status:code,json:async()=>data};
    }
  });
  return {elements,calls,redirects,storage};
}
test('native email login uses the same-origin adapter and the verified Studio dashboard',async()=>{
 const p=page();await settle();
 assert.equal(p.elements.loginSubmit.disabled,false);
 await p.elements.loginForm.onsubmit({preventDefault(){}});
 assert.equal(p.calls.find(c=>c.path.endsWith('/login')).body.email,'qa@example.test');
 assert.deepEqual(p.redirects,['studio.html?lang=en']);
 assert.equal(p.elements.loginPassword.value,'');
});
test('an unverified account stays on signin, and invalid credentials do not navigate',async()=>{
 const p=page({verified:false});await settle();await p.elements.loginForm.onsubmit({preventDefault(){}});
 assert.equal(p.elements.verifyPending.hidden,false);assert.equal(p.redirects.length,0);
 const bad=page({status:401});await settle();await bad.elements.loginForm.onsubmit({preventDefault(){}});
 assert.equal(bad.redirects.length,0);assert.match(bad.elements.msg.textContent,/Wrong email or password/);
});
test('Hub entry always starts a new PKCE handoff, even with an existing local session',async()=>{
 const p=page({search:'?from=hub&lang=en&next=studio.html%3Flang%3Den',existing:true});
 for(let i=0;i<30&&!p.redirects.length;i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(p.redirects.length,1);
 const url=new URL(p.redirects[0]);assert.equal(url.pathname,'/api/auramenu/connect');
 assert.match(url.searchParams.get('challenge'),/^[A-Za-z0-9_-]{43}$/);
 const state=JSON.parse(p.storage.auramenuConnect);assert.equal(state.state,url.searchParams.get('state'));
 assert.equal(state.next,'studio.html?lang=en');assert.notEqual(state.verifier,url.searchParams.get('challenge'));
 assert.ok(!p.calls.some(c=>c.path.endsWith('/session')));
});
test('a verified direct session opens Studio and rejects unrelated destinations',async()=>{
 const p=page({search:'?next=builder.html',existing:true});await settle();
 assert.deepEqual(p.redirects,['studio.html?lang=en']);
});
