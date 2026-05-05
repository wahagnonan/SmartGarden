"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/services/password";

interface ApiError {
  email?: string[];
  non_field_errors?: string[];
  [key: string]: string[] | string | undefined;
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      try {
        const parsed = JSON.parse(error.message) as ApiError;
        if (parsed.email && parsed.email.length > 0) return String(parsed.email[0]);
        if (parsed.non_field_errors && parsed.non_field_errors.length > 0) return String(parsed.non_field_errors[0]);
        if (parsed.detail) return String(parsed.detail);
      } catch {}
    }
    return "Une erreur inattendue s'est produite. Veuillez réessayer plus tard.";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    if (!email.trim()) {
      setMessage({
        type: "error",
        text: "Veuillez entrer une adresse email valide.",
      });
      setIsLoading(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setMessage({
        type: "error",
        text: "L'adresse email n'est pas au bon format (exemple: nom@domaine.com).",
      });
      setIsLoading(false);
      return;
    }

    try {
      await requestPasswordReset(email);
      setMessage({
        type: "success",
        text: "Si cet email existe dans notre système, un lien de réinitialisation vous a été envoyé. Veuillez vérifier votre boîte de réception (et vos spams).",
      });
      setEmail("");
    } catch (error) {
      setMessage({
        type: "error",
        text: getErrorMessage(error),
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "var(--sg-background)" }}>
      <Card className="w-full max-w-md mx-4 shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-xl">Mot de passe oublié?</CardTitle>
          <CardDescription>
            Entrez votre email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="votre@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {message && (
              <div
                className={`p-3 text-sm rounded ${
                  message.type === "success"
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {message.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {isLoading ? "Envoi en cours..." : "Envoyer le lien"}
            </button>
          </form>

          <p className="text-center text-sm">
            <Link href="/login" className="text-primary font-medium hover:underline">
              ← Retour à la connexion
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}