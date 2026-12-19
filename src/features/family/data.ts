// Acervo exclusivamente fictício, separado dos registros e contas do professor.
// Substituir por dados autorizados do aluno autenticado na integração futura.
export const student = { name: 'Gabriel Silva', grade: '3º ano', group: 'Turma Girassol', year: 2026 };
export const subjects = ['Língua Portuguesa', 'Matemática', 'Ciências', 'História', 'Geografia', 'Arte', 'Educação Física'];
export const periods = [
  { label: '1º bimestre', grades: [8.5, 8, 9, 8, 8.5, 9, 9], present: 47, absent: 3 },
  { label: '2º bimestre', grades: [9, 8.5, 9.5, 8, 8.5, 9, 9.5], present: 48, absent: 2 },
  { label: '3º bimestre', grades: [9, 9, 9, 8.5, 9, 9.5, 9.5], present: 49, absent: 1 },
  { label: '4º bimestre', grades: [9, 9.5, 9.5, 9, 9, 9.5, 10], present: 48, absent: 2 },
] as const;
export const activities = [
  { subject: 'Língua Portuguesa', title: 'Leitura e interpretação de texto', detail: 'Leia a história e responda às perguntas.', date: '18/12/2026', status: 'Pendente' },
  { subject: 'Matemática', title: 'Problemas do dia a dia', detail: 'Exercícios de adição e subtração.', date: '15/12/2026', status: 'Concluída' },
  { subject: 'Ciências', title: 'Hábitos saudáveis', detail: 'Pesquisa ilustrada sobre alimentação e bem-estar.', date: '11/12/2026', status: 'Concluída' },
] as const;
export const notices = [
  { title: 'Encerramento do ano letivo', detail: 'Acompanhe as orientações da escola para o encerramento das atividades.', date: '16/12/2026', category: 'Secretaria' },
  { title: 'Acompanhamento pedagógico', detail: 'Consulte o boletim e converse com a professora sobre o desenvolvimento do aluno.', date: '10/12/2026', category: 'Coordenação' },
] as const;
export const average = (grades: readonly number[]) => grades.reduce((sum, n) => sum + n, 0) / grades.length;
export const attendanceRate = (present: number, absent: number) => Math.round(present / (present + absent) * 100);
export const formatGrade = (value: number) => value.toFixed(1).replace('.', ',');
