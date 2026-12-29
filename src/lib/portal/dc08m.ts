export function identityPreview(){
 return process.env.VERCEL_ENV==="preview" &&
   process.env.VERCEL_GIT_COMMIT_REF==="v2/global-platform-preview" &&
   process.env.NEXT_PUBLIC_SUPABASE_URL==="https://qudimkxtwsckbggugvrn.supabase.co";
}
export type Notice={
 id:string;subject_id:string;scope:string;position_code:string;territory:string;
 event_kind:"issued"|"activated"|"cancelled"|"ended";recorded_at:string;acknowledged_at:string|null;
};
