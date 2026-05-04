import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { completeGoogleAuth, setAccessToken } from "@/services/api";

interface PageProps {
  searchParams: Promise<{ code?: string; error?: string }>;
}

export default async function GoogleCallbackPage(props: PageProps) {
  const searchParams = await props.searchParams;
  const code = searchParams?.code;
  const router = useRouter();

  useEffect(() => {
    if (code) {
      completeGoogleAuth(code)
        .then(() => {
          router.push("/dashboard");
        })
        .catch(() => {
          router.push("/login?error=auth_failed");
        });
    } else {
      router.push("/login?error=no_code");
    }
  }, [code, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Authentification en cours...</p>
    </div>
  );
}