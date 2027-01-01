import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "../../types/database.generated";

import type {FamilyRole,FamilyStudent,FamilySummary} from "./family-records";
import type {Records, AttendanceDay, GradeChange, AttendanceChange, PlanFields} from "./records";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
type PrivateRow<T extends keyof Database["private"]["Tables"]> = Database["private"]["Tables"][T]["Row"];
type PickRow<T extends keyof Database["public"]["Tables"], K extends keyof Row<T>> = Pick<Row<T>, K | Extract<"id" | "updated_at", keyof Row<T>>>;
export type Role = "direction" | "teacher" | "guardian" | "student";
export type Snapshot = {
  academic_years: PickRow<"academic_years", "year" | "starts_on" | "ends_on" | "status">[];
  terms: PickRow<"terms", "academic_year_id" | "number" | "starts_on" | "ends_on" | "status">[];
  grade_levels: PickRow<"grade_levels", "code" | "label" | "education_stage" | "evaluation_mode" | "sort_order">[];
  shifts: PickRow<"shifts", "code" | "label" | "active">[];
  subjects: PickRow<"subjects", "code" | "label" | "active">[];
  classes: PickRow<"classes", "academic_year_id" | "grade_level_id" | "shift_id" | "name" | "status">[];
  teachers: PickRow<"teachers", "full_name" | "status">[];
  students: PickRow<"students", "registration_number" | "full_name" | "birth_date" | "status">[];
  guardians: Pick<PrivateRow<"guardians">, "id" | "full_name" | "contact_email" | "contact_phone" | "status" | "updated_at">[];
  class_subjects: PickRow<"class_subjects", "class_id" | "academic_year_id" | "subject_id">[];
  enrollments: PickRow<"enrollments", "student_id" | "class_id" | "academic_year_id" | "starts_on" | "ends_on" | "status" | "call_number">[];
  teacher_assignments: PickRow<"teacher_class_assignments", "teacher_id" | "class_id" | "starts_on" | "ends_on" | "active" | "can_manage_students" | "can_record_attendance" | "can_edit_notes" | "all_subjects">[];
  teacher_subjects: Pick<Row<"teacher_subject_assignments">, "teacher_class_assignment_id" | "class_subject_id" | "class_id">[];
  guardian_links: Pick<PrivateRow<"student_guardians">, "guardian_id" | "student_id" | "relationship" | "access_status" | "effective_from" | "effective_to" | "updated_at">[];
};
type Fields<K extends keyof Snapshot, O extends keyof Snapshot[K][number] = never> = Omit<Snapshot[K][number], "id" | "updated_at" | O>;
export type SaveFields = {
  academic_years: Fields<"academic_years">;
  terms: Fields<"terms">;
  grade_levels: Fields<"grade_levels">;
  shifts: Fields<"shifts">;
  subjects: Fields<"subjects">;
  classes: Fields<"classes", "status">;
  teachers: Fields<"teachers", "status">;
  students: Fields<"students", "status">;
  guardians: Fields<"guardians", "status">;
  class_subjects: Fields<"class_subjects", "academic_year_id">;
  enrollments: Fields<"enrollments", "academic_year_id" | "status">;
  teacher_assignments: Fields<"teacher_assignments", "active"> & { subject_ids: string[] };
  guardian_links: Pick<Snapshot["guardian_links"][number], "student_id" | "relationship" | "effective_from">;
};
export type SaveKind = keyof SaveFields;
export type EndFields = { enrollments: { ends_on: string }; teacher_assignments: { ends_on: string }; guardian_links: { student_id: string } };
export type SaveCommand = { [K in SaveKind]: { kind: K; target: string; expected: string | null; payload: SaveFields[K]; request: string } }[SaveKind];
export type EndCommand = { [K in keyof EndFields]: { kind: K; target: string; expected: string; payload: EndFields[K]; request: string } }[keyof EndFields];
export type Revision = { id: string; updated_at: string };
export type TeacherClass = Database["public"]["Functions"]["my_teacher_classes"]["Returns"][number];
export type TeacherTerm = Database["public"]["Functions"]["my_teacher_terms"]["Returns"][number];

export class AcademicError extends Error {
  constructor(public code: "access" | "conflict" | "invalid" | "network") {
    super({ access: "Acesso negado ou vínculo inativo.", conflict: "Registro alterado ou operação já processada. Atualize os dados antes de tentar novamente.", invalid: "Confira os campos e os vínculos. A operação não foi aceita.", network: "Não foi possível consultar o sistema. Verifique a conexão e tente novamente." }[code]);
    this.name = "AcademicError";
  }
}
function check<T>(result: { data: T; error: { code?: string } | null }): T {
  if (result.error) {
    const c = result.error.code ?? "";
    throw new AcademicError(c === "42501" || c === "PGRST301" ? "access" : c === "40001" || c === "23505" ? "conflict" : /^(22|23)/.test(c) ? "invalid" : "network");
  }
  return result.data;
}
const keys: (keyof Snapshot)[] = ["academic_years","terms","grade_levels","shifts","subjects","classes","teachers","students","guardians","class_subjects","enrollments","teacher_assignments","teacher_subjects","guardian_links"];
function snapshot(data: Json): Snapshot {
  if (!data || typeof data !== "object" || Array.isArray(data) || keys.some(k => !Array.isArray(data[k]))) throw new AcademicError("network");
  return data as unknown as Snapshot;
}
function revision(data: Json): Revision {
  if (!data || typeof data !== "object" || Array.isArray(data) || typeof data.id !== "string" || typeof data.updated_at !== "string") throw new AcademicError("network");
  return {id:data.id,updated_at:data.updated_at};
}
export function academicRepository(client: Pick<SupabaseClient<Database>, "rpc">) {
  return {
    async myAccess(): Promise<Role[]> {
      const rows = check(await client.rpc("my_access")) ?? [];
      return rows.map(r=>r.role).filter((r):r is Role=>["direction","teacher","guardian","student"].includes(r));
    },
    async loadAdministration(): Promise<Snapshot> { return snapshot(check(await client.rpc("admin_snapshot"))); },
    async save(command: SaveCommand): Promise<Revision> {
      return revision(check(await client.rpc("admin_save", { ...command, payload:command.payload as Json })));
    },
    async end(command: EndCommand): Promise<Revision> {
      return revision(check(await client.rpc("admin_end", { ...command, payload:command.payload as Json })));
    },
    async linkAccount(input: Database["public"]["Functions"]["provision_verified_account"]["Args"]): Promise<void> {
      check(await client.rpc("provision_verified_account",input));
    },
    async getFamilyStudents(wanted:FamilyRole):Promise<FamilyStudent[]> {
      const data=check(await client.rpc("get_family_students",{wanted}));
      if(!Array.isArray(data)||data.some(s=>!s||typeof s.id!=="string"||typeof s.full_name!=="string"))throw new AcademicError("network");
      return data.map(({id,full_name})=>({id,full_name}));
    },
    async getFamilySummary(s:string,wanted:FamilyRole,wantedTerm:string|null=null):Promise<FamilySummary> {
      const data=check(await client.rpc("get_family_summary",{s,wanted,wanted_term:wantedTerm}));
      if(!data||typeof data!=="object"||Array.isArray(data)||data.student_id!==s||typeof data.year!=="number"||["enrollments","terms","grades","attendance","annual","tasks","notices","calendar"].some(k=>!Array.isArray(data[k])))throw new AcademicError("network");
      const summary=data as unknown as FamilySummary;
      // Fail closed on mismatched enrollment/term IDs even if the transport
      // response has a valid top-level student identity.
      if(summary.enrollments.some(e=>!e||typeof e.id!=="string")||summary.terms.some(t=>!t||typeof t.id!=="string"))throw new AcademicError("network");
      const enrollments=new Set(summary.enrollments.map(e=>e.id));
      const terms=new Set(summary.terms.map(t=>t.id));
      if([...summary.grades,...summary.attendance,...summary.tasks].some(r=>!r||!enrollments.has(r.enrollment_id)||!terms.has(r.term_id)||(wantedTerm!==null&&r.term_id!==wantedTerm)))throw new AcademicError("network");
      return summary;
    },
    async records(c:string,t:string):Promise<Records> {
      const data=check(await client.rpc("teacher_records",{c,t}));
      if(!data||typeof data!=="object"||Array.isArray(data)||typeof data.numeric!=="boolean"||typeof data.editable!=="boolean"||["subjects","roster","grades","eligible","attendance","notes","annual","plans","tasks","calendar"].some(k=>!Array.isArray(data[k])))throw new AcademicError("network");
      return data as unknown as Records;
    },
    async attendance(c:string,t:string,d:string):Promise<AttendanceDay>{
      const data=check(await client.rpc("teacher_attendance",{c,t,d}));
      if(!data||typeof data!=="object"||Array.isArray(data)||!Array.isArray(data.rows)||typeof data.version!=="number"||typeof data.editable!=="boolean")throw new AcademicError("network");
      return data as unknown as AttendanceDay;
    },
    async saveGrades(c:string,t:string,s:string,changes:GradeChange[],request:string){
      return check(await client.rpc("save_grade_batch",{c,t,s,changes,request}));
    },
    async saveAttendance(c:string,d:string,records:AttendanceChange[],expected:number,request:string){
      return check(await client.rpc("save_attendance_draft",{c,d,records,expected,request}));
    },
    async savePlan(c:string,t:string,target:string,expected:number,payload:PlanFields,request:string){
      return check(await client.rpc("save_teacher_plan",{c,t,target,expected,payload,request}));
    },
    async schoolRules(y:string):Promise<SchoolSnapshot>{
      const data=check(await client.rpc("school_rules_snapshot",{y}));
      if(!data||typeof data!=="object"||Array.isArray(data)||typeof data.version!=="number"||["rules","terms","calls","annual","frequency","recoveries","finalized_calls"].some(k=>!Array.isArray(data[k])))throw new AcademicError("network");
      return data as unknown as SchoolSnapshot;
    },
    async saveSchoolRule(input:Database["public"]["Functions"]["save_school_rule"]["Args"]){return check(await client.rpc("save_school_rule",input));},
    async saveRecovery(gid:string,expected:number,value:number|null,request:string){return check(await client.rpc("save_recovery",{gid,expected,value,request}));},
    async reopenSchoolCall(sid:string,expected:number,reason:string,request:string){check(await client.rpc("reopen_school_call",{sid,expected,reason,request}));},
    async finalizeSchoolCall(sid:string,expected:number,request:string){check(await client.rpc("finalize_school_call",{sid,expected,request}));},
    async schoolTermAction(tid:string,expected:string,action:"close"|"publish"|"reopen",reason:string|null,request:string){check(await client.rpc("school_term_action",{tid,expected,action,reason,request}));},
    async publishSchoolAnnual(input:Database["public"]["Functions"]["publish_school_annual"]["Args"]){return check(await client.rpc("publish_school_annual",input));},
    async listMyClasses(): Promise<TeacherClass[]> { return check(await client.rpc("my_teacher_classes")) ?? []; },
    async listTerms(classId: string): Promise<TeacherTerm[]> { return check(await client.rpc("my_teacher_terms", {c:classId})) ?? []; },
  };
}
export type AcademicRepository = ReturnType<typeof academicRepository>;
export type SchoolRule = {id:string;version:number;activity_weight:number;exam_weight:number;grade_minimum:number;attendance_minimum:number;recovery_mode:"higher"|"replace";justified_counts_present:boolean};
export type SchoolSnapshot = {version:number;rules:SchoolRule[];terms:{id:string;number:number;status:string;ends_on:string;rule_id:string|null;published_at:string|null;updated_at:string}[];calls:{id:string;version:number;session_date:string;name:string}[];finalized_calls:{id:string;version:number;session_date:string;name:string}[];annual:{student_id:string;full_name:string;subject_id:string;label:string;version:number;publication_state:string|null;final_score:number|null;outcome:string|null;attendance_percentage:number|null}[];recoveries:{id:string;version:number;recovery_score:number|null;original_score:number;full_name:string;label:string;number:number}[];frequency:{student_id:string;full_name:string;term_id:string;number:number;percentage:number;minimum:number|null}[]};

