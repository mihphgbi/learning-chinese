import { AuthForm } from "../../components/common/auth-form";
import { getEnabledProviders } from "../../lib/auth-server";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [params, providers] = await Promise.all([searchParams, getEnabledProviders()]);
  return <AuthForm mode="login" enabledProviders={providers} oauthError={params.error === "oauth"} />;
}
