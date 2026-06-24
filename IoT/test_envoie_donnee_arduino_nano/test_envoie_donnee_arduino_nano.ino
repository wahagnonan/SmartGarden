#include <SPI.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BMP280.h>
#include "DHT.h"

const int PIN_FLOTTEUR = 2;     
const int PIN_DEBITMETRE = 3;   
const int PIN_DHT = 6;          
#define BMP_CS 10               
const int PIN_HUMIDITE_SOL = A0; 

#define DHTTYPE DHT22   
DHT dht(PIN_DHT, DHTTYPE);

Adafruit_BMP280 bmp(BMP_CS); 
#define SEALEVELPRESSURE_HPA (1013.25) 

volatile unsigned long impulsions = 0;
unsigned long tempsPrecedent = 0;
float debitLitreParMin = 0.0;

const int VALEUR_SEC = 250;    
const int VALEUR_HUMIDE = 600; 

void compteurImpulsions() {
  impulsions++;
}

void setup() {
  // On utilise la vitesse 115200 pour communiquer avec l'ESP32
  Serial.begin(115200);
  
  pinMode(PIN_FLOTTEUR, INPUT_PULLUP);
  pinMode(PIN_DEBITMETRE, INPUT_PULLUP);
  pinMode(PIN_HUMIDITE_SOL, INPUT);
  
  dht.begin();
  
  if (!bmp.begin()) {
    while (1) delay(10); 
  }

  bmp.setSampling(Adafruit_BMP280::MODE_NORMAL,     
                  Adafruit_BMP280::SAMPLING_X1,     
                  Adafruit_BMP280::SAMPLING_X4,     
                  Adafruit_BMP280::FILTER_X4,       
                  Adafruit_BMP280::STANDBY_MS_1);   
  
  attachInterrupt(digitalPinToInterrupt(PIN_DEBITMETRE), compteurImpulsions, RISING);
}

void loop() {
  unsigned long tempsActuel = millis();
  
  // Envoi des données toutes les 2 secondes vers l'ESP32 (donne le temps à l'ESP de traiter)
  if (tempsActuel - tempsPrecedent >= 2000) {
    
    detachInterrupt(digitalPinToInterrupt(PIN_DEBITMETRE)); 
    debitLitreParMin = (float)impulsions / 7.5;
    impulsions = 0; 
    tempsPrecedent = tempsActuel;
    attachInterrupt(digitalPinToInterrupt(PIN_DEBITMETRE), compteurImpulsions, RISING); 
    
    int etatFlotteur = digitalRead(PIN_FLOTTEUR);
    
    int valeurBruteSol = analogRead(PIN_HUMIDITE_SOL);
    int pourcentageHumidite = map(valeurBruteSol, VALEUR_SEC, VALEUR_HUMIDE, 0, 100);
    pourcentageHumidite = constrain(pourcentageHumidite, 0, 100);
    
    float humiAir = dht.readHumidity();
    float tempAir = dht.readTemperature();
    if (isnan(humiAir)) humiAir = 0.0;
    if (isnan(tempAir)) tempAir = 0.0;
    
    float tempBMP = bmp.readTemperature();
    float pression = bmp.readPressure() / 100.0F; 

    // --- ENVOI DES DONNÉES FORMATÉES ---
    // Format envoyé : DEBIT,FLOTTEUR,HUMI_SOL,TEMP_AIR,HUMI_AIR,TEMP_BMP,PRESSION\n
    Serial.print(debitLitreParMin, 2);    Serial.print(",");
    Serial.print(etatFlotteur);          Serial.print(",");
    Serial.print(pourcentageHumidite);    Serial.print(",");
    Serial.print(tempAir, 1);             Serial.print(",");
    Serial.print(humiAir, 1);             Serial.print(",");
    Serial.print(tempBMP, 1);             Serial.print(",");
    Serial.print(pression, 1);            
    Serial.println(); // Envoi du caractère de fin de ligne '\n' indispensable
  }
}