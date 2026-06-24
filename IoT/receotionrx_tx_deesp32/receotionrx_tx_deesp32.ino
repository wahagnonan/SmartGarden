#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// Définition des broches RX2/TX2 pour la liaison avec l'Arduino Nano
#define RX2_PIN 16
#define TX2_PIN 17

// Initialisation de l'écran LCD 16x4 (Adresse standard 0x27)
LiquidCrystal_I2C lcd(0x27, 16, 4);

// Variables globales pour stocker les données reçues
float debit = 0.0;
int flotteur = 0;
int humiSol = 0;
float tempAir = 0.0;
float humiAir = 0.0;
float tempBMP = 0.0;
float pression = 0.0;

// Variables pour la gestion de l'affichage alterné (pages)
unsigned long tempsDernierChangementPage = 0;
int pageActuelle = 0; // 0 = Page Air/Météo, 1 = Page Eau/Sol

void setup() {
  // Liaison série vers le PC (Debug)
  Serial.begin(115200);
  
  // Liaison série 2 vers l'Arduino Nano
  Serial2.begin(115200, SERIAL_8N1, RX2_PIN, TX2_PIN);
  
  // Initialisation du bus I2C (SDA=21, SCL=22) et du LCD
  Wire.begin(21, 22);
  lcd.init();
  lcd.backlight();
  
  // Message d'accueil
  lcd.setCursor(0, 0);
  lcd.print("   SERRE IOT    ");
  lcd.setCursor(0, 1);
  lcd.print("  INITIALISATION ");
  lcd.setCursor(0, 2);
  lcd.print("   DES CAPTEURS  ");
  delay(2000);
  lcd.clear();
}

void loop() {
  // --- 1. RÉCEPTION ET PARSING DES DONNÉES ---
  if (Serial2.available() > 0) {
    String message = Serial2.readStringUntil('\n');
    message.trim();
    
    if (message.length() > 0) {
      // Découpage du message CSV reçu de l'Arduino
      int index0 = message.indexOf(',');
      int index1 = message.indexOf(',', index0 + 1);
      int index2 = message.indexOf(',', index1 + 1);
      int index3 = message.indexOf(',', index2 + 1);
      int index4 = message.indexOf(',', index3 + 1);
      int index5 = message.indexOf(',', index4 + 1);
      
      debit    = message.substring(0, index0).toFloat();
      flotteur = message.substring(index0 + 1, index1).toInt();
      humiSol  = message.substring(index1 + 1, index2).toInt();
      tempAir  = message.substring(index2 + 1, index3).toFloat();
      humiAir  = message.substring(index3 + 1, index4).toFloat();
      tempBMP  = message.substring(index4 + 1, index5).toFloat();
      pression = message.substring(index5 + 1).toFloat();
      
      // Copie optionnelle sur le moniteur série du PC pour vérification
      Serial.println("Données reçues et actualisées.");
    }
  }

  // --- 2. GESTION DE L'AFFICHAGE TOUTES LES 4 SECONDES ---
  unsigned long tempsActuel = millis();
  if (tempsActuel - tempsDernierChangementPage >= 8000) {
    tempsDernierChangementPage = tempsActuel;
    pageActuelle = (pageActuelle + 1) % 2; // Alterne entre 0 et 1
    lcd.clear(); // Efface l'écran avant de changer de page
  }

  // --- 3. DESSIN DE LA PAGE ACTUELLE ---
  if (pageActuelle == 0) {
    // PAGE 1 : AIR ET CLIMAT
    lcd.setCursor(0, 0);
    lcd.print("--CLIMAT AIR--");
    
    lcd.setCursor(0, 1);
    lcd.print("Temp DHT: "); lcd.print(tempAir, 1); lcd.print(" C");
    
    lcd.setCursor(0, 2);
    lcd.print("Humi DHT: "); lcd.print(humiAir, 1); lcd.print(" %");
    
    lcd.setCursor(0, 3);
    lcd.print("Press:"); lcd.print(pression, 1); lcd.print("hPa");
  } 
  else {
    // PAGE 2 : EAU ET SOL
    lcd.setCursor(0, 0);
    lcd.print("--EAU & SOL--");
    
    lcd.setCursor(0, 1);
    lcd.print("Hum_Sol: "); lcd.print(humiSol); lcd.print(" %");
    
    lcd.setCursor(0, 2);
    lcd.print("Debit:"); lcd.print(debit, 1); lcd.print(" L/m");
    
    lcd.setCursor(0, 3);
    lcd.print("Cuve : "); 
    if (flotteur == LOW) {
      lcd.print("OK (PLEINE)");
    } else {
      lcd.print("ALERTE (VIDE)");
    }
  }
}