#include <SPI.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BMP280.h>

// Définition de la broche Chip Select (CS) pour le protocole SPI
#define BMP_CS 10

// Définition de la pression moyenne locale au niveau de la mer (en hPa)
#define SEALEVELPRESSURE_HPA (1013.25)

// Initialisation de l'objet en mode SPI Matériel (Hardware SPI)
// On lui passe uniquement la broche CS, il sait qu'il doit utiliser D11, D12, D13.
Adafruit_BMP280 bmp(BMP_CS); 

void setup() {
  Serial.begin(9600);
  while(!Serial); // Attente de l'ouverture du moniteur série
  
  Serial.println(F("--- Test du Barometre BMP280 en mode SPI ---"));

  // Démarrage du capteur en mode SPI
  // Contrairement à l'I2C, il n'y a pas d'adresse (0x76/0x77) à spécifier !
  if (!bmp.begin()) {
    Serial.println(F("Erreur : Impossible de trouver un capteur BMP280 valide en SPI !"));
    Serial.println(F("Verifiez votre cablage : CS=10, MOSI=11, MISO=12, SCK=13."));
    while (1) delay(10); // Arrêt de sécurité
  }

  /* Configuration pour des variations rapides (Haute résolution) */
  bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,     /* Mode de fonctionnement */
                  Adafruit_BMP280::SAMPLING_X1,     /* Température : Suréchantillonnage léger pour aller vite */
                  Adafruit_BMP280::SAMPLING_X4,     /* Pression : Bon compromis vitesse / bruit */
                  Adafruit_BMP280::FILTER_X4,       /* Filtrage plus faible pour voir les variations instantanées */
                  Adafruit_BMP280::STANDBY_MS_1);   /* Temps d'attente minimal (1 ms) entre les mesures */

  Serial.println(F("Capteur BMP280 SPI configure avec succes !"));
  Serial.println("=========================================");
}

void loop() {
  // Lecture instantanée des données via le bus SPI
  float temperature = bmp.readTemperature();
  float pression = bmp.readPressure() / 100.0F; // Conversion en hPa
  float altitude = bmp.readAltitude(SEALEVELPRESSURE_HPA);

  // Affichage sur le moniteur série
  Serial.print(F("Temp = "));     Serial.print(temperature, 2); Serial.print(F(" *C \t"));
  Serial.print(F("Press = "));    Serial.print(pression, 2);    Serial.print(F(" hPa \t"));
  Serial.print(F("Alt = "));      Serial.print(altitude, 1);    Serial.println(F(" m"));

  // Petit délai de 100ms pour ne pas surcharger totalement ton écran PC,
  // mais tu peux le baisser pour voir la vitesse pure du protocole.
  delay(1000);
}