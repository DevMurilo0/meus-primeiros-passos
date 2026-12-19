import { describe, expect, it } from 'vitest';
import { attendanceRate, average, formatGrade, periods, subjects } from '../src/features/family/data';

describe('dados fictícios do painel familiar', () => {
  it('calcula a frequência a partir de presenças e faltas', () => {
    expect(attendanceRate(48,2)).toBe(96);
    expect(attendanceRate(47,3)).toBe(94);
    expect(periods.every(p => p.present + p.absent === 50)).toBe(true);
  });
  it('mantém uma nota válida para cada disciplina e período', () => {
    expect(periods.every(p=>p.grades.length === subjects.length && p.grades.every(n=>n>=0 && n<=10))).toBe(true);
    expect(formatGrade(average([8,9,9]))).toBe('8,7');
  });
});
