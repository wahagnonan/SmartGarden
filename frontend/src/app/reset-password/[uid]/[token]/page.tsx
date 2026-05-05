"use client";

import { useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { confirmPasswordReset } from "@/services/password";

type Props = {
  params: Promise<{ uid: string; token: string }>;
};

interface ApiError {
  new_password?: string[];
  re_new_password?: string[];
  non_field_errors?: string[];
  detail?: string;
  [key: string]: string[] | string | undefined;
}

export default function ResetPasswordPage({ params }: Props) {
  const { uid, token } = use(params);
  const router = useRouter();
  
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  function getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      try {
        const parsed = JSON.parse(error.message) as ApiError;
        
        if (parsed.new_password && parsed.new_password.length > 0) {
          const passwordError = parsed.new_password[0];
          
          const errorTranslations: Record<string, string> = {
            "The password is too similar to the email address.": "Le mot de passe ne doit pas être similaire à votre adresse email.",
            "This password is too short. It must contain at least 8 characters.": "Le mot de passe doit contenir au moins 8 caractères.",
            "The password must contain at least 8 characters.": "Le mot de passe doit contenir au moins 8 caractères.",
            "This password is too common.": "Ce mot de passe est trop courant. Veuillez choisir un mot de passe plus sécurisé.",
            "The password is too similar to the username.": "Le mot de passe ne doit pas être similaire à votre nom d'utilisateur.",
          };
          
          return errorTranslations[passwordError] || passwordError;
        }
        
        if (parsed.re_new_password && parsed.re_new_password.length > 0) {
          return String(parsed.re_new_password[0]);
        }
        
        if (parsed.non_field_errors && parsed.non_field_errors.length > 0) {
          return String(parsed.non_field_errors[0]);
        }
        
        if (parsed.detail) return String(parsed.detail);
        
      } catch {}
    }
    return "Une erreur inattendue s'est produite. Le lien peut être invalide ou expiré.";
  }

  function validatePassword(password: string): string | null {
    if (!password) return "Le mot de passe est requis.";
    if (password.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      setMessage({ type: "error", text: passwordError });
      setIsLoading(false);
      return;
    }

    if (!confirmPassword) {
      setMessage({ type: "error", text: "Veuillez confirmer votre mot de passe." });
      setIsLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "Les mots de passe ne correspondent pas. Veuillez les rendre identiques." });
      setIsLoading(false);
      return;
    }

    if (newPassword.toLowerCase().includes("@") || newPassword.toLowerCase().includes(uid.toLowerCase())) {
      setMessage({ type: "error", text: "Le mot de passe ne doit pas contenir votre email." });
      setIsLoading(false);
      return;
    }

    try {
      await confirmPasswordReset(uid, token, newPassword, confirmPassword);
      setMessage({
        type: "success",
        text: "Mot de passe réinitialisé avec succès! Redirection vers la page de connexion...",
      });
      setTimeout(() => router.push("/login"), 3000);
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
          <CardTitle className="text-xl">Nouveau mot de passe</CardTitle>
          <CardDescription>
            Créez un mot de passe sécurisé pour votre compte.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nouveau mot de passe</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                placeholder="minimum 8 caractères"
              />
              <p className="text-xs text-muted-foreground">
                Minimum 8 caractères, différent de votre email
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmer le mot de passe</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                placeholder="répétez le mot de passe"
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
              {isLoading ? "Réinitialisation en cours..." : "Réinitialiser le mot de passe"}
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