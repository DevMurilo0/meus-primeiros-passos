import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database.generated";
import { academicRepository } from "../src/features/academic/repository";
import {authorize, login, logout} from "../src/features/auth/session";
import {validateRealConfig} from "../src/lib/supabase/client";

const emptySnapshot={
 academic_years:[],terms:[],grade_levels:[],shifts:[],subjects:[],classes:[],teachers:[],students:[],guardians:[],
 class_subjects:[],enrollments:[],teacher_assignments:[],teacher_subjects:[],guardian_links:[]
};
function mockRepo(){
 const rpc=vi.fn();
 return {rpc,repo:academicRepository({rpc} as unknown as Pick<SupabaseClient<Database>,"rpc">)};
}
describe("MPP real config",()=>{
 it("restricts the endpoint to local stack or documented MPP and accepts a synthetic publishable-shaped value",()=>{
  expect(validateRealConfig("http://127.0.0.1:54321","sb_publishable_TEST_ONLY")).toEqual({origin:"http://127.0.0.1:54321",key:"sb_publishable_TEST_ONLY"});
  expect(()=>validateRealConfig("https://another-project.supabase.co","sb_publishable_TEST_ONLY")).toThrow();
  expect(()=>validateRealConfig("http://127.0.0.1:54321","invalid-admin-key")).toThrow();
  expect(()=>validateRealConfig(undefined,undefined)).toThrow();
 });
});
describe("typed academic repository — mocked transport",()=>{
 it("reads admin snapshot from RPC only, no fallback",async()=>{
  const {rpc,repo}=mockRepo();rpc.mockResolvedValueOnce({data:emptySnapshot,error:null});
  expect(await repo.loadAdministration()).toEqual(emptySnapshot);expect(rpc).toHaveBeenCalledExactlyOnceWith("admin_snapshot");
 });
 it("rejects invalid payload and access errors",async()=>{
  const {rpc,repo}=mockRepo();rpc.mockResolvedValueOnce({data:{},error:null}).mockResolvedValueOnce({data:null,error:{code:"42501"}});
  await expect(repo.loadAdministration()).rejects.toMatchObject({code:"network"});
  await expect(repo.loadAdministration()).rejects.toMatchObject({code:"access"});
 });
 it("preserves exact request id and expected revision on mutation; reports conflict",async()=>{
  const {rpc,repo}=mockRepo();const command={kind:"teachers" as const,target:"synthetic",expected:"old-version",payload:{full_name:"Synthetic"},request:"request-id"};
  rpc.mockResolvedValueOnce({data:{id:"synthetic",updated_at:"new-version"},error:null}).mockResolvedValueOnce({data:null,error:{code:"40001"}});
  expect(await repo.save(command)).toEqual({id:"synthetic",updated_at:"new-version"});
  expect(rpc).toHaveBeenCalledWith("admin_save",command);
  await expect(repo.save(command)).rejects.toMatchObject({code:"conflict"});
 });
 it("ends through controlled RPC instead of direct delete",async()=>{
  const {rpc,repo}=mockRepo();const command={kind:"guardian_links" as const,target:"synthetic",expected:"old",payload:{student_id:"synthetic-child"},request:"request"};
  rpc.mockResolvedValueOnce({data:{id:"synthetic",updated_at:"new"},error:null});
  await repo.end(command);expect(rpc).toHaveBeenCalledExactlyOnceWith("admin_end",command);
 });
 it("teacher classes and terms are scoped RPCs; empty result is empty",async()=>{
  const {rpc,repo}=mockRepo();rpc.mockResolvedValue({data:[],error:null});
  expect(await repo.listMyClasses()).toEqual([]);expect(await repo.listTerms("chosen-class")).toEqual([]);
  expect(rpc).toHaveBeenNthCalledWith(1,"my_teacher_classes");expect(rpc).toHaveBeenNthCalledWith(2,"my_teacher_terms",{c:"chosen-class"});
 });
 it("roles derive only from database, filtering unrecognized roles",async()=>{
  const {rpc,repo}=mockRepo();rpc.mockResolvedValue({data:[{role:"teacher"},{role:"guardian"},{role:"forged"}],error:null});
  expect(await repo.myAccess()).toEqual(["teacher","guardian"]);
 });
});
describe("auth — mocked client",()=>{
 it("passes credentials only to signInWithPassword, then verifies roles",async()=>{
  const signInWithPassword=vi.fn().mockResolvedValue({data:{session:{},user:{id:"test-user"}},error:null});
  const uid=await login({signInWithPassword}," test@example.invalid ","synthetic-input");
  expect(signInWithPassword).toHaveBeenCalledExactlyOnceWith({email:"test@example.invalid",password:"synthetic-input"});
  const myAccess=vi.fn().mockResolvedValue(["teacher"]);
  expect(await authorize({myAccess},uid)).toEqual({status:"ready",userId:"test-user",roles:["teacher"]});
 });
 it("invalid login provides generic denial, without credentials in error",async()=>{
  const signInWithPassword=vi.fn().mockResolvedValue({data:{session:null,user:null},error:{status:400}});
  await expect(login({signInWithPassword},"test@example.invalid","synthetic-input")).rejects.toThrow("E-mail ou senha inválidos");
 });
 it("no roles denies access, network failure is distinct",async()=>{
  expect(await authorize({myAccess:vi.fn().mockResolvedValue([])},"test")).toEqual({status:"denied"});
  expect(await authorize({myAccess:vi.fn().mockRejectedValue(new Error("network"))},"test")).toMatchObject({status:"error"});
 });
 it("logout requests local scope and distinguishes errors",async()=>{
  const signOut=vi.fn().mockResolvedValueOnce({error:null}).mockResolvedValueOnce({error:new Error("network")});
  await logout({signOut});expect(signOut).toHaveBeenCalledWith({scope:"local"});
  await expect(logout({signOut})).rejects.toThrow("Recarregue");
 });
});
