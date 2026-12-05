import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  ScrollView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification, signOut } from 'firebase/auth';
import { validarEmailReal } from '../src/services/validarEmail';
import { CustomAlert } from '../components/CustomAlert';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../src/services/firebaseConfig';
import { MaterialIcons } from '@expo/vector-icons';
import { PrimaryButton, TextInputField, COLORS } from '../components/ui';
import { IlluOnboarding } from '../assets/illustrations';
import { useTheme } from '../src/theme/ThemeContext';
import { useIsDesktop } from '../hooks/useLayout';
import { AuthShell } from '../components/AuthShell';

export default function Register() {
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { colors, isDark } = useTheme();
  const isDesktop = useIsDesktop();

  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState(false);

  const handleRegister = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    setErro('');

    if (!nome.trim() || !normalizedEmail || !password.trim()) return setErro('Preencha nome, e-mail e senha.');
    if (password.length < 6) return setErro('A senha deve ter pelo menos 6 caracteres.');

    try {
      setLoading(true);
      // Bloqueia e-mails inventados, temporários ou com domínio inexistente
      const problema = await validarEmailReal(normalizedEmail);
      if (problema) return setErro(problema);

      const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      const user = userCredential.user;
      await setDoc(doc(db, 'users', user.uid), {
        nome: nome.trim(),
        email: normalizedEmail,
        uid: user.uid,
        criadoEm: new Date().toISOString(),
      });
      await sendEmailVerification(user);
      // Só entra depois de confirmar o e-mail pelo link enviado
      await signOut(auth);
      setSucesso(true);
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') setErro('Este e-mail já tem uma conta. Use "Entre aqui" abaixo.');
      else if (error.code === 'auth/invalid-email') setErro('Digite um e-mail válido, como nome@gmail.com.');
      else if (error.code === 'auth/weak-password') setErro('A senha é muito fraca. Use pelo menos 6 caracteres.');
      else setErro('Não foi possível criar a conta agora. Tente de novo em instantes.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.surface} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Illustration */}
          {!isDesktop && (
            <View style={styles.illustrationContainer}>
              <IlluOnboarding width={200} height={170} />
            </View>
          )}

          {/* Content */}
          <View style={styles.content}>
            <Text style={[styles.title, { color: colors.textMain }]}>Criar conta</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Leva menos de um minuto. Depois é só buscar, salvar e publicar vagas.</Text>

            {/* Form */}
            <View style={styles.formContainer}>
              <TextInputField
                label="Nome Completo"
                placeholder="Seu nome"
                icon="person"
                value={nome}
                onChangeText={setNome}
              />

              <TextInputField
                label="E-mail"
                placeholder="seu@email.com"
                icon="mail"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.passwordContainer}>
                <TextInputField
                  label="Senha"
                  placeholder="••••••••"
                  icon="lock"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                >
                  <MaterialIcons
                    name={showPassword ? 'visibility' : 'visibility-off'}
                    size={18}
                    color={colors.accent}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {!!erro && <Text style={[styles.erro, { color: colors.danger }]}>{erro}</Text>}

            {/* Register Button */}
            <PrimaryButton
              label={loading ? '' : 'Criar conta'}
              onPress={handleRegister}
              disabled={loading}
            />
            {loading && <ActivityIndicator color={colors.primary} size="large" style={styles.loader} />}

            {/* Login Link */}
            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: colors.textSecondary }]}>Já tem uma conta? </Text>
              <TouchableOpacity onPress={() => router.push('/login')}>
                <Text style={[styles.loginText, { color: colors.accent }]}>Entre aqui</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <CustomAlert
        visible={sucesso}
        type="success"
        title="Confirme seu e-mail"
        message={`Enviamos um link de confirmação para ${email.trim().toLowerCase()}. Abra o e-mail (veja também a caixa de spam) e clique no link. Depois é só entrar.`}
        confirmText="Ir para o login"
        onClose={() => { setSucesso(false); router.replace('/login'); }}
      />
    </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  erro: { fontSize: 14, lineHeight: 20, fontFamily: 'DMSans_500Medium', marginBottom: 12 },
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 20,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 32,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.6,
    color: COLORS.textMain,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 32,
    lineHeight: 20,
  },
  formContainer: {
    marginBottom: 24,
    gap: 16,
  },
  passwordContainer: {
    position: 'relative',
  },
  eyeButton: {
    position: 'absolute',
    right: 14,
    top: '50%',
    transform: [{ translateY: -9 }],
    zIndex: 10,
  },
  loader: {
    marginVertical: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    gap: 4,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  loginText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.accent,
  },
});
