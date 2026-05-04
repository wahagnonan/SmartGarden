import Link from "next/link";
import { UserMenu } from "@/features/auth/components/UserMenu";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold">SmartGarden</h1>
          <UserMenu />
        </div>
      </header>

      <main>
        <section className="py-20 bg-gradient-to-b from-zinc-50 to-white">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-4xl font-bold mb-4">
              Monitoring Intelligent pour Votre Jardin
            </h2>
            <p className="text-lg text-zinc-600 mb-8 max-w-2xl mx-auto">
              Surveillez l&apos;humidité du sol, la température et bien plus encore.
              Automatisez l&apos;irrigation pour un jardin toujours en bonne santé.
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                href="/register"
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Commencer gratuitement
              </Link>
              <Link
                href="/login"
                className="px-6 py-3 border border-zinc-300 rounded-lg hover:bg-zinc-50"
              >
                Se connecter
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-8">
              <div className="p-6 border rounded-lg">
                <div className="text-2xl mb-3">🌡️</div>
                <h3 className="text-lg font-semibold mb-2">Capteurs de Température</h3>
                <p className="text-zinc-600">
                  Surveillez la température en temps réel pour optimiser la croissance de vos plantes.
                </p>
              </div>
              <div className="p-6 border rounded-lg">
                <div className="text-2xl mb-3">💧</div>
                <h3 className="text-lg font-semibold mb-2">Humidité du Sol</h3>
                <p className="text-zinc-600">
                 Know exactly when to water your garden with precision soil moisture sensors.
                </p>
              </div>
              <div className="p-6 border rounded-lg">
                <div className="text-2xl mb-3">🚿</div>
                <h3 className="text-lg font-semibold mb-2">Irrigation Automatique</h3>
                <p className="text-zinc-600">
                  Programmez l&apos;irrigation automatique basée sur les données des capteurs.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-zinc-50">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold mb-4">Prêt à démarrer?</h2>
            <p className="text-zinc-600 mb-8">
              Rejoignez SmartGarden et prenez soin de votre jardin comme un pro.
            </p>
            <Link
              href="/register"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Créer un compte gratuit
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-zinc-500">
          <p>© 2026 SmartGarden. Tous droits réservés.</p>
        </div>
      </footer>
    </div>
  );
}