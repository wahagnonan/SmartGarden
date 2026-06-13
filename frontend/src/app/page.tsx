import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Thermometer, Droplets, Leaf, ArrowRight, CheckCircle2 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-green-50/30">
      {/* Navigation */}
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-lg border-b border-border/40">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.svg"
              alt="SmartGarden"
              width={180}
              height={48}
              className="h-12 w-auto"
              priority
            />
          </Link>
          
          <nav className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-muted-foreground hover:text-primary transition-colors">
              Fonctionnalités
            </a>
            <a href="#pricing" className="text-muted-foreground hover:text-primary transition-colors">
              Tarifs
            </a>
            <a href="#about" className="text-muted-foreground hover:text-primary transition-colors">
              À propos
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" className="text-primary">
                Connexion
              </Button>
            </Link>
            <Link href="/register">
              <Button className="bg-green-600 hover:bg-green-700">
                Commencer gratuitement
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative py-24 overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=1600')] bg-cover bg-center opacity-[0.03]" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background" />
          
          <div className="container mx-auto px-6 relative">
            <div className="max-w-3xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                Solution de monitoring dernière génération
              </div>
              
              <h1 className="text-5xl md:text-6xl font-extrabold text-primary mb-6 tracking-tight">
                Transformez Votre Serre{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-green-600">
                  Intelligent
                </span>
              </h1>
              
              <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
                SmartGarden combine capteurs intelligents et analyse de données pour optimiser 
                chaque aspect de vos cultures. Surveillance en temps réel, automatisation et analytics.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/register">
                  <Button size="lg" className="bg-green-600 hover:bg-green-700 px-8 h-12 text-base">
                    Essai gratuit
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" size="lg" className="px-8 h-12 text-base border-primary text-primary hover:bg-primary/5">
                    Se connecter
                  </Button>
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-20 max-w-4xl mx-auto">
              {[
                { value: "40%", label: "Économie d'eau" },
                { value: "99.9%", label: "Uptime" },
                { value: "24/7", label: "Surveillance" },
                { value: "500+", label: "Utilisateurs" },
              ].map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="text-3xl font-bold text-primary mb-1">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-24 bg-muted/30">
          <div className="container mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
                Tout ce dont vous avez besoin
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Une suite complète d&apos;outils pour gérer vos serres efficacement
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <CardContent className="p-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-100 to-green-50 flex items-center justify-center mb-6">
                    <Thermometer className="w-7 h-7 text-green-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-3">
                    Contrôle Climatique
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Surveillance continue de la température, humidité et lumière. 
                    Alertes instantanées et ajustements automatiques.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <CardContent className="p-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center mb-6">
                    <Droplets className="w-7 h-7 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-3">
                    Irrigation Intelligente
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Systèmes d&apos;arrosage automatisés basés sur les besoins réels
                    de vos plantes. Économisez l&apos;eau sans compromis.
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border/50 bg-card/50 backdrop-blur-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
                <CardContent className="p-8">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center mb-6">
                    <Leaf className="w-7 h-7 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-primary mb-3">
                    Analytics Avancé
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Tableaux de bord détaillés et rapports predictive. 
                    Optimisez vos rendements grâce aux données.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-24">
          <div className="container mx-auto px-6">
            <div className="grid md:grid-cols-2 gap-16 items-center max-w-5xl mx-auto">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-primary mb-6">
                  Pourquoi choisir SmartGarden ?
                </h2>
                <div className="space-y-6">
                  {[
                    "Installation rapide et intuitive",
                    "Compatible avec tous types de serres",
                    "Support technique dédié",
                    "Mises à jour régulières",
                    "Sécurité des données renforcée",
                  ].map((benefit, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-muted-foreground">{benefit}</span>
                    </div>
                  ))}
                </div>
                
                <Link href="/register">
                  <Button className="mt-8 bg-primary hover:bg-primary/90">
                    Créer un compte gratuitement
                  </Button>
                </Link>
              </div>

              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-green-500/20 rounded-3xl blur-3xl" />
                <div className="relative bg-card rounded-2xl p-8 border border-border/50 shadow-xl">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                          <Thermometer className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <div className="font-medium text-primary">Température</div>
                          <div className="text-sm text-muted-foreground">Serre principale</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">24°C</div>
                        <div className="text-xs text-green-600">Optimal</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <Droplets className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium text-primary">Humidité</div>
                          <div className="text-sm text-muted-foreground">Sol</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">65%</div>
                        <div className="text-xs text-green-600">Optimal</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                          <Leaf className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div>
                          <div className="font-medium text-primary">Plantes</div>
                          <div className="text-sm text-muted-foreground">Actives</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">12</div>
                        <div className="text-xs text-green-600">Saines</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 bg-primary relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=1600')] bg-cover bg-center opacity-10" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/95 to-primary/90" />
          
          <div className="container mx-auto px-6 relative text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Prêt à transformer vos cultures ?
            </h2>
            <p className="text-xl text-white/80 mb-10 max-w-2xl mx-auto">
              Rejoignez des centaines de professionnels qui font confiance à SmartGarden 
              pour optimiser leurs serres.
            </p>
            <Link href="/register">
              <Button size="lg" className="bg-white text-primary hover:bg-white/90 px-10 h-12 text-base font-semibold">
                Commencer maintenant
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-muted/50 border-t border-border py-12">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <Image
              src="/logo.svg"
              alt="SmartGarden"
              width={140}
              height={32}
              className="h-8 w-auto"
            />
            <div className="flex items-center gap-8 text-sm text-muted-foreground">
              <a href="#" className="hover:text-primary transition-colors">Mentions légales</a>
              <a href="#" className="hover:text-primary transition-colors">Contact</a>
              <a href="#" className="hover:text-primary transition-colors">Confidentialité</a>
            </div>
            <div className="text-sm text-muted-foreground">
              © 2026 SmartGarden. Tous droits réservés.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
