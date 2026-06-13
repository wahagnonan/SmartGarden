import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { SocialLoginButtons } from "@/features/auth/components/SocialLoginButtons";

function RegisterFormWrapper() {
  return (
    <div className="space-y-6">
      <RegisterForm />
      
      <div className="relative py-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-outline-variant" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-surface-container-lowest px-3 text-on-surface-variant uppercase tracking-wider font-semibold">
            ou continuer avec
          </span>
        </div>
      </div>
      
      <SocialLoginButtons />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-primary-fixed/20 rounded-full blur-[150px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[40%] h-[40%] bg-secondary-container/20 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="relative z-10 w-full max-w-md p-6 sm:p-8">
        {/* Glassmorphism Card */}
        <div className="bg-white/80 backdrop-blur-xl border border-white/40 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="p-8">
            <div className="text-center mb-8">
              <Link href="/">
                <Image
                  src="/logo.svg"
                  alt="SmartGarden"
                  width={220}
                  height={64}
                  className="h-16 w-auto mx-auto"
                  priority
                />
              </Link>
              <h2 className="text-2xl font-bold text-on-surface mt-6">Créer un compte</h2>
              <p className="text-on-surface-variant mt-2">
                Rejoignez SmartGarden pour gérer votre jardin
              </p>
            </div>
            
            <Suspense fallback={<div className="text-center py-4">Chargement...</div>}>
              <RegisterFormWrapper />
            </Suspense>
            
            <div className="text-center mt-8">
              <p className="text-on-surface-variant text-sm">
                Déjà un compte?{" "}
                <Link href="/login" className="text-primary font-semibold hover:underline">
                  Se connecter
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
