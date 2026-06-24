// Définition de la broche analogique
const int PIN_HUMIDITE_SOL = A0;

// VALEURS D'ÉTALONNAGE (À ajuster selon vos tests)
// Pour calibrer : lisez la valeur brute dans l'air sec, puis plongé dans l'eau.
const int VALEUR_SEC = 250;  // Valeur lue quand le capteur est complètement SEC
const int VALEUR_HUIDE = 600; // Valeur lue quand le capteur est dans l'EAU / TRÈS HUMIDE

void setup() {
  // Initialisation du moniteur série
  Serial.begin(115200);
  
  // Configuration de la broche A0 en entrée
  pinMode(PIN_HUMIDITE_SOL, INPUT);
  
  Serial.println("--- Début du test du capteur d'humidité du sol ---");
}

void loop() {
  // 1. Lecture de la valeur analogique brute (entre 0 et 1023 sur Arduino Nano)
  int valeurBrute = analogRead(PIN_HUMIDITE_SOL);
  
  // 2. Conversion de la valeur brute en pourcentage (0% à 100%)
  // La fonction map() adapte l'échelle. 
  // Note : Avec les capteurs capacitifs, une valeur BASSE = sol HUMIDE, et une valeur HAUTE = sol SEC.
  int pourcentageHumidite = map(valeurBrute, VALEUR_SEC, VALEUR_HUIDE, 0, 100);
  
  // Contraint le pourcentage entre 0 et 100 pour éviter les valeurs aberrantes
  pourcentageHumidite = constrain(pourcentageHumidite, 0, 100);
  
  // 3. Affichage des résultats sur le moniteur série
  Serial.print("Valeur brute (A0) : ");
  Serial.print(valeurBrute);
  Serial.print("  |  Humidité du sol : ");
  Serial.print(pourcentageHumidite);
  Serial.println("%");
  
  // Attente de 1 seconde avant la prochaine mesure
  delay(1000);
}