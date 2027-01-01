"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

type AuthContext = {user:User|null;profile:Record<string,unknown>|null;loading:boolean;refresh:()=>Promise<void>};
const AuthCtx = createContext<AuthContext>({user:null,profile:null,loading:false,refresh:async()=>{}});
export function useAuth(){return useContext(AuthCtx);}
export function AuthProvider({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<User|null>(null),[profile,setProfile]=useState<Record<string,unknown>|null>(null),[loading,setLoading]=useState(true);
 const generation=useRef({value:0});
 const [supabase]=useState(()=>process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?createClient():null);
 const refresh=useCallback(async()=>{
  const id=++generation.current.value;
  try{
    const result=supabase?await supabase.auth.getUser():null;
    const current=result?.error?null:result?.data.user??null;
    if(id!==generation.current.value)return;
    setUser(current);
    setProfile(null);
    setLoading(false);
    if(!current||!supabase)return;
    const next=await Promise.resolve(supabase.from("profiles").select("first_name,last_name").eq("id",current.id).maybeSingle()).catch(()=>null);
    if(id===generation.current.value)setProfile(next?.error?null:next?.data??null);
  }catch{if(id===generation.current.value){setUser(null);setProfile(null);}}
  finally{if(id===generation.current.value)setLoading(false);}
 },[supabase]);
 useEffect(()=>{
   let timer: ReturnType<typeof setTimeout>|undefined;
   const lifecycle=generation.current;
   // Do not await Supabase requests inside its auth-state callback.
   const schedule=()=>{if(timer)clearTimeout(timer);timer=setTimeout(()=>void refresh(),0);};
   schedule();
   const subscription=supabase?.auth.onAuthStateChange(event=>{
     if(event==="SIGNED_OUT"){if(timer)clearTimeout(timer);++lifecycle.value;setUser(null);setProfile(null);setLoading(false);}
     else schedule();
   }).data.subscription;
   return()=>{++lifecycle.value;if(timer)clearTimeout(timer);subscription?.unsubscribe();};
 },[supabase,refresh]);
 return <AuthCtx.Provider value={{user,profile,loading,refresh}}>{children}</AuthCtx.Provider>;
}
