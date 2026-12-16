import type {
  AttendanceRecord,
  SchoolClass,
  Student,
} from "../../shared/academic/types";
export const DEMO_DATE = "2026-10-21";
export const FIRST_TERM_DATE = "2026-03-27";
export const teacher = {
  name: "Marina Oliveira",
  role: "Professora · perfil fictício",
};
export const classes: SchoolClass[] = [
  {
    id: "c1",
    name: "1º ano · Turma Girassol",
    grade_level: "1º ano",
    shift: "Manhã",
    school_year: 2026,
    active: true,
  },
  {
    id: "c2",
    name: "2º ano · Turma Semente",
    grade_level: "2º ano",
    shift: "Manhã",
    school_year: 2026,
    active: true,
  },
  {
    id: "c3",
    name: "3º ano · Turma Horizonte",
    grade_level: "3º ano",
    shift: "Tarde",
    school_year: 2026,
    active: true,
  },
];
export type DemoStudent = Student & { classId: string; color: string };
const first = [
  "Alice",
  "Arthur",
  "Beatriz",
  "Bento",
  "Clara",
  "Davi",
  "Elisa",
  "Enzo",
  "Flora",
  "Gabriel",
  "Helena",
  "Heitor",
  "Isabela",
  "João",
  "Laura",
  "Lucas",
  "Maitê",
  "Miguel",
  "Nina",
  "Noah",
];
// Sobrenomes fictícios variados, sem repetir entre os 54 cadastros iniciais.
const last = [
 ["Almeida","Ferreira","Souza","Ribeiro","Gomes","Nascimento","Carvalho","Mendes","Lopes","Pereira","Batista","Rocha","Martins","Cavalcanti","Azevedo","Cardoso","Moura","Teixeira"],
 ["Barbosa","Oliveira","Rodrigues","Lima","Silva","Santos","Bezerra","Araújo","Correia","Freitas","Monteiro","Melo","Campos","Ramos","Dias","Farias"],
 ["Costa","Nogueira","Vieira","Machado","Fernandes","Andrade","Moreira","Duarte","Tavares","Neves","Cunha","Pinto","Rezende","Coelho","Macedo","Castro","Moraes","Vasconcelos","Borges","Siqueira"],
];
export const students: DemoStudent[] = classes.flatMap((c, ci) =>
  Array.from({ length: [18, 16, 20][ci] }, (_, i) => ({
    id: `s${ci}-${i}`,
    full_name: `${first[i]} ${last[ci][i]}`,
    birth_date: ci===0&&i===0?"2019-12-16":`${2019 - ci}-${String((i%12)+1).padStart(2,"0")}-${String((i % 20) + 1).padStart(2, "0")}`,
    active: true,
    classId: c.id,
    color: ["sage", "peach", "lavender", "yellow"][i % 4],
  })),
);
export type Scores = { activity: string; exam: string };
export type ActivityKind="Aula"|"Atividade prática"|"Revisão"|"Avaliação"|"Projeto"|"Tarefa de casa"|"Outro";
export type DemoActivity = {
  id: string;
  title: string;
  subject: string;
  classId: string;
  date: string;
  description: string;
  kind?:ActivityKind;
  duration?:number;
  objectives?:string;
  materials?:string;
  procedure?:string;
  assessment?:string;
  homework?:string;
  notes?:string;
  outcome?:string;
  status: "Planejada" | "Concluída";
  term: number;
};
export type GradeBook = Record<string, Scores>;
export type AttendanceBook = Record<string, AttendanceRecord["status"]>;
// Componentes ilustrativos dos anos iniciais; a matriz oficial deverá ser confirmada.
export const subjects=[
 {id:"portugues",label:"Língua Portuguesa"},{id:"matematica",label:"Matemática"},{id:"ciencias",label:"Ciências"},{id:"historia",label:"História"},{id:"geografia",label:"Geografia"},{id:"arte",label:"Arte"},{id:"educacao-fisica",label:"Educação Física"}
] as const;
export const defaultSubject=subjects[0].id;
export const gradeKey = (id:string,term:number,subject:string=defaultSubject) => `${id}:${term}:${subject}`;
export const subjectLabel=(id:string)=>subjects.find(s=>s.id===id)?.label??"Língua Portuguesa";
export const attendanceKey = (id: string, date: string) => `${id}:${date}`;
export function makeGrades():GradeBook{
 return Object.fromEntries(students.flatMap((s,i)=>subjects.flatMap((subject,si)=>[1,2,3,4].map(term=>[
 gradeKey(s.id,term,subject.id),{activity:s.classId==="c3"&&term>1?"":String(7+((i+term+si*2)%7)*.5),exam:s.classId==="c3"&&term>1?"":String(6+((i*2+term+si*3)%9)*.5)}
 ]))));
}
export function makeAttendance():AttendanceBook{
 const dates=["2026-02-10","2026-02-11","2026-03-10","2026-03-11","2026-03-26","2026-05-12","2026-06-10","2026-08-12","2026-09-15","2026-10-19"];
 return Object.fromEntries(students.flatMap((s,i)=>[...dates.filter(d=>s.classId!=="c3"||d<FIRST_TERM_DATE),s.classId==="c3"?FIRST_TERM_DATE:DEMO_DATE].map((date,di,all)=>[
 attendanceKey(s.id,date),di===all.length-1?(i%13===0?"absent":i%19===0?"justified":"present"):(i+di*3)%13===0?"absent":(i+di*2)%17===0?"justified":"present"
 ])));
}
export const initialActivities: DemoActivity[] = [
  {
    id: "a1",
    title: "Histórias que a gente inventa",
    subject: "Língua Portuguesa",
    classId: "c1",
    date: "2026-10-21",
    description:
      "Leitura compartilhada e criação de uma história coletiva com a turma.",
    kind:"Aula",duration:50,objectives:"Identificar personagens e acontecimentos; desenvolver a expressão oral.",materials:"Livro ilustrado, cartolina e lápis de cor.",procedure:"10 min — roda de conversa.\n15 min — leitura compartilhada.\n20 min — construir uma história coletiva.\n5 min — compartilhar as produções.",assessment:"Observar participação e sequência dos acontecimentos.",homework:"Contar a história para alguém da família.",notes:"Disponibilizar imagens de apoio para quem precisar.",
    status: "Planejada",
    term: 4,
  },
  {
    id: "a2",
    title: "Números ao nosso redor",
    subject: "Matemática",
    classId: "c2",
    date: "2026-10-21",
    description:
      "Identificar e representar quantidades em situações do cotidiano.",
    kind:"Atividade prática",duration:45,objectives:"Relacionar números a quantidades e resolver pequenas situações de adição.",materials:"Tampinhas, cartões numéricos e caderno.",procedure:"Organizar grupos, propor contagens e registrar as estratégias no caderno.",assessment:"Conferir os registros e retomar dificuldades.",
    status: "Planejada",
    term: 4,
  },
  {
    id: "a3",
    title: "O pequeno jardim da turma",
    subject: "Ciências",
    classId: "c3",
    date: "2026-03-30",
    description: "Observar as partes de uma planta e registrar as descobertas.",
    kind:"Projeto",duration:50,objectives:"Reconhecer raiz, caule e folhas e compreender a necessidade de água e luz.",materials:"Mudas, vasos, terra, água e caderno.",procedure:"Observar as plantas, conversar sobre suas partes e desenhar o que foi observado.",assessment:"Analisar os desenhos e a explicação oral.",
    status: "Planejada",
    term: 1,
  },
  {
    id: "a4",
    title: "Cores e formas da natureza",
    subject: "Arte",
    classId: "c1",
    date: "2026-10-19",
    description:
      "Composição com formas e cores inspiradas em elementos naturais.",
    kind:"Atividade prática",duration:50,objectives:"Explorar formas, cores e composição.",materials:"Papel, lápis de cor e folhas.",procedure:"Observar elementos naturais, esboçar e colorir.",outcome:"A turma participou da proposta; retomar a mistura de cores na próxima aula.",
    status: "Concluída",
    term: 4,
  },
  {
    id: "a5",
    title: "Leitura e imaginação",
    subject: "Língua Portuguesa",
    classId: "c1",
    date: "2026-08-14",
    description: "Registro ilustrativo de leitura do terceiro bimestre.",
    status: "Concluída",
    term: 3,
  },
];
export const initials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");
export const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
