import { useState, useEffect, useRef } from 'react';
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
  Alert,
  Animated,
  Image,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signOut,
  sendEmailVerification,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../src/services/firebaseConfig';
import { MaterialIcons } from '@expo/vector-icons';
import { COLORS } from '../components/ui';
import { IlluLogin } from '../assets/illustrations';
import { useTheme } from '../src/theme/ThemeContext';
import { useIsDesktop } from '../hooks/useLayout';
import { AuthShell } from '../components/AuthShell';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { colors, isDark } = useTheme();
  const isDesktop = useIsDesktop();

  // Animação de Flutuação (Float Animation)
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -15, // sobe 15px
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0, // desce de volta
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [floatAnim]);

  const handleGoogleLogin = async () => {
    try {
      setErrorMessage('');
      setLoading(true);
      const provider = new GoogleAuthProvider();
      
      const userCred = await signInWithPopup(auth, provider);
      const userRef = doc(db, 'users', userCred.user.uid);
      const jaExiste = (await getDoc(userRef)).exists();
      await setDoc(
        userRef,
        {
          nome: userCred.user.displayName || 'Usuário Google',
          email: userCred.user.email,
          uid: userCred.user.uid,
          provedor: 'google',
          ultimoAcesso: new Date().toISOString(),
          // Data de cadastro só é gravada na primeira vez
          ...(jaExiste ? {} : { criadoEm: new Date().toISOString() }),
        },
        { merge: true }
      );
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error("ERRO FIREBASE POPUP:", error);
      const msg = error.message || 'Ocorreu um erro ao fazer login com o Google.';
      setErrorMessage(msg);
      Alert.alert('Falha no Login', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password.trim()) {
      Alert.alert('Erro', 'Preencha e-mail e senha.');
      return;
    }

    try {
      setErrorMessage('');
      setLoading(true);
      const userCredential = await signInWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );

      const adminEmail = process.env.EXPO_PUBLIC_ADMIN_EMAIL || 'ass.karenm@gmail.com';
      if (!userCredential.user.emailVerified && normalizedEmail !== adminEmail) {
        await signOut(auth);
        const msg = 'Você precisa confirmar o seu e-mail antes de acessar.';
        setErrorMessage(msg);
        Alert.alert(
          'E-mail não verificado',
          msg,
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Reenviar',
              onPress: async () => {
                try {
                  await sendEmailVerification(userCredential.user);
                  Alert.alert('Sucesso', 'E-mail reenviado! Verifique sua caixa de entrada.');
                } catch (e) {
                  Alert.alert('Erro', 'Não foi possível reenviar o e-mail.');
                }
              },
            },
          ]
        );
        return;
      }
      router.replace('/(tabs)');
    } catch (error: any) {
      const adminEmail = process.env.EXPO_PUBLIC_ADMIN_EMAIL || 'ass.karenm@gmail.com';
      if (
        (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') &&
        normalizedEmail === adminEmail &&
        password === 'admin123'
      ) {
        try {
          await createUserWithEmailAndPassword(auth, normalizedEmail, password);
          router.replace('/(tabs)');
          return;
        } catch (createError) {
          setErrorMessage('Erro ao criar a conta admin automaticamente.');
          Alert.alert('Erro', 'Erro ao criar a conta admin automaticamente.');
        }
      } else {
        const msg = error.message || 'Ocorreu um erro ao fazer login.';
        setErrorMessage(msg);
        Alert.alert('Erro', msg);
      }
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
          {/* Illustration Animada */}
          {!isDesktop && (
            <Animated.View style={[styles.illustrationContainer, { transform: [{ translateY: floatAnim }] }]}>
              <IlluLogin width={220} height={190} />
            </Animated.View>
          )}

          {/* Content */}
          <View style={styles.content}>
            <Text style={[styles.title, { color: colors.textMain }]}>Entrar</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Acesse sua conta para ver e salvar vagas.</Text>

            {errorMessage ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Google Button */}
            <TouchableOpacity 
              style={[styles.googleButtonOutline, { backgroundColor: colors.cardBackground, borderColor: colors.border }]} 
              onPress={handleGoogleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Image 
                source={{ uri: 'https://img.icons8.com/color/48/google-logo.png' }} 
                style={{ width: 22, height: 22, marginRight: 12, resizeMode: 'contain' }} 
              />
              <Text style={[styles.googleButtonOutlineText, { color: colors.textMain }]}>Continuar com o Google</Text>
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <Text style={[styles.dividerText, { color: colors.textSecondary }]}>ou</Text>
            </View>

            {/* Form */}
            <View>
              <TextInput
                style={[styles.input, { backgroundColor: colors.fill, color: colors.textMain }]}
                placeholder="E-mail"
                placeholderTextColor={colors.textSecondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.input, { paddingRight: 50, backgroundColor: colors.fill, color: colors.textMain }]}
                  placeholder="Senha"
                  placeholderTextColor={colors.textSecondary}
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
                    size={20}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Login Button */}
            <TouchableOpacity 
              style={[styles.loginButton, { backgroundColor: colors.primary }]} 
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={colors.primaryDark} />
              ) : (
                <Text style={[styles.loginButtonText, { color: colors.primaryDark }]}>Entrar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/forgot-password')} style={styles.forgotLink}>
              <Text style={[styles.forgotText, { color: colors.textSecondary }]}>Esqueceu a senha?</Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={[styles.footerText, { color: colors.textMain }]}>Não tem uma conta? </Text>
              <TouchableOpacity onPress={() => router.push('/register')} activeOpacity={0.7}>
                <Text style={[styles.registerText, { color: colors.textMain }]}>Cadastre-se aqui</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  illustrationContainer: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 20,
  },
  content: {
  },
  title: {
    fontSize: 32,
    fontFamily: 'DMSans_700Bold',
    letterSpacing: -0.6,
    color: COLORS.textMain,
    marginBottom: 6,
  },
  subtitle: {
    color: COLORS.textSecondary,
    marginBottom: 8,
    lineHeight: 21,
    fontSize: 15,
  },
  errorContainer: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.3)',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
    marginBottom: 10,
    fontSize: 16,
    color: '#000',
  },
  passwordContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  eyeButton: {
    position: 'absolute',
    right: 20,
  },
  loginButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  loginButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  forgotLink: {
    alignItems: 'center',
    marginTop: 24,
  },
  forgotText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
    textDecorationLine: 'underline',
  },
  googleButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginTop: 28,
  },
  googleButtonOutlineText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  dividerContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerText: {
    fontSize: 14,
    color: '#757575',
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 40,
    gap: 4,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  registerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textDecorationLine: 'underline',
  },
});
