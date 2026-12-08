import { AuthForm } from "../../components/common/auth-form";
import { getEnabledProviders } from "../../lib/auth-server";

export default async function RegisterPage() {
  return <AuthForm mode="register" enabledProviders={await getEnabledProviders()} />;
}
