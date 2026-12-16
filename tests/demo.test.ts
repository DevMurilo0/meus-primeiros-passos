import {ageOn,isBirthday,isBirthdayMonth,schoolToday} from "../src/features/demo/birthdays";
import { describe, expect, it } from "vitest";
import { average, parseScore } from "../src/shared/academic/utils";
import {
  classes,
  students,
  initialActivities,
  makeGrades,
  gradeKey,
  makeAttendance,
  attendanceKey,
  DEMO_DATE, FIRST_TERM_DATE,
} from "../src/features/demo/data";
describe("Registros acadêmicos demonstrativos", () => {
  it("aceita notas em português e mantém registros incompletos sem média", () => {
    expect(parseScore(" 8,5 ")).toBe(8.5);
    expect(parseScore("")).toBeNull();
    expect(average(null, 8)).toBeNull();
    expect(average(7, 10)).toBe(8.5);
  });
  it.each(["-1", "10.5", "Infinity", "NaN", "8abc", "1,2,3"])(
    "rejeita nota inválida: %s",
    (value) => {
      expect(() => parseScore(value)).toThrow("Use notas de 0 a 10.");
    },
  );
  it("possui turmas e alunos coerentes, sem referências órfãs", () => {
    expect(students).toHaveLength(54);
    expect(new Set(students.map((s) => s.id)).size).toBe(students.length);
    students.forEach((s) =>
      expect(classes.some((c) => c.id === s.classId)).toBe(true),
    );
    initialActivities.forEach((a) =>
      expect(classes.some((c) => c.id === a.classId)).toBe(true),
    );
  });
  it("cria notas independentes por período e frequência por data", () => {
    const grades = makeGrades();
    const attendance = makeAttendance();
    students.forEach((s) => {
      for (const term of [1, 2, 3, 4]) {
        const g = grades[gradeKey(s.id, term)];
        if(s.classId==="c3"&&term>1){expect(g).toEqual({activity:"",exam:""});}else{expect(parseScore(g.activity)).toBeGreaterThanOrEqual(0);expect(parseScore(g.exam)).toBeLessThanOrEqual(10);}
      }
      expect(attendance[attendanceKey(s.id, s.classId==="c3"?FIRST_TERM_DATE:DEMO_DATE)]).toBeDefined();
    });
    const copy = makeGrades();
    copy[gradeKey(students[0].id, 4)].activity = "0";
    expect(makeGrades()[gradeKey(students[0].id, 4)].activity).not.toBe("0");
  });
});

describe("Idade e aniversário no dia civil da escola",()=>{
 it("calcula idade antes, no dia e depois do aniversário",()=>{expect(ageOn("2019-12-16","2026-12-15")).toBe(6);expect(ageOn("2019-12-16","2026-12-16")).toBe(7);expect(ageOn("2019-12-16","2026-12-17")).toBe(7);});
 it("distingue aniversários de hoje e do mês, ignora datas futuras e inválidas",()=>{expect(isBirthday("2019-12-16","2026-12-16")).toBe(true);expect(isBirthday("2019-12-17","2026-12-16")).toBe(false);expect(isBirthdayMonth("2019-12-17","2026-12-16")).toBe(true);expect(ageOn("2027-01-01","2026-12-16")).toBeNull();expect(ageOn("2019-02-30","2026-12-16")).toBeNull();});
 it("usa o horário de Recife sem antecipar a data na virada UTC",()=>{expect(schoolToday(new Date("2026-12-16T02:59:00Z"))).toBe("2026-12-15");expect(schoolToday(new Date("2026-12-16T03:00:00Z"))).toBe("2026-12-16");});
});
import {canonicalGrade,matchesGrade,isEarlyEducation} from "../src/features/demo/class-search";
it("reconhece Jardim e Infantil e preserva séries do fundamental",()=>{expect(canonicalGrade("Infantil II")).toBe("Jardim II");expect(matchesGrade("Infantil I","Jardim I")).toBe(true);expect(matchesGrade("Jardim III","infantil")).toBe(true);expect(isEarlyEducation("Jardim I")).toBe(true);expect(matchesGrade("1º ano","fundamental")).toBe(true);expect(matchesGrade("2º ano","1º ano")).toBe(false);});

it("usa sobrenomes diferentes em todos os alunos fictícios",()=>{expect(new Set(students.map(s=>s.full_name.split(" ").at(-1))).size).toBe(students.length);});

import {meanOf,yearlyMean,attendanceSummary,subjectRows} from "../src/features/demo/academic";
it("mantém notas separadas por componente e bimestre",()=>{const grades=makeGrades();const id=students[0].id;const math=meanOf(grades,id,4,"matematica");grades[gradeKey(id,4,"portugues")]={activity:"10",exam:"10"};expect(meanOf(grades,id,4,"portugues")).toBe(10);expect(meanOf(grades,id,4,"matematica")).toBe(math);expect(yearlyMean(grades,"s2-0","matematica")).toBeNull();expect(subjectRows(grades,id)).toHaveLength(7);});
it("acumula somente registros existentes, sem converter justificativa em presença real",()=>{const book={"x:2026-01-10":"present","x:2026-01-11":"absent","x:2026-01-12":"justified","x:2025-01-10":"present","y:2026-01-10":"present"} as const;const result=attendanceSummary(book,"x",2026);expect(result.total).toBe(3);expect(result.present).toBe(1);expect(result.absent).toBe(1);expect(result.justified).toBe(1);expect(result.percent).toBeCloseTo(100/3);expect(result.referencePercent).toBeCloseTo(200/3);expect(attendanceSummary(book,"none",2026).percent).toBeNull();});
