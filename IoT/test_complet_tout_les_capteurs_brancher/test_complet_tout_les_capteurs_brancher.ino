#include <SPI.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BMP280.h>
#include "DHT.h"

// Définition des broches numériques et analogiques
const int PIN_FLOTTEUR = 2;     // Flotteur sur la broche numérique 2
const int PIN_DEBITMETRE = 3;   // Débitmètre sur la broche numérique 3
const int PIN_DHT = 6;          // Capteur DHT sur la broche numérique 6
#define BMP_CS 10               // Chip Select (CS) du BMP280 sur la broche 10
const int PIN_HUMIDITE_SOL = A0; // Capteur d'humidité du sol sur la broche analogique A0

// Configuration du type de capteur DHT
#define DHTTYPE DHT22   // Laissez DHT22 ou changez en DHT11 selon votre modèle
DHT dht(PIN_DHT, DHTTYPE);

// Configuration du BMP280 en mode SPI Matériel (utilise D11, D12, D13 de l'Arduino Nano)
Adafruit_BMP280 bmp(BMP_CS); 
#define SEALEVELPRESSURE_HPA (1013.25) // Pression moyenne locale au niveau de la mer

// Variables pour le débitmètre
volatile unsigned long impulsions = 0;
unsigned long tempsPrecedent = 0;
float debitLitreParMin = 0.0;

// Valeurs d'étalonnage pour le capteur d'humidité du sol
const int VALEUR_SEC = 250;    // Valeur brute lue à l'air sec
const int VALEUR_HUMIDE = 600; // Valeur brute lue dans l'eau

// Fonction d'interruption (ISR) pour le débitmètre
void compteurImpulsions() {
  impulsions++;
}

void setup() {
  // Initialisation du moniteur série à 115200 baud
  Serial.begin(115200);
  while(!Serial); // Attente de l'ouverture du moniteur série
  
  // Configuration des broches
  pinMode(PIN_FLOTTEUR, INPUT_PULLUP);
  pinMode(PIN_DEBITMETRE, INPUT_PULLUP);
  pinMode(PIN_HUMIDITE_SOL, INPUT);
  
  // Initialisation du DHT
  dht.begin();
  
  // Initialisation du BMP280 en SPI
  if (!bmp.begin()) {
    Serial.println(F("Erreur : Impossible de trouver un capteur BMP280 valide en SPI !"));
    Serial.println(F("Vérifiez le câblage BMP280 : CS=10, MOSI=11, MISO=12, SCK=13"));
    while (1) delay(10); // Arrêt de sécurité si le BMP280 est introuvable
  }

  /* Configuration du BMP280 pour des variations rapides */
  bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,     
                  Adafruit_BMP280::SAMPLING_X1,     
                  Adafruit_BMP280::SAMPLING_X4,     
                  Adafruit_BMP280::FILTER_X4,       
                  Adafruit_BMP280::STANDBY_MS_1);   
  
  // Attachement de l'interruption pour le débitmètre
  attachInterrupt(digitalPinToInterrupt(PIN_DEBITMETRE), compteurImpulsions, RISING);
  
  Serial.println("--- Début du test multi-capteurs complet sur Arduino Nano ---");
}

void loop() {
  unsigned long tempsActuel = millis();
  
  // Toutes les 1 seconde (1000 ms), on relève et on affiche tous les capteurs
  if (tempsActuel - tempsPrecedent >= 1000) {
    
    // --- 1. LECTURE DU DÉBITMÈTRE ---
    detachInterrupt(digitalPinToInterrupt(PIN_DEBITMETRE)); // Pause de l'interruption pour le calcul
    
    // Calcul du débit (Formule standard YF-S201)
    debitLitreParMin = (float)impulsions / 7.5;
    
    Serial.print("Débit : ");
    Serial.print(debitLitreParMin);
    Serial.print(" L/min (Impulsions : ");
    Serial.print(impulsions);
    Serial.println(")");
    
    impulsions = 0; // Réinitialisation du compteur
    tempsPrecedent = tempsActuel;
    
    attachInterrupt(digitalPinToInterrupt(PIN_DEBITMETRE), compteurImpulsions, RISING); // Reprise de l'interruption
    
    // --- 2. LECTURE DU FLOTTEUR ---
    int etatFlotteur = digitalRead(PIN_FLOTTEUR);
    
    Serial.print("État du flotteur : ");
    if (etatFlotteur == LOW) {
      Serial.println("CONTACT FERMÉ (Cuve Pleine / Niveau OK)");
    } else {
      Serial.println("CONTACT OUVERT (Cuve Vide / Alerte)");
    }
    
    // --- 3. LECTURE DE L'HUMIDITÉ DU SOL ---
    int valeurBruteSol = analogRead(PIN_HUMIDITE_SOL);
    int pourcentageHumidite = map(valeurBruteSol, VALEUR_SEC, VALEUR_HUMIDE, 0, 100);
    pourcentageHumidite = constrain(pourcentageHumidite, 0, 100);
    
    Serial.print("Humidité du sol : ");
    Serial.print(pourcentageHumidite);
    Serial.print("% (Valeur brute A0 : ");
    Serial.print(valeurBruteSol);
    Serial.println(")");
    
    // --- 4. LECTURE DU DHT (TEMPÉRATURE & HUMIDITÉ DE L'AIR) ---
    float humiAir = dht.readHumidity();
    float tempAir = dht.readTemperature();
    
    if (isnan(humiAir) || isnan(tempAir)) {
      Serial.println("Erreur de lecture du capteur DHT !");
    } else {
      Serial.print("DHT22 -> Temp : ");
      Serial.print(tempAir, 1);
      Serial.print("°C  |  Humidité Air : ");
      Serial.print(humiAir, 1);
      Serial.println("%");
    }
    
    // --- 5. LECTURE DU BMP280 (PRESSION, ALTITUDE & TEMPÉRATURE SECONDAIRE) ---
    float tempBMP = bmp.readTemperature();
    float pression = bmp.readPressure() / 100.0F; // Conversion en hPa
    float altitude = bmp.readAltitude(SEALEVELPRESSURE_HPA);

    Serial.print("BMP280 -> Temp : ");
    Serial.print(tempBMP, 1);
    Serial.print("°C  |  Pression : ");
    Serial.print(pression, 1);
    Serial.print(" hPa  |  Alt : ");
    Serial.print(altitude, 1);
    Serial.println(" m");
    
    // Séparateur visuel dans le moniteur série
    Serial.println("-----------------------------------------------------------------");
  }
}