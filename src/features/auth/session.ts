import type { MppClient } from "../../lib/supabase/client";
import type { AcademicRepository, Role } from "../academic/repository";

export type SessionState =
  | { status:"loading" }
  | { status:"signed-out" }
  | { status:"ready"; userId:string; roles:Role[] }
  | { status:"denied" }
  | { status:"error"; message:string };

export async function login(auth: Pick<MppClient["auth"],"signInWithPassword">, email:string, password:string) {
  const {data,error}=await auth.signInWithPassword({email:email.trim(),password});
  if (error || !data.session || !data.user) throw new Error(error && (error.status === 0 || error.name === "AuthRetryableFetchError") ? "Não foi possível conectar ao login." : "E-mail ou senha inválidos, ou conta indisponível.");
  return data.user.id;
}
export async function authorize(repo: Pick<AcademicRepository,"myAccess">, userId:string):Promise<SessionState>{
  try {
    const roles=await repo.myAccess();
    return roles.length?{status:"ready",userId,roles}:{status:"denied"};
  } catch {
    return {status:"error",message:"Não foi possível verificar suas permissões. Tente novamente."};
  }
}
export async function logout(auth: Pick<MppClient["auth"],"signOut">) {
  const {error}=await auth.signOut({scope:"local"});
  if(error) throw new Error("Não foi possível confirmar a saída. Recarregue para encerrar o acesso local.");
}
