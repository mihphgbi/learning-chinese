import { AuthScreen } from "../../components/common/auth-screen";
import { getEnabledProviders } from "../../lib/auth-server";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [params, providers] = await Promise.all([searchParams, getEnabledProviders()]);
  return <AuthScreen mode="login" enabledProviders={providers} oauthError={params.error === "oauth"} />;
}
