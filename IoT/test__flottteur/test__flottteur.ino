#include <Arduino.h>

// Définition de la broche du flotteur
const int FLOTTEUR_PIN = 2; 

// Utilisation de la LED interne de l'Arduino Uno (Broche 13)
const int LED_INTERNE = LED_BUILTIN; 

void setup() {
  // Initialisation du moniteur série pour voir l'état sur le PC
  Serial.begin(9600);
  
  // Configuration de la broche en entrée avec résistance de PULL-UP interne.
  // Cela force la broche à 5V quand le flotteur est ouvert.
  pinMode(FLOTTEUR_PIN, INPUT_PULLUP);
  
  // Configuration de la LED interne en sortie
  pinMode(LED_INTERNE, OUTPUT);
  
  Serial.println("--- Test du Capteur Flotteur Initialise ---");
}

void loop() {
  // Lecture de l'état du flotteur
  int etatFlotteur = digitalRead(FLOTTEUR_PIN);
  
  // ATTENTION : Avec INPUT_PULLUP, la logique est inversée :
  // - LOW  (0) = Le flotteur est fermé (le courant passe vers le GND)
  // - HIGH (1) = Le flotteur est ouvert (le courant ne passe pas)
  
  if (etatFlotteur == LOW) {
    // Le flotteur a basculé (ex: niveau d'eau atteint ou cuve pleine selon le sens)
    digitalWrite(LED_INTERNE, HIGH); // Allume la LED
    Serial.println("Statut : Flotteur ACTIVE (Contact FERME / Niveau atteint)");
  } 
  else {
    // Le flotteur est au repos
    digitalWrite(LED_INTERNE, LOW);  // Éteint la LED
    Serial.println("Statut : Flotteur EN REPOS (Contact OUVERT)");
  }
  
  // Petit délai de 200ms pour stabiliser l'affichage et éviter de surcharger le moniteur
  delay(200);
}