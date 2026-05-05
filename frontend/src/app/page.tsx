import Link from "next/link";
import { UserMenu } from "@/features/auth/components/UserMenu";
import { Logo } from "@/components/shared/Logo";
import { Droplets, Thermometer, Flower } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F5F0E8" }}>
      <header style={{ backgroundColor: "#1E4D2B" }}>
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <Logo width={120} height={82} />
          </Link>
          <UserMenu />
        </div>
      </header>

      <main>
        <section className="py-24" style={{ backgroundColor: "#1E4D2B" }}>
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-5xl font-bold mb-6 text-white">
              Monitoring Intelligent pour Votre Jardin
            </h2>
            <p className="text-xl mb-10 text-white/90 max-w-2xl mx-auto">
              Surveillez l&apos;humidité du sol, la température et bien plus encore.
              Automatisez l&apos;irrigation pour un jardin toujours en bonne santé.
            </p>
            <div className="flex gap-6 justify-center">
              <Link
                href="/register"
                className="px-8 py-4 rounded-lg font-semibold text-lg transition-transform hover:scale-105"
                style={{ backgroundColor: "#C4732A", color: "white" }}
              >
                Commencer gratuitement
              </Link>
              <Link
                href="/login"
                className="px-8 py-4 rounded-lg font-semibold text-lg border-2 border-white/30 text-white hover:bg-white/10 transition-colors"
                style={{ borderColor: "rgba(255,255,255,0.3)", color: "white" }}
              >
                Se connecter
              </Link>
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-8">
              <div className="p-8 rounded-xl shadow-lg" style={{ backgroundColor: "white" }}>
                <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "#A8C97F" }}>
                  <Thermometer className="w-7 h-7" style={{ color: "#173A1F" }} />
                </div>
                <h3 className="text-xl font-bold mb-3" style={{ color: "#1E4D2B" }}>Capteurs de Température</h3>
                <p className="text-zinc-600">
                  Surveillez la température en temps réel pour optimiser la croissance de vos plantes.
                </p>
              </div>
              <div className="p-8 rounded-xl shadow-lg" style={{ backgroundColor: "white" }}>
                <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "#A8C97F" }}>
                  <Droplets className="w-7 h-7" style={{ color: "#173A1F" }} />
                </div>
                <h3 className="text-xl font-bold mb-3" style={{ color: "#1E4D2B" }}>Humidité du Sol</h3>
                <p className="text-zinc-600">
                  Know exactly when to water your garden with precision soil moisture sensors.
                </p>
              </div>
              <div className="p-8 rounded-xl shadow-lg" style={{ backgroundColor: "white" }}>
                <div className="w-14 h-14 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "#A8C97F" }}>
                  <Flower className="w-7 h-7" style={{ color: "#173A1F" }} />
                </div>
                <h3 className="text-xl font-bold mb-3" style={{ color: "#1E4D2B" }}>Irrigation Automatique</h3>
                <p className="text-zinc-600">
                  Programmez l&apos;irrigation automatique basée sur les données des capteurs.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20" style={{ backgroundColor: "#173A1F" }}>
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold mb-6 text-white">Prêt à démarrer?</h2>
            <p className="text-xl text-white/80 mb-10 max-w-xl mx-auto">
              Rejoignez SmartGarden et prenez soin de votre jardin comme un pro.
            </p>
            <Link
              href="/register"
              className="inline-block px-8 py-4 rounded-lg font-semibold text-lg"
              style={{ backgroundColor: "#C4732A", color: "white" }}
            >
              Créer un compte gratuit
            </Link>
          </div>
        </section>
      </main>

      <footer className="py-8" style={{ backgroundColor: "#1E4D2B" }}>
        <div className="container mx-auto px-4 text-center text-sm text-white/60">
          <p>© 2026 SmartGarden. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}