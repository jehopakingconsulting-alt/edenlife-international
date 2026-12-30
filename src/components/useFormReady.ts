"use client";
import {useSyncExternalStore} from "react";
const subscribe=()=>()=>{};
const ready=()=>true;
const loading=()=>false;
// Avoid native submission and loss of input before client handlers are attached.
export function useFormReady(){
  return useSyncExternalStore(subscribe,ready,loading);
}
