import { doc, setDoc, increment } from 'firebase/firestore';
import { Platform } from 'react-native';
import { db } from './firebaseConfig';

const hojeISO = () => new Date().toISOString().slice(0, 10); // AAAA-MM-DD

// Conta 1 acesso por sessão do navegador (ou por abertura do app no celular).
// Os números aparecem só no painel admin.
export async function registrarAcesso(): Promise<void> {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.sessionStorage.getItem('tc_acesso_registrado')) return;
      window.sessionStorage.setItem('tc_acesso_registrado', '1');
    }
    await setDoc(
      doc(db, 'metricas', 'acessos'),
      { total: increment(1), dias: { [hojeISO()]: increment(1) } },
      { merge: true }
    );
  } catch {
    // Métrica nunca pode quebrar o app.
  }
}
