import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { SocialLoginButtons } from "@/features/auth/components/SocialLoginButtons";

function LoginFormWrapper() {
  return (
    <div className="space-y-4">
      <LoginForm />
      
      <div className="relative py-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-base-200" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-base-100 px-2 text-base-content/50">ou continuer avec</span>
        </div>
      </div>
      
      <SocialLoginButtons />
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200">
      <div className="w-full max-w-md p-6 sm:p-8">
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <div className="text-center mb-6">
              <Link href="/" className="text-2xl font-bold">
                <span className="text-primary">Smart</span>Garden
              </Link>
              <h2 className="text-xl font-semibold mt-4">Connexion</h2>
              <p className="text-base-content/60 text-sm mt-1">
                Connectez-vous pour accéder à votre jardin
              </p>
            </div>
            
            <Suspense fallback={<div className="text-center py-4">Chargement...</div>}>
              <LoginFormWrapper />
            </Suspense>
            
            <p className="text-center text-sm mt-6">
              <span className="text-base-content/60">Pas de compte?</span>{" "}
              <Link href="/register" className="text-primary font-medium hover:underline">
                Créer un compte
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}