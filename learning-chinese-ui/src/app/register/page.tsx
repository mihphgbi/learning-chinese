import { AuthScreen } from "../../components/common/auth-screen";
import { getEnabledProviders } from "../../lib/auth-server";

export default async function RegisterPage() {
  return <AuthScreen mode="register" enabledProviders={await getEnabledProviders()} />;
}
