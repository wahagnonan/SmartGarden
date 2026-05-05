"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/shared/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ApiError {
  non_field_errors?: string[];
  detail?: string;
  [key: string]: string[] | string | undefined;
}

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  function getErrorMessage(err: unknown): string {
    if (err instanceof Error) {
      const errorStr = err.message.toLowerCase();
      
      if (errorStr.includes("no active account")) {
        return "Aucun compte actif trouvé avec ces identifiants. Vérifiez votre nom d'utilisateur ou créez un compte.";
      }
      if (errorStr.includes("invalid credentials")) {
        return "Nom d'utilisateur ou mot de passe incorrect.";
      }
      if (errorStr.includes("cannot authenticate")) {
        return "Impossible de vous authentifier. Veuillez vérifier vos identifiants.";
      }
      
      try {
        const parsed = JSON.parse(err.message) as ApiError;
        if (parsed.non_field_errors && parsed.non_field_errors.length > 0) {
          return String(parsed.non_field_errors[0]);
        }
        if (parsed.detail) return String(parsed.detail);
      } catch {}
    }
    return "Nom d'utilisateur ou mot de passe incorrect.";
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    if (!username.trim() || !password.trim()) {
      setError("Veuillez remplir tous les champs.");
      setIsLoading(false);
      return;
    }

    try {
      await login(username, password);
      router.push("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 text-sm text-red-600 bg-red-50 rounded border border-red-200">
          {error}
        </div>
      )}
      
      <div className="space-y-2">
        <Label htmlFor="username">Nom d&apos;utilisateur</Label>
        <Input 
          id="username" 
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="votre nom d'utilisateur"
          required 
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="password">Mot de passe</Label>
        <Input 
          id="password" 
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required 
        />
      </div>

      <div className="text-center">
        <Link href="/forgot-password" className="text-sm text-primary hover:underline">
          Mot de passe oublié?
        </Link>
      </div>
      
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
        style={{ backgroundColor: 'var(--sg-primary)' }}
      >
        {isLoading ? "Connexion..." : "Se connecter"}
      </button>
    </form>
  );
}