import { redirect } from 'next/navigation';
import { esAdmin } from '@/lib/auth';
import LoginForm from './LoginForm';

// El guard vive en el servidor: si no hay sesión válida, mostramos el
// login en vez del panel. No basta ocultar en el cliente.
export default async function AdminLayout({ children }) {
  const autenticada = await esAdmin();
  if (!autenticada) return <LoginForm />;
  return children;
}
