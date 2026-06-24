#include <Arduino.h>

// Débitmètre connecté obligatoirement sur la broche D2 (interruption 0)
const int DEBITMETRE_PIN = 3; 

// Variables de comptage (déclarées "volatile" car modifiées dans l'interruption)
volatile unsigned long impulsions = 0; 

unsigned long tempsPrecedent = 0;
float debitLitreMin = 0.0;
float volumeTotalLitres = 0.0;

// Constante d'étalonnage du capteur (Facteur K)
const float FACTEUR_CALIBRATION = 7.5; 

// Fonction d'interruption (ISR) : Nettoyée pour l'Arduino Uno (sans IRAM_ATTR)
void compterImpulsions() {
  impulsions++;
}

void setup() {
  Serial.begin(9600);
  
  // Configuration de la broche avec la résistance de pull-up interne
  pinMode(DEBITMETRE_PIN, INPUT_PULLUP);
  
  // Attacher l'interruption : déclenchement sur le front descendant (FALLING)
  attachInterrupt(digitalPinToInterrupt(DEBITMETRE_PIN), compterImpulsions, FALLING);
  
  Serial.println("--- Test du Debitmetre Initialise sur Uno ---");
  tempsPrecedent = millis();
}

void loop() {
  // Calculer le débit toutes les 1 seconde (1000 millisecondes)
  if ((millis() - tempsPrecedent) > 1000) {
    
    // Bloquer temporairement les interruptions pour lire la variable de manière sécurisée
    noInterrupts();
    unsigned long copieImpulsions = impulsions;
    impulsions = 0; // Réinitialisation pour la seconde suivante
    interrupts(); // Réactiver les interruptions immédiatement
    
    unsigned long tempsEcoule = millis() - tempsPrecedent;
    tempsPrecedent = millis();
    
    // Calcul de la fréquence d'impulsion (Hz)
    float frequenceHz = (copieImpulsions * 1000.0) / tempsEcoule; 
    
    // Calcul du débit en Litres par minute (L/min)
    debitLitreMin = frequenceHz / FACTEUR_CALIBRATION;
    
    // Calcul du volume de liquide ayant traversé le capteur durant cet intervalle
    float volumeIntervalle = (debitLitreMin / 60.0) * (tempsEcoule / 1000.0);
    volumeTotalLitres += volumeIntervalle;
    
    // Affichage sur le moniteur série
    Serial.println("=================================");
    Serial.print("Frequence : ");     Serial.print(frequenceHz);       Serial.println(" Hz");
    Serial.print("Debit actuel : ");  Serial.print(debitLitreMin);     Serial.println(" L/min");
    Serial.print("Volume cumule : "); Serial.print(volumeTotalLitres, 3); Serial.println(" Litres");
  }
}