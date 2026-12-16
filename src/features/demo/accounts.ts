// Credenciais públicas para demonstração; NÃO são autenticação real.
export const demoPassword = "senha123";
export const demoSessionKey = "mpp-demo-account-v1";
export const demoAccounts = [
  { id: "t1", name: "Marina Oliveira", email: "marina@email.exemplo", role: "teacher", classLabel: "1º ano · Girassol" },
  { id: "t2", name: "Camila Santos", email: "camila@email.exemplo", role: "teacher", classLabel: "2º ano · Semente" },
  { id: "t3", name: "Beatriz Lima", email: "beatriz@email.exemplo", role: "teacher", classLabel: "3º ano · Horizonte" },
  { id: "direction", name: "Eridiana Maria da Silva", email: "direcao@email.exemplo", role: "master", classLabel: "Gestão geral · perfil demonstrativo" },
] as const;
export type DemoAccount = typeof demoAccounts[number];
export function getDemoAccount(id: string | null) {
  return demoAccounts.find(a => a.id === id) ?? null;
}
export function readDemoSession() {
  try { return getDemoAccount(sessionStorage.getItem(demoSessionKey))?.id ?? null; } catch { return null; }
}
export function writeDemoSession(id: string | null) {
  try { if (id) sessionStorage.setItem(demoSessionKey, id); else sessionStorage.removeItem(demoSessionKey); } catch { /* sessão em memória */ }
}
