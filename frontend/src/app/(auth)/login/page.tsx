import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { SocialLoginButtons } from "@/features/auth/components/SocialLoginButtons";

function LoginFormWrapper() {
  return (
    <>
      <LoginForm />
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="bg-white px-2 text-zinc-500">Ou continuer avec</span>
        </div>
      </div>
      <SocialLoginButtons />
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <div className="w-full max-w-md space-y-8 p-8 bg-white rounded-lg shadow">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Connexion</h2>
          <p className="text-zinc-600 mt-2">SmartGarden</p>
        </div>
        
        <Suspense fallback={<div>Chargement...</div>}>
          <LoginFormWrapper />
        </Suspense>
        
        <p className="text-center text-sm">
          Pas de compte?{" "}
          <Link href="/register" className="text-blue-600 hover:underline">
            S&apos;inscrire
          </Link>
        </p>
      </div>
    </div>
  );
}