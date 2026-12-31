import test from "node:test";
import assert from "node:assert/strict";
import {notifyContact,notifyMembership,notifyDecision} from "../src/lib/edenMail.ts";
test("Email routing, disabled transport and upstream failures",async t=>{
 const calls=[];
 t.mock.method(globalThis,"fetch",async(url,options)=>{
   calls.push(JSON.parse(options.body));
   return Response.json({messageId:"mock"},{status:201});
 });
 process.env.ELI_MAIL_ENABLED="false";
 assert.equal(await notifyMembership("NORD"),"disabled");
 assert.equal(calls.length,0);
 process.env.ELI_MAIL_ENABLED="true";
 process.env.ELI_BREVO_API_KEY="test";
 assert.equal(await notifyContact(true,"test@example.org","Test"),"accepted");
 assert.equal(await notifyMembership("NORD"),"accepted");
 assert.equal(await notifyDecision("test@example.org","fr",true),"accepted");
 assert.equal(calls[0].to[0].email,"partenaires@edenlifeintl.org");
 assert.equal(calls[0].replyTo.email,"test@example.org");
 assert.equal(calls[1].to[0].email,"adhesion@edenlifeintl.org");
 assert.equal(calls[2].replyTo.email,"adhesion@edenlifeintl.org");
 assert.equal(calls[2].to[0].email,"test@example.org");
 assert.equal(await notifyContact(false,"test@example.org","Test"),"accepted");
 assert.equal(calls[3].to[0].email,"contact@edenlifeintl.org");
 assert.equal(calls[1].replyTo.email,"adhesion@edenlifeintl.org");
 for(const call of calls)assert.equal(call.sender.email,"infolettre@edenlifeintl.org");
 globalThis.fetch.mock.mockImplementation(async()=>new Response(null,{status:503}));
 assert.equal(await notifyDecision("test@example.org","es",false),"unavailable");
});
