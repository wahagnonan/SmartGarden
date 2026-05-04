"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { completeGoogleAuth } from "@/services/api";

export function GoogleCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get("code");
    
    if (code) {
      completeGoogleAuth(code)
        .then(() => {
          router.push("/dashboard");
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : "Auth failed");
        });
    } else {
      setError("No authorization code");
    }
  }, [searchParams, router]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">Erreur: {error}</p>
          <a href="/login" className="text-blue-600 hover:underline">
            Retour à la connexion
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Authentification en cours...</p>
    </div>
  );
}