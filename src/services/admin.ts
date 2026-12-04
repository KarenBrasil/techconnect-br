// E-mail da conta administradora. A proteção real dos dados fica nas
// regras do Firestore (firestore.rules), que usam este mesmo e-mail.
export const ADMIN_EMAIL = (process.env.EXPO_PUBLIC_ADMIN_EMAIL || 'ass.karenm@gmail.com').toLowerCase();

export const isAdminUser = (user: { email?: string | null } | null | undefined): boolean =>
  !!user?.email && user.email.toLowerCase() === ADMIN_EMAIL;
