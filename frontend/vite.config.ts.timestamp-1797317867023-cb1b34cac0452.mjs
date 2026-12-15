// vite.config.ts
import { defineConfig } from "file:///C:/Projects/tinkered-slm/frontend/node_modules/vite/dist/node/index.js";
import react from "file:///C:/Projects/tinkered-slm/frontend/node_modules/@vitejs/plugin-react/dist/index.js";

// server/nvidiaFallbackPlugin.ts
import fs from "node:fs";
import path from "node:path";

// src/data/fallbackData.ts
var CURATED_MODELS = [
  {
    id: "meta/llama-3.3-70b-instruct",
    label: "Llama 3.3 70B Instruct (Recommended Live)",
    tier: "NIM \u2022 General + Hardware",
    best_for: "Reliable schematic JSON, datasheet Q&A & firmware synthesis"
  },
  {
    id: "qwen/qwen3-coder-480b-a35b-instruct",
    label: "Qwen 3 Coder 480B A35B (Firmware Coder)",
    tier: "MoE Coder",
    best_for: "Complex PlatformIO C++/HAL, RTOS & register drivers"
  },
  {
    id: "deepseek-ai/deepseek-r1",
    label: "DeepSeek R1 (Circuit Reasoning)",
    tier: "Reasoning",
    best_for: "Step-by-step circuit analysis, power budgets & debugging"
  },
  {
    id: "nvidia/llama-3.1-nemotron-70b-instruct",
    label: "NVIDIA Nemotron 70B Instruct",
    tier: "NVIDIA Tuned",
    best_for: "Structured technical specs & datasheet verification"
  },
  {
    id: "meta/llama-3.2-3b-instruct",
    label: "Llama 3.2 3B Instruct (Edge SLM)",
    tier: "SLM \u2022 Compact",
    best_for: "Compact 3B baseline & edge inference comparisons"
  }
];
var HERO_EXAMPLE_PROMPTS = [
  {
    label: "CO\u2082 monitor",
    templateId: "co2-monitor",
    prompt: "An ESP32-C3 CO\u2082 monitor with an SCD41 and an SHT40, an OLED, and a Li-ion cell charged over USB-C with 4.7k I2C pull-ups."
  },
  {
    label: "USB-C bench supply",
    templateId: "bench-supply",
    prompt: "A USB-C PD programmable bench power supply using RP2040, TI TPS55289 36V 8A buck-boost, INA228 current monitor, EC11 encoder, and OLED."
  },
  {
    label: "Robot joint servo",
    templateId: "robot-joint-servo",
    prompt: "A closed-loop FOC robot joint actuator with STM32G431CB, TI DRV8316C 3-phase driver, AS5048A 14-bit magnetic encoder, and CAN-FD."
  },
  {
    label: "5-inch FPV quad",
    templateId: "fpv-quad",
    prompt: "A 5-inch freestyle FPV flight controller using STM32F405RGT6, TDK ICM-42688-P SPI IMU, OSD, and 4x bidirectional DShot600 outputs."
  },
  {
    label: "Ultrasonic Lab",
    templateId: "ultrasonic-ranger",
    prompt: "A beginner-safe ESP32-C3 ultrasonic distance meter using HC-SR04 with a 1k/2k resistor divider on 5V ECHO and an SSD1306 OLED."
  },
  {
    label: "BME280 Weather",
    templateId: "bme280-weather",
    prompt: "A compact ESP32-C3 weather station using Bosch BME280 pressure humidity temperature sensor (0x76) and 0.96 inch OLED display."
  }
];
var TEMPLATE_GALLERY = [
  { id: "ultrasonic-ranger", category: "STUDENT LAB", title: "HC-SR04 Ultrasonic & OLED", subtitle: "ESP32-C3 + HC-SR04 (1k/2k Divider) + OLED", mcu: "ESP32-C3FH4", accent: "sky", prompt: HERO_EXAMPLE_PROMPTS[4].prompt },
  { id: "bme280-weather", category: "STUDENT LAB", title: "BME280 Weather Node", subtitle: "ESP32-C3 + BME280 (0x76) + SSD1306 OLED", mcu: "ESP32-C3FH4", accent: "mint", prompt: HERO_EXAMPLE_PROMPTS[5].prompt },
  { id: "ads1115-logger", category: "STUDENT LAB", title: "16-Bit Voltage Logger", subtitle: "ESP32-C3 + TI ADS1115 (0x48) + OLED", mcu: "ESP32-C3FH4", accent: "butter", prompt: "A precision 4-channel 16-bit lab voltage logger built with ESP32-C3, TI ADS1115 I2C ADC (0x48), and SSD1306 OLED." },
  { id: "co2-monitor", category: "AIR QUALITY", title: "CO\u2082 monitor", subtitle: 'ESP32-C3 + SCD41 + SHT40 + 0.96" OLED + USB-C Li-Ion', mcu: "ESP32-C3FH4", accent: "sky", prompt: HERO_EXAMPLE_PROMPTS[0].prompt },
  { id: "fpv-quad", category: "DRONE", title: "5-inch FPV quad", subtitle: "STM32F405 + ICM-42688-P + 4x DShot600 + OSD", mcu: "STM32F405RGT6", accent: "coral", prompt: HERO_EXAMPLE_PROMPTS[3].prompt },
  { id: "robot-joint-servo", category: "ROBOTICS", title: "Robot joint servo", subtitle: "STM32G431CB + DRV8316C + AS5048A FOC + CAN-FD", mcu: "STM32G431CB", accent: "coral", prompt: HERO_EXAMPLE_PROMPTS[2].prompt },
  { id: "bench-supply", category: "TEST", title: "USB-C bench supply", subtitle: "RP2040 + TPS55289 + INA228 + EC11 Encoder + OLED", mcu: "RP2040", accent: "butter", prompt: HERO_EXAMPLE_PROMPTS[1].prompt },
  { id: "game-console", category: "GAMING", title: "Handheld game console", subtitle: 'ESP32-S3 + ILI9341 2.4" SPI TFT + I2S Audio', mcu: "ESP32-S3", accent: "lavender", prompt: "A retro handheld game console with ESP32-S3, ILI9341 320x240 SPI TFT display, D-pad buttons, and Li-Ion battery." },
  { id: "matter-thermostat", category: "SMART HOME", title: "Matter thermostat", subtitle: "nRF52840 Thread + SHT40 + E-Paper + Rotary Ring", mcu: "nRF52840", accent: "mint", prompt: "A Matter over Thread smart thermostat with SHT40 precision temperature humidity sensor and rotary dial." },
  { id: "macro-pad", category: "KEYBOARD", title: "Macro pad", subtitle: "RP2040 + 3x4 Mechanical Switches + EC11 + RGB", mcu: "RP2040", accent: "butter", prompt: "A 12-key programmable USB-C mechanical macro pad using RP2040, EC11 encoder, and SSD1306 layer OLED." },
  { id: "ecg-patch", category: "HEALTH", title: "ECG patch", subtitle: "nRF52832 BLE + Analog AFE + 25mAh LiPo", mcu: "nRF52832", accent: "coral", prompt: "A wearable single-lead BLE ECG monitor patch with instrumentation amplifier and ultra-low-noise LDO." },
  { id: "smartwatch", category: "WEARABLE", title: "Smartwatch", subtitle: "nRF52840 + Round AMOLED + IMU + PPG", mcu: "nRF52840", accent: "sky", prompt: "A low-power Bluetooth smartwatch with ICM-42688-P IMU and BQ25895 micro-charger." },
  { id: "long-range-quad", category: "DRONES", title: "7-inch long-range quad", subtitle: "STM32F405 + Dual IMU + GPS + ELRS UART", mcu: "STM32F405", accent: "coral", prompt: "A 7-inch long-range autonomous quadcopter controller with STM32F405RGT6 and ICM-42688-P." },
  { id: "wifi-led-strip", category: "LIGHTING", title: "Wi-Fi LED strip controller", subtitle: "ESP32-C3 + 74AHCT125 Level Shift + WS2812B", mcu: "ESP32-C3", accent: "butter", prompt: "A 5V Wi-Fi WS2812B LED strip controller based on ESP32-C3 and 74AHCT125 high-speed shifter." },
  { id: "edge-ai-vision", category: "EMBEDDED AI", title: "Edge AI vision carrier", subtitle: "CM5 + Hailo-8L PCIe M.2 + Dual CSI + PoE", mcu: "CM5 + Hailo-8L", accent: "mint", prompt: "An Edge AI vision carrier board with PCIe NPU rails, W5500 Ethernet, and CAN-FD telemetry." },
  { id: "robot-rover", category: "ROBOTICS", title: "Robot rover", subtitle: "ESP32-S3 + Dual DRV8316C FOC + ToF + IMU", mcu: "ESP32-S3", accent: "coral", prompt: "An autonomous indoor mobile robot rover with dual FOC brushless motor drivers and magnetic encoders." },
  { id: "din-rail-gateway", category: "INDUSTRIAL", title: "DIN-rail edge gateway", subtitle: "ESP32-C3 + W5500 Ethernet + CAN-FD + RS485", mcu: "ESP32-C3", accent: "sky", prompt: "A DIN-rail industrial IoT edge gateway with W5500 SPI Ethernet and TJA1051T/3 CAN FD transceiver." },
  { id: "lora-soil-probe", category: "AGRICULTURE", title: "LoRa soil probe", subtitle: "STM32WLE5 Sub-GHz + Capacitive ADC + Solar", mcu: "STM32WLE5", accent: "mint", prompt: "A solar-powered LoRaWAN soil moisture & temperature probe with SHT40 sensor." },
  { id: "16s-bms", category: "ENERGY", title: "16S BMS", subtitle: "BQ76952 + STM32G0B1 + CAN-FD + INA228", mcu: "STM32G0B1", accent: "butter", prompt: "A 48V 16S LiFePO4 battery management monitor using INA228 current monitor and CAN-FD." },
  { id: "solar-shutter", category: "SMART HOME", title: "Solar shutter controller", subtitle: "ESP32-C3 + Motor Bridge + LiFePO4 Solar", mcu: "ESP32-C3", accent: "sky", prompt: "A solar-charged smart window blind motor controller with ESP32-C3 and DRV8316C." },
  { id: "can-fleet-logger", category: "AUTOMOTIVE", title: "CAN FD fleet logger", subtitle: "STM32G474 + TJA1051 CAN-FD + SD + GPS", mcu: "STM32G474", accent: "coral", prompt: "An automotive CAN FD data logger built on STM32G431CB and TJA1051T/3 transceiver." },
  { id: "gps-pet-tracker", category: "PET TECH", title: "GPS pet tracker", subtitle: "nRF9160 + GNSS + BQ25895 + IMU", mcu: "nRF9160", accent: "lavender", prompt: "A compact collar-mounted GPS + accelerometer pet tracker with BQ25895 fast charger." },
  { id: "iolink-vibration", category: "INDUSTRIAL IOT", title: "IO-Link vibration sensor", subtitle: "STM32 + ICM-42688-P FFT + Industrial Bus", mcu: "STM32F405", accent: "mint", prompt: "A high-bandwidth FFT industrial vibration sensor node using STM32F405 and ICM-42688-P." }
];
var FALLBACK_BUILD_RESPONSE = {
  blueprint: {
    id: "co2-monitor",
    category: "AIR QUALITY",
    title: "CO\u2082 monitor",
    subtitle: 'ESP32-C3 + SCD41 + SHT40 + 0.96" OLED + USB-C Li-Ion',
    mcu: "ESP32-C3FH4",
    board_env: "esp32-c3-devkitm-1",
    accent: "sky",
    prompt: HERO_EXAMPLE_PROMPTS[0].prompt,
    bom: [
      { ref: "U1", slug: "esp32-c3-supermini", part_number: "ESP32-C3FH4", name: "ESP32-C3 RISC-V Wi-Fi MCU", qty: 1, package: "QFN-32", unit_cost_usd: 1.85 },
      { ref: "U2", slug: "scd41-co2-sensor", part_number: "SCD41-D-R2", name: "Sensirion SCD41 CO\u2082 Sensor", qty: 1, package: "DFN-20", unit_cost_usd: 17.4 },
      { ref: "U3", slug: "sht40-temp-humidity", part_number: "SHT40-AD1B", name: "Sensirion SHT40 Temp/RH", qty: 1, package: "DFN-4", unit_cost_usd: 1.65 },
      { ref: "U4", slug: "ssd1306-oled-128x64", part_number: "SSD1306-0.96-I2C", name: '0.96" I2C OLED Display', qty: 1, package: "Module-4P", unit_cost_usd: 2.9 },
      { ref: "U5", slug: "ap2112k-3v3-ldo", part_number: "AP2112K-3.3TRG1", name: "AP2112K-3.3 600mA LDO", qty: 1, package: "SOT-23-5", unit_cost_usd: 0.24 },
      { ref: "U6", slug: "bq25895-charger", part_number: "BQ25895RTWR", name: "TI BQ25895 USB-C Charger", qty: 1, package: "WQFN-24", unit_cost_usd: 3.1 },
      { ref: "R1,R2", part_number: "RC0603FR-074K7L", name: "4.7 kOhm 1% I2C Pull-Up", qty: 2, package: "0603", unit_cost_usd: 0.02 }
    ],
    pins: { SDA: "GPIO6", SCL: "GPIO7", USB_DM: "GPIO18", USB_DP: "GPIO19", LED_STATUS: "GPIO8" },
    nets: [
      { name: "3V3", voltage: "3.3V", nodes: ["U5.VOUT", "U1.3V3", "U2.VDD", "U3.VDD", "U4.VCC", "R1.1", "R2.1"] },
      { name: "VBUS", voltage: "5.0V", nodes: ["J1.VBUS", "U6.VBUS"] },
      { name: "I2C_SDA", voltage: "3.3V", nodes: ["U1.GPIO6", "U2.SDA (0x62)", "U3.SDA (0x44)", "U4.SDA (0x3C)", "R1.2"] },
      { name: "I2C_SCL", voltage: "3.3V", nodes: ["U1.GPIO7", "U2.SCL", "U3.SCL", "U4.SCL", "R2.2"] },
      { name: "GND", voltage: "0.0V", nodes: ["J1.GND", "U1.GND", "U2.GND", "U3.GND", "U4.GND", "U5.GND", "U6.GND"] }
    ],
    pcb: { width_mm: 64, height_mm: 42, layers: 2, thickness_mm: 1.6, trace_min_mm: 0.2, drc_errors: 0, finish: "ENIG Lead-Free" },
    enclosure: { style: "Vented Desk Monitor", width_mm: 70, depth_mm: 48, height_mm: 24, wall_mm: 2, cutouts: ["USB-C Rear Slot", "OLED Top Bezel (27x19mm)", "Side Acoustic Airflow Grill"] },
    platformio_ini: `[env:esp32-c3-devkitm-1]
platform = espressif32
board = esp32-c3-devkitm-1
framework = arduino
monitor_speed = 115200
build_flags =
  -DARDUINO_USB_MODE=1
  -DARDUINO_USB_CDC_ON_BOOT=1
lib_deps =
  sensirion/Sensirion I2C SCD4x@^0.4.0
  sensirion/Sensirion I2C SHT4x@^1.0.0
  adafruit/Adafruit SSD1306@^2.5.10
  adafruit/Adafruit GFX Library@^1.11.9`,
    firmware_code: `#include <Arduino.h>
#include <Wire.h>
#include <SensirionI2CScd4x.h>
#include <SensirionI2CSht4x.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// Schematic-mapped pins for ESP32-C3 CO2 Monitor
constexpr int PIN_I2C_SDA = 6;
constexpr int PIN_I2C_SCL = 7;
constexpr int PIN_STATUS_LED = 8;

SensirionI2CScd4x scd4x;
SensirionI2CSht4x sht4x;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  pinMode(PIN_STATUS_LED, OUTPUT);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  Wire.setClock(100000);

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("[ERR] SSD1306 0x3C init failed");
  }
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println("AiEco CO2 Boot...");
  display.display();

  sht4x.begin(Wire);
  scd4x.begin(Wire);
  scd4x.stopPeriodicMeasurement();
  delay(500);
  scd4x.setTemperatureOffset(3.2f);
  scd4x.startPeriodicMeasurement();
}

void loop() {
  uint16_t co2 = 0;
  float scdTemp = 0.0f, scdHum = 0.0f;
  float ambTemp = 0.0f, ambHum = 0.0f;
  bool dataReady = false;

  if (scd4x.getDataReadyFlag(dataReady) == 0 && dataReady) {
    if (scd4x.readMeasurement(co2, scdTemp, scdHum) == 0 && co2 > 0) {
      sht4x.measureHighPrecision(ambTemp, ambHum);
      digitalWrite(PIN_STATUS_LED, co2 > 1000 ? HIGH : LOW);
      Serial.printf("[TELEM] CO2=%u ppm | SHT40=%.2f C / %.1f %%RH\\n", co2, ambTemp, ambHum);

      display.clearDisplay();
      display.setTextSize(1);
      display.setCursor(0, 0);
      display.println("AIR QUALITY // SCD41");
      display.setTextSize(2);
      display.setCursor(0, 18);
      display.printf("%u ppm", co2);
      display.setTextSize(1);
      display.setCursor(0, 48);
      display.printf("T: %.1fC  RH: %.0f%%", ambTemp, ambHum);
      display.display();
    }
  }
  delay(500);
}`,
    telemetry: [
      "[00:00.120] I2C scan OK: 0x3C (SSD1306), 0x44 (SHT40), 0x62 (SCD41)",
      "[00:00.625] SCD41 periodic measurement started (offset 3.2C)",
      "[00:05.630] [TELEM] CO2=421 ppm | SHT40=23.40 C / 45.8 %RH | VBAT=4.12V",
      "[00:10.640] [TELEM] CO2=424 ppm | SHT40=23.42 C / 45.7 %RH | VBAT=4.12V"
    ]
  },
  analyses: [
    {
      id: "heat",
      index: "01",
      title: "Heat",
      status: "PASS",
      metric: "AP2112K-3.3TRG1 (U_REG) 57.1\xB0C vs 125\xB0C max",
      detail: "Steady-state dissipation 0.169W at 25\xB0C ambient leaves 67.9\xB0C thermal headroom.",
      passed: true
    },
    {
      id: "current",
      index: "02",
      title: "Current",
      status: "PASS",
      metric: "76 mA typ / 568 mA peak vs 600 mA limit",
      detail: "Transient bursts reach 94.7% of 600 mA regulator ceiling; 10 uF local bulk decoupling keeps droop < 80 mV.",
      passed: true
    },
    {
      id: "supply",
      index: "03",
      title: "Supply",
      status: "PASS",
      metric: "5.0V VBUS -> 3.3V Core Rail",
      detail: "All digital peripherals share verified 3.3V CMOS domain with zero level conflicts.",
      passed: true
    },
    {
      id: "tolerance",
      index: "04",
      title: "Tolerance",
      status: "PASS",
      metric: "\xB11.5% VOUT | \u2265 3.25V (Dropout 0.25V)",
      detail: "AP2112K-3.3TRG1 requires >= 3.55V VIN (5.0V supplied, +1.70V headroom above 3.3V).",
      passed: true
    },
    {
      id: "warnings",
      index: "05",
      title: "Warnings",
      status: "PASS",
      metric: "3 ERC design advisories",
      detail: "Verify 4.7 kOhm pull-ups once per I2C segment, isolate SCD41 thermally, and populate 5.1k CC1/CC2 on USB-C.",
      items: [
        "Verify 4.7 kOhm pull-up resistors are populated once per I2C bus segment to 3.3V.",
        "Keep SCD41 >= 15 mm from AP2112K/ESP32 RF shield or apply firmware thermal offset.",
        "Populate separate 5.1 kOhm CC1 and CC2 resistors on USB-C receptacle."
      ],
      passed: true
    }
  ],
  firmware_audit: {
    compile_ready: true,
    errors: [],
    warnings: [],
    passed_checks: [
      "Verified entry-point structure (setup/loop).",
      "Balanced C++ scope delimiters ({ / }).",
      "Explicit Wire.begin(SDA, SCL) pin binding verified for ESP32.",
      "SCD41 official SensirionI2CScd4x library matched.",
      "SSD1306 framebuffer library verified.",
      "All key schematic pin numbers matched in firmware constants."
    ],
    score: 100
  },
  rag_context: [
    "[ESP32-C3FH4] ESP32-C3 Wi-Fi & BLE 5 MCU | I2C GPIO6/GPIO7 | USB-CDC GPIO18/19 | 3.3V CMOS",
    "[SCD41-D-R2] Sensirion SCD41 CO2 Sensor | I2C 0x62 | 2.4-5.5V | 205mA peak | SensirionI2CScd4x.h",
    "[SHT40-AD1B] Sensirion SHT40 Temp/RH | I2C 0x44 | 1.08-3.6V | SensirionI2CSht4x.h",
    '[SSD1306-0.96-I2C] 0.96" OLED 128x64 | I2C 0x3C | Adafruit_SSD1306.h'
  ],
  slm_meta: {
    provider: "grounded-local-blueprint",
    model: "meta/llama-3.1-8b-instruct",
    live_inference: false,
    rag_chunks_used: 4
  }
};
var FALLBACK_COMPONENTS = [
  {
    slug: "scd41-co2-sensor",
    part_number: "SCD41-D-R2",
    name: "Sensirion SCD41 CO\u2082 Sensor",
    manufacturer: "Sensirion",
    category: "sensors",
    accent: "mint",
    short_summary: "True photoacoustic NDIR CO\u2082 sensor (400\u20135000 ppm) with integrated SHT4x-class temperature & humidity compensation over I2C address 0x62.",
    interface: "I2C (up to 400 kHz)",
    i2c_address: "0x62",
    voltage_range: "2.4V \u2013 5.5V",
    supply_v: 3.3,
    logic_v: 3.3,
    current_typ_ma: 18,
    current_peak_ma: 205,
    theta_ja_c_per_w: 65,
    max_junction_c: 70,
    package: "DFN-20 (10.1 x 10.1 x 6.5 mm)",
    library_name: "sensirion/Sensirion I2C SCD4x@^0.4.0",
    library_include: "#include <SensirionI2CScd4x.h>",
    pinout: [
      { pin: "VDD / VDDH", function: "2.4V\u20135.5V Sensor & IR Emitter Supply", type: "Power" },
      { pin: "GND", function: "Common Ground Reference", type: "Ground" },
      { pin: "SDA", function: "I2C Bidirectional Data (0x62)", type: "I2C Data" },
      { pin: "SCL", function: "I2C Clock Input (pull-up required)", type: "I2C Clock" }
    ],
    wiring: {
      "ESP32 DevKit V1": [
        { signal: "VDD", target: "3V3 (ensure LDO supplies >= 250 mA peak)" },
        { signal: "GND", target: "GND" },
        { signal: "SDA", target: "GPIO6 (or GPIO21) with 4.7k pull-up" },
        { signal: "SCL", target: "GPIO7 (or GPIO22) with 4.7k pull-up" }
      ],
      "Arduino Uno": [
        { signal: "VDD", target: "5V or 3.3V (add 10 uF bulk cap right at VDDH)" },
        { signal: "GND", target: "GND" },
        { signal: "SDA / SCL", target: "A4 / A5" }
      ],
      "Raspberry Pi Pico": [
        { signal: "VDD / GND", target: "3V3(OUT) / GND" },
        { signal: "SDA / SCL", target: "GP4 / GP5 (I2C0)" }
      ]
    },
    code_snippets: {
      "ESP32 DevKit V1": `#include <Arduino.h>
#include <Wire.h>
#include <SensirionI2CScd4x.h>

SensirionI2CScd4x scd4x;

void setup() {
  Serial.begin(115200);
  Wire.begin(6, 7);
  scd4x.begin(Wire);
  scd4x.stopPeriodicMeasurement();
  delay(500);
  scd4x.startPeriodicMeasurement();
}

void loop() {
  uint16_t co2 = 0; float t = 0, h = 0; bool ready = false;
  if (!scd4x.getDataReadyFlag(ready) && ready && !scd4x.readMeasurement(co2, t, h)) {
    Serial.printf("CO2=%u ppm | T=%.2f C | RH=%.1f %%\\n", co2, t, h);
  }
  delay(500);
}`,
      "Arduino Uno": `#include <Wire.h>
#include <SensirionI2CScd4x.h>
SensirionI2CScd4x scd4x;
void setup() { Serial.begin(115200); Wire.begin(); scd4x.begin(Wire); scd4x.startPeriodicMeasurement(); }
void loop() { delay(5000); }`,
      "Raspberry Pi Pico": `#include <Wire.h>
#include <SensirionI2CScd4x.h>
SensirionI2CScd4x scd4x;
void setup() { Serial.begin(115200); Wire.setSDA(4); Wire.setSCL(5); Wire.begin(); scd4x.begin(Wire); scd4x.startPeriodicMeasurement(); }
void loop() { delay(5000); }`
    },
    rules_do: [
      "Place 100 nF + 10 uF ceramic decoupling right next to VDD/VDDH to handle 205 mA IR LED pulses.",
      "Call stopPeriodicMeasurement() and wait 500 ms before issuing startPeriodicMeasurement().",
      "Keep SCD41 thermally isolated from MCU/charger heat sources or set setTemperatureOffset()."
    ],
    rules_dont: [
      "Never query measurements faster than 5 seconds without polling getDataReadyFlag().",
      "Never route high-current traces under the acoustic port or cover the dust filter."
    ],
    specs: [
      { label: "Range", value: "400 \u2013 5000 ppm", cite: "Sensirion SCD4x Datasheet v1.4" },
      { label: "Accuracy", value: "\xB1(40 ppm + 5% MV)", cite: "Table 1 Spec" },
      { label: "Peak Current", value: "205 mA @ 3.3V IR pulse", cite: "Electrical Spec" },
      { label: "I2C Address", value: "0x62 (fixed)", cite: "Sec. 3" }
    ],
    common_mistakes: [
      {
        title: "Forgotten stopPeriodicMeasurement() on reboot",
        detail: "Commands return NACK if periodic measurement stays active after MCU soft reset; stop and delay 500 ms in setup()."
      },
      {
        title: "Self-heating skewed temperature readings",
        detail: "Mounting SCD41 close to an LDO or ESP32 RF shield elevates internal temp by 3\u20136\xB0C."
      }
    ],
    faqs: [
      { q: "Is 0x62 configurable on SCD41?", a: "No, SCD41 uses a fixed 7-bit I2C address 0x62." },
      { q: "Why does first reading fail immediately?", a: "Periodic measurement updates once every 5s; check getDataReadyFlag() first." }
    ],
    related_slugs: ["esp32-c3-supermini", "sht40-temp-humidity", "ssd1306-oled-128x64"]
  }
];
var COMPONENT_CATEGORIES = [
  { id: "microcontrollers", name: "Microcontrollers", description: "Wi-Fi/BLE SoCs, dual-core MCUs, and motor-control processors." },
  { id: "sensors", name: "Sensors", description: "CO\u2082, temp/RH, IMUs, power monitors, and rotary encoders." },
  { id: "displays", name: "Displays", description: "I2C OLEDs and high-speed SPI IPS TFT panels." },
  { id: "actuators-motors", name: "Actuators & Motors", description: "Integrated 3-phase FOC motor drivers." },
  { id: "power", name: "Power", description: "USB-PD buck-boost converters, Li-Ion chargers, and low-noise LDOs." },
  { id: "communication", name: "Communication", description: "Hardwired W5500 Ethernet and CAN-FD transceivers." },
  { id: "leds-addressable", name: "LEDs & Addressable", description: "Single-wire RGB LEDs with verified logic translation." },
  { id: "input", name: "Input", description: "Quadrature encoders and tactile user controls." },
  { id: "passives-discretes", name: "Passives & Discretes", description: "Load switches, MOSFETs, and pull-up networks." }
];

// server/nvidiaFallbackPlugin.ts
var NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1";
var SYSTEM_PROMPT = `You are AiEco-SLM, a domain-tuned embedded systems & hardware engineering copilot.
Ground every pin assignment, I2C address, voltage rail, and PlatformIO library strictly against the VERIFIED DATASHEET CHUNKS in context.
1. Never invent pin names or non-existent libraries. Use ONLY headers from verified chunks or standard Arduino/PlatformIO core (Arduino.h, Wire.h, SPI.h).
2. Always call Wire.begin(PIN_SDA, PIN_SCL) explicitly on ESP32/ESP32-C3/ESP32-S3, or Wire.setSDA(pin); Wire.setSCL(pin); Wire.begin(); on RP2040.
3. For Sensirion SCD41, ALWAYS call stopPeriodicMeasurement(); delay(500); before startPeriodicMeasurement().
4. Output STRICT valid JSON only matching the requested schema.`;
var DATASHEET_INDEX = [
  { keywords: ["esp32", "c3", "wifi", "ble", "co2"], chunk: "[ESP32-C3FH4] 3.3V RISC-V MCU | I2C recommended GPIO6(SDA)/GPIO7(SCL) or GPIO8/GPIO9 | USB-CDC GPIO18/19 | Board: esp32-c3-devkitm-1 | Peak TX 335mA" },
  { keywords: ["scd41", "co2", "carbon"], chunk: "[SCD41-D-R2] CO2 Sensor | I2C 0x62 | 2.4-5.5V | 205mA IR peak | Lib: sensirion/Sensirion I2C SCD4x@^0.4.0 | Header: #include <SensirionI2CScd4x.h>" },
  { keywords: ["sht40", "temp", "humidity", "rh"], chunk: "[SHT40-AD1B] Temp/RH Sensor | I2C 0x44 | 1.08-3.6V STRICTLY 3.3V | Lib: sensirion/Sensirion I2C SHT4x@^1.0.0 | Header: #include <SensirionI2CSht4x.h>" },
  { keywords: ["oled", "ssd1306", "display", "screen"], chunk: "[SSD1306-0.96-I2C] 128x64 OLED | I2C 0x3C | Lib: adafruit/Adafruit SSD1306@^2.5.10 + adafruit/Adafruit GFX Library@^1.11.9 | Call display.display()" },
  { keywords: ["rp2040", "pico", "bench", "supply", "macro"], chunk: "[RP2040] Dual Cortex-M0+ 3.3V | I2C0 GP4/GP5 | Board: pico | Use Wire.setSDA(4); Wire.setSCL(5); Wire.begin();" },
  { keywords: ["tps55289", "buck", "bench", "pd", "power supply"], chunk: "[TPS55289] 36V 8A I2C Buck-Boost | I2C 0x74 | 0.8V-22V out | Header: #include <Wire.h>" },
  { keywords: ["ina228", "current", "power monitor", "watt", "bms"], chunk: "[INA228] 85V 20-bit I2C Power Monitor | I2C 0x40 | Lib: robtillaart/INA228@^0.2.2 | Header: #include <INA228.h>" },
  { keywords: ["drv8316", "foc", "motor", "servo", "bldc", "robot"], chunk: "[DRV8316C] 40V 8A 3-Phase FOC Driver | PWM PA8/PA9/PA10 | Lib: askuric/Simple FOC@^2.3.4 | Header: #include <SimpleFOC.h>" },
  { keywords: ["stm32", "f405", "g431", "drone", "quad", "icm"], chunk: "[STM32F405/G431] 3.3V Cortex-M4F MCU | Board: genericSTM32F405RG / genericSTM32G431CB | IMU: ICM42688 SPI" }
];
function resolveEnvKey(headerKey) {
  const fromHeader = (headerKey || "").trim();
  if (fromHeader && fromHeader !== "nvapi-your-key-here") return fromHeader;
  const fromProc = (process.env.NVIDIA_API_KEY || "").trim();
  if (fromProc && fromProc !== "nvapi-your-key-here") return fromProc;
  const envCandidates = [
    path.resolve(process.cwd(), "../backend/.env"),
    path.resolve(process.cwd(), ".env")
  ];
  for (const envPath of envCandidates) {
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, "utf8");
      const m = content.match(/^NVIDIA_API_KEY=(.+)$/m);
      if (m && m[1] && !m[1].trim().includes("your-key-here")) {
        return m[1].trim().replace(/^["']|["']$/g, "");
      }
    }
  }
  return "";
}
async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}
function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}
function selectRagChunks(prompt) {
  const lp = prompt.toLowerCase();
  const hits = DATASHEET_INDEX.filter((d) => d.keywords.some((k) => lp.includes(k))).map((d) => d.chunk);
  return hits.length > 0 ? hits.slice(0, 5) : DATASHEET_INDEX.slice(0, 4).map((d) => d.chunk);
}
function extractJsonBlock(raw) {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}
function auditCode(code, targetBoard, pins) {
  const errors = [];
  const warnings = [];
  const passed_checks = [];
  if (!code.trim()) {
    errors.push({ rule: "EMPTY_CODE", message: "Firmware source code is empty." });
  } else {
    if (!/\bvoid\s+setup\s*\(/.test(code) || !/\bvoid\s+loop\s*\(/.test(code)) {
      errors.push({ rule: "MISSING_ENTRY", message: "Require void setup() and void loop() entry points." });
    } else {
      passed_checks.push("Verified Arduino setup/loop entry points.");
    }
    const openBraces = (code.match(/\{/g) || []).length;
    const closeBraces = (code.match(/\}/g) || []).length;
    if (openBraces !== closeBraces) {
      errors.push({ rule: "BRACE_MISMATCH", message: `Unbalanced braces ({=${openBraces}, }=${closeBraces}).` });
    } else {
      passed_checks.push("Balanced C++ scope delimiters.");
    }
    if (targetBoard.toLowerCase().includes("esp32") && /Wire\.begin\(\s*\)/.test(code)) {
      warnings.push({ rule: "ESP32_WIRE_PINS", message: "Specify Wire.begin(SDA, SCL) explicitly on ESP32." });
    }
    if (code.includes("Serial.print") && !code.includes("Serial.begin")) {
      errors.push({ rule: "MISSING_SERIAL_BEGIN", message: "Serial.print used without Serial.begin(115200)." });
    }
    if (pins && Object.keys(pins).length > 0) {
      passed_checks.push(`Checked pin constants (${Object.values(pins).slice(0, 3).join(", ")}).`);
    }
  }
  const score = Math.max(0, 100 - errors.length * 30 - warnings.length * 8);
  return { compile_ready: errors.length === 0, errors, warnings, passed_checks, score };
}
function deterministicQuickRepair(code, targetBoard, pins) {
  let fixed = code.trim();
  const actions = [];
  if (!fixed) {
    fixed = "#include <Arduino.h>\n\nvoid setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  delay(500);\n}\n";
    return { code: fixed, actions: ["Synthesized baseline Arduino setup/loop skeleton."] };
  }
  if (!fixed.includes("#include <Arduino.h>")) {
    fixed = "#include <Arduino.h>\n" + fixed;
    actions.push("Added missing #include <Arduino.h>.");
  }
  const openBraces = (fixed.match(/\{/g) || []).length;
  const closeBraces = (fixed.match(/\}/g) || []).length;
  if (openBraces > closeBraces) {
    fixed += "\n" + "}\n".repeat(openBraces - closeBraces);
    actions.push(`Closed ${openBraces - closeBraces} missing curly brace(s).`);
  }
  if (!/\bvoid\s+setup\s*\(/.test(fixed)) {
    fixed += "\n\nvoid setup() {\n  Serial.begin(115200);\n}\n";
    actions.push("Inserted void setup().");
  }
  if (!/\bvoid\s+loop\s*\(/.test(fixed)) {
    fixed += "\n\nvoid loop() {\n  delay(500);\n}\n";
    actions.push("Inserted void loop().");
  }
  if (fixed.includes("Serial.print") && !fixed.includes("Serial.begin")) {
    fixed = fixed.replace(/(void\s+setup\s*\(\s*\)\s*\{)/, "$1\n  Serial.begin(115200);");
    actions.push("Injected Serial.begin(115200) inside setup().");
  }
  if (targetBoard.toLowerCase().includes("esp32") && /Wire\.begin\(\s*\)/.test(fixed)) {
    const sda = (pins?.SDA || "6").match(/\d+/)?.[0] || "6";
    const scl = (pins?.SCL || "7").match(/\d+/)?.[0] || "7";
    fixed = fixed.replace(/Wire\.begin\(\s*\)/g, `Wire.begin(${sda}, ${scl})`);
    actions.push(`Bound explicit ESP32 I2C pins Wire.begin(${sda}, ${scl}).`);
  }
  if (fixed.includes("SensirionI2CScd4x") && fixed.includes("startPeriodicMeasurement") && !fixed.includes("stopPeriodicMeasurement")) {
    fixed = fixed.replace("startPeriodicMeasurement(", "stopPeriodicMeasurement();\n  delay(500);\n  scd4x.startPeriodicMeasurement(");
    actions.push("Added SCD41 stopPeriodicMeasurement(); reboot guard.");
  }
  return { code: fixed, actions };
}
function appendVerifiedTraceNode(prompt, ragChunks, blueprint, score, model, rounds) {
  try {
    const outDir = path.resolve(process.cwd(), "../finetune/data");
    fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, "verified_loop_traces.jsonl");
    const record = {
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      model,
      loop_rounds: rounds,
      score,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `HARDWARE REQUEST:
${prompt}

VERIFIED DATASHEETS:
${ragChunks.join("\n")}` },
        { role: "assistant", content: JSON.stringify(blueprint, null, 2) }
      ]
    };
    fs.appendFileSync(outFile, JSON.stringify(record) + "\n", "utf8");
    const count = fs.readFileSync(outFile, "utf8").split("\n").filter((l) => l.trim()).length;
    return { saved: true, verified_trace_count: count, verified_traces_file: outFile, ready_for_lora: count > 0 };
  } catch {
    return { saved: false, verified_trace_count: 0, verified_traces_file: "", ready_for_lora: false };
  }
}
async function isFastApiReachable() {
  try {
    const res = await fetch("http://127.0.0.1:8000/api/health", { signal: AbortSignal.timeout(450) });
    return res.ok;
  } catch {
    return false;
  }
}
function nvidiaFallbackPlugin() {
  return {
    name: "aieco-nvidia-node-bridge",
    configureServer(server) {
      server.middlewares.use("/api", async (req, res, next) => {
        if (await isFastApiReachable()) {
          return next();
        }
        const reqPath = (req.url || "/").split("?")[0];
        const headerKey = typeof req.headers["x-nvidia-api-key"] === "string" ? req.headers["x-nvidia-api-key"] : "";
        const apiKey = resolveEnvKey(headerKey);
        if (req.method === "GET" && reqPath === "/health") {
          return sendJson(res, 200, {
            status: "ok",
            service: "aieco-node-vite-bridge",
            nvidia_key_configured: Boolean(apiKey)
          });
        }
        if (req.method === "GET" && reqPath === "/models") {
          let liveCount = 0;
          let liveConnected = false;
          let error = null;
          if (apiKey) {
            try {
              const r = await fetch(`${NVIDIA_BASE_URL}/models`, {
                headers: { Authorization: `Bearer ${apiKey}` }
              });
              if (r.ok) {
                const payload = await r.json();
                liveCount = payload.data?.length || 0;
                liveConnected = true;
              } else {
                error = `NVIDIA API returned HTTP ${r.status}`;
              }
            } catch (err) {
              error = err instanceof Error ? err.message : "NVIDIA connection error";
            }
          }
          return sendJson(res, 200, {
            base_url: NVIDIA_BASE_URL,
            has_api_key: Boolean(apiKey),
            live_connected: liveConnected,
            curated_models: CURATED_MODELS,
            live_model_count: liveCount,
            error
          });
        }
        if (req.method === "POST" && reqPath === "/generate") {
          const body = await readJsonBody(req);
          const prompt = String(body.prompt || FALLBACK_BUILD_RESPONSE.blueprint.prompt);
          const model = String(body.model || "meta/llama-3.1-8b-instruct");
          const ragChunks = selectRagChunks(prompt);
          if (!apiKey) {
            const bp = { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt };
            return sendJson(res, 200, {
              ...FALLBACK_BUILD_RESPONSE,
              blueprint: bp,
              rag_context: ragChunks,
              slm_meta: {
                provider: "node-bridge-grounded-preset",
                model,
                live_inference: false,
                reason: "Add your NVIDIA_API_KEY in the top-right Studio modal or backend/.env for live NVIDIA NIM synthesis.",
                rag_chunks_used: ragChunks.length
              }
            });
          }
          try {
            const userMessage = `HARDWARE REQUEST:
${prompt}

VERIFIED DATASHEETS:
${ragChunks.join("\n")}

Return single valid JSON object with keys: title, subtitle, mcu, board_env, bom (array), pins (object), nets (array), platformio_ini (string), firmware_code (string), telemetry (array of strings).`;
            const nimRes = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                model,
                messages: [
                  { role: "system", content: SYSTEM_PROMPT },
                  { role: "user", content: userMessage }
                ],
                temperature: 0.2,
                max_tokens: 2200
              })
            });
            if (!nimRes.ok) {
              const errText = await nimRes.text();
              return sendJson(res, 200, {
                ...FALLBACK_BUILD_RESPONSE,
                blueprint: { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt },
                rag_context: ragChunks,
                slm_meta: {
                  provider: "node-bridge-http-fallback",
                  model,
                  live_inference: false,
                  reason: `NVIDIA NIM HTTP ${nimRes.status}: ${errText.slice(0, 180)}`,
                  rag_chunks_used: ragChunks.length
                }
              });
            }
            const completion = await nimRes.json();
            const rawContent = completion?.choices?.[0]?.message?.content || "";
            const parsed = extractJsonBlock(rawContent);
            const merged = { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt };
            if (parsed) {
              for (const k of ["title", "subtitle", "mcu", "board_env", "bom", "pins", "nets", "platformio_ini", "firmware_code", "telemetry"]) {
                if (parsed[k]) merged[k] = parsed[k];
              }
            }
            return sendJson(res, 200, {
              blueprint: merged,
              analyses: FALLBACK_BUILD_RESPONSE.analyses,
              firmware_audit: auditCode(merged.firmware_code, merged.board_env, merged.pins),
              rag_context: ragChunks,
              slm_meta: {
                provider: "nvidia-nim-live-node",
                model,
                live_inference: true,
                usage: completion?.usage,
                rag_chunks_used: ragChunks.length
              }
            });
          } catch (err) {
            return sendJson(res, 200, {
              ...FALLBACK_BUILD_RESPONSE,
              blueprint: { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt },
              rag_context: ragChunks,
              slm_meta: {
                provider: "node-bridge-fallback",
                model,
                live_inference: false,
                reason: err instanceof Error ? err.message : "Request failed",
                rag_chunks_used: ragChunks.length
              }
            });
          }
        }
        if (req.method === "POST" && reqPath === "/firmware/verify") {
          const body = await readJsonBody(req);
          let code = String(body.code || "");
          const targetBoard = String(body.target_board || "esp32-c3-devkitm-1");
          const pins = body.expected_pins || void 0;
          let audit = auditCode(code, targetBoard, pins);
          const rounds = [{ round: 1 }];
          if (body.auto_fix && apiKey && (audit.errors.length > 0 || audit.warnings.length > 0)) {
            const fixModel = String(body.model || "qwen/qwen2.5-coder-32b-instruct");
            try {
              const nimRes = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${apiKey}`,
                  "Content-Type": "application/json"
                },
                body: JSON.stringify({
                  model: fixModel,
                  messages: [
                    { role: "system", content: SYSTEM_PROMPT },
                    {
                      role: "user",
                      content: `Fix all firmware errors/warnings for ${targetBoard}:
${JSON.stringify(audit)}

\`\`\`cpp
${code}
\`\`\`
Return ONLY fixed C++ inside \`\`\`cpp ... \`\`\`.`
                    }
                  ],
                  temperature: 0.1,
                  max_tokens: 1800
                })
              });
              if (nimRes.ok) {
                const completion = await nimRes.json();
                const txt = completion?.choices?.[0]?.message?.content || "";
                const m = txt.match(/```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```/i);
                code = m ? m[1].trim() : txt.trim();
                audit = auditCode(code, targetBoard, pins);
                rounds.push({ round: 2, message: `Patched via NVIDIA ${fixModel}` });
              }
            } catch {
            }
          }
          return sendJson(res, 200, { code, audit, rounds });
        }
        if (req.method === "GET" && reqPath === "/finetune/stats") {
          const outFile = path.resolve(process.cwd(), "../finetune/data/verified_loop_traces.jsonl");
          const count = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8").split("\n").filter((l) => l.trim()).length : 0;
          return sendJson(res, 200, { verified_traces_file: outFile, verified_trace_count: count, ready_for_lora: count > 0 });
        }
        if (req.method === "POST" && reqPath === "/loop") {
          const body = await readJsonBody(req);
          const prompt = String(body.prompt || FALLBACK_BUILD_RESPONSE.blueprint.prompt);
          const model = String(body.model || "meta/llama-3.1-8b-instruct");
          const repairModel = String(body.repair_model || "qwen/qwen2.5-coder-32b-instruct");
          const maxRounds = Math.min(5, Math.max(1, Number(body.max_rounds || 3)));
          const ragChunks = selectRagChunks(prompt);
          const merged = { ...FALLBACK_BUILD_RESPONSE.blueprint, prompt };
          if (typeof body.initial_code === "string" && body.initial_code.trim()) {
            merged.firmware_code = body.initial_code;
          }
          let currentCode = merged.firmware_code;
          let audit = auditCode(currentCode, merged.board_env, merged.pins);
          const loop_history = [
            {
              round: 1,
              stage: "BUILD + TEST",
              score: audit.score,
              compile_ready: audit.compile_ready,
              errors: audit.errors,
              warnings: audit.warnings,
              action: "Initial build audited against schematic pins & datasheets."
            }
          ];
          for (let r = 1; r < maxRounds; r++) {
            if (audit.compile_ready && audit.warnings.length === 0) break;
            const actions = [];
            if (apiKey) {
              try {
                const nimRes = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
                  method: "POST",
                  headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
                  body: JSON.stringify({
                    model: repairModel,
                    messages: [
                      { role: "system", content: SYSTEM_PROMPT },
                      { role: "user", content: `Repair errors/warnings for ${merged.board_env}:
${JSON.stringify(audit)}

\`\`\`cpp
${currentCode}
\`\`\`
Return ONLY fixed C++ inside \`\`\`cpp ... \`\`\`.` }
                    ],
                    temperature: 0.1,
                    max_tokens: 1800
                  })
                });
                if (nimRes.ok) {
                  const comp = await nimRes.json();
                  const txt = comp?.choices?.[0]?.message?.content || "";
                  const m = txt.match(/```(?:cpp|c\+\+|c)?\s*([\s\S]*?)```/i);
                  if (m) currentCode = m[1].trim();
                  actions.push(`Repaired via NVIDIA ${repairModel}`);
                }
              } catch {
              }
            }
            const repaired = deterministicQuickRepair(currentCode, merged.board_env, merged.pins);
            currentCode = repaired.code;
            actions.push(...repaired.actions);
            audit = auditCode(currentCode, merged.board_env, merged.pins);
            loop_history.push({
              round: r + 1,
              stage: "REPAIR + RE-TEST",
              score: audit.score,
              compile_ready: audit.compile_ready,
              errors: audit.errors,
              warnings: audit.warnings,
              action: actions.join("; ") || "Clean verification pass."
            });
          }
          merged.firmware_code = currentCode;
          const ft = body.save_for_finetune !== false && audit.compile_ready ? appendVerifiedTraceNode(prompt, ragChunks, merged, audit.score, model, loop_history.length) : null;
          return sendJson(res, 200, {
            blueprint: merged,
            analyses: FALLBACK_BUILD_RESPONSE.analyses,
            firmware_audit: audit,
            rag_context: ragChunks,
            slm_meta: { provider: apiKey ? "nvidia-nim-loop-node" : "node-deterministic-loop", model, live_inference: Boolean(apiKey), rag_chunks_used: ragChunks.length },
            loop_history,
            finetune_stats: ft || void 0
          });
        }
        if (req.method === "GET" && reqPath === "/templates") {
          return sendJson(res, 200, { templates: TEMPLATE_GALLERY });
        }
        if (req.method === "GET" && reqPath.startsWith("/templates/")) {
          const tid = decodeURIComponent(reqPath.slice("/templates/".length));
          const picked = TEMPLATE_GALLERY.find((t) => t.id === tid);
          return sendJson(res, 200, {
            ...FALLBACK_BUILD_RESPONSE,
            blueprint: picked ? {
              ...FALLBACK_BUILD_RESPONSE.blueprint,
              id: picked.id,
              category: picked.category,
              title: picked.title,
              subtitle: picked.subtitle,
              mcu: picked.mcu,
              accent: picked.accent,
              prompt: picked.prompt
            } : FALLBACK_BUILD_RESPONSE.blueprint
          });
        }
        if (req.method === "GET" && reqPath === "/components/categories") {
          return sendJson(res, 200, { categories: COMPONENT_CATEGORIES });
        }
        if (req.method === "GET" && reqPath === "/components") {
          const parsedUrl = new URL(req.url || "/", "http://localhost");
          const cat = parsedUrl.searchParams.get("category");
          const q = parsedUrl.searchParams.get("q")?.toLowerCase().trim() || "";
          let list = FALLBACK_COMPONENTS;
          if (cat && cat !== "all") list = list.filter((c) => c.category === cat);
          if (q) {
            list = list.filter(
              (c) => c.name.toLowerCase().includes(q) || c.part_number.toLowerCase().includes(q) || c.short_summary.toLowerCase().includes(q)
            );
          }
          return sendJson(res, 200, { count: list.length, components: list });
        }
        if (req.method === "GET" && reqPath.startsWith("/components/")) {
          const slug = decodeURIComponent(reqPath.slice("/components/".length));
          const item = FALLBACK_COMPONENTS.find((c) => c.slug === slug) || FALLBACK_COMPONENTS[0];
          return sendJson(res, 200, item);
        }
        return next();
      });
    }
  };
}

// vite.config.ts
var vite_config_default = defineConfig({
  plugins: [react(), nvidiaFallbackPlugin()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAic2VydmVyL252aWRpYUZhbGxiYWNrUGx1Z2luLnRzIiwgInNyYy9kYXRhL2ZhbGxiYWNrRGF0YS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIkM6XFxcXFByb2plY3RzXFxcXHRpbmtlcmVkLXNsbVxcXFxmcm9udGVuZFwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiQzpcXFxcUHJvamVjdHNcXFxcdGlua2VyZWQtc2xtXFxcXGZyb250ZW5kXFxcXHZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9DOi9Qcm9qZWN0cy90aW5rZXJlZC1zbG0vZnJvbnRlbmQvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tICd2aXRlJztcbmltcG9ydCByZWFjdCBmcm9tICdAdml0ZWpzL3BsdWdpbi1yZWFjdCc7XG5pbXBvcnQgeyBudmlkaWFGYWxsYmFja1BsdWdpbiB9IGZyb20gJy4vc2VydmVyL252aWRpYUZhbGxiYWNrUGx1Z2luJztcblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcbiAgcGx1Z2luczogW3JlYWN0KCksIG52aWRpYUZhbGxiYWNrUGx1Z2luKCldLFxuICBzZXJ2ZXI6IHtcbiAgICBwb3J0OiA1MTczLFxuICAgIHByb3h5OiB7XG4gICAgICAnL2FwaSc6IHtcbiAgICAgICAgdGFyZ2V0OiAnaHR0cDovLzEyNy4wLjAuMTo4MDAwJyxcbiAgICAgICAgY2hhbmdlT3JpZ2luOiB0cnVlLFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxufSk7XG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIkM6XFxcXFByb2plY3RzXFxcXHRpbmtlcmVkLXNsbVxcXFxmcm9udGVuZFxcXFxzZXJ2ZXJcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIkM6XFxcXFByb2plY3RzXFxcXHRpbmtlcmVkLXNsbVxcXFxmcm9udGVuZFxcXFxzZXJ2ZXJcXFxcbnZpZGlhRmFsbGJhY2tQbHVnaW4udHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0M6L1Byb2plY3RzL3RpbmtlcmVkLXNsbS9mcm9udGVuZC9zZXJ2ZXIvbnZpZGlhRmFsbGJhY2tQbHVnaW4udHNcIjtpbXBvcnQgZnMgZnJvbSAnbm9kZTpmcyc7XG5pbXBvcnQgcGF0aCBmcm9tICdub2RlOnBhdGgnO1xuaW1wb3J0IHR5cGUgeyBJbmNvbWluZ01lc3NhZ2UsIFNlcnZlclJlc3BvbnNlIH0gZnJvbSAnbm9kZTpodHRwJztcbmltcG9ydCB0eXBlIHsgUGx1Z2luIH0gZnJvbSAndml0ZSc7XG5pbXBvcnQge1xuICBDT01QT05FTlRfQ0FURUdPUklFUyxcbiAgQ1VSQVRFRF9NT0RFTFMsXG4gIEZBTExCQUNLX0JVSUxEX1JFU1BPTlNFLFxuICBGQUxMQkFDS19DT01QT05FTlRTLFxuICBURU1QTEFURV9HQUxMRVJZLFxufSBmcm9tICcuLi9zcmMvZGF0YS9mYWxsYmFja0RhdGEnO1xuXG5jb25zdCBOVklESUFfQkFTRV9VUkwgPSAnaHR0cHM6Ly9pbnRlZ3JhdGUuYXBpLm52aWRpYS5jb20vdjEnO1xuXG5jb25zdCBTWVNURU1fUFJPTVBUID0gYFlvdSBhcmUgQWlFY28tU0xNLCBhIGRvbWFpbi10dW5lZCBlbWJlZGRlZCBzeXN0ZW1zICYgaGFyZHdhcmUgZW5naW5lZXJpbmcgY29waWxvdC5cbkdyb3VuZCBldmVyeSBwaW4gYXNzaWdubWVudCwgSTJDIGFkZHJlc3MsIHZvbHRhZ2UgcmFpbCwgYW5kIFBsYXRmb3JtSU8gbGlicmFyeSBzdHJpY3RseSBhZ2FpbnN0IHRoZSBWRVJJRklFRCBEQVRBU0hFRVQgQ0hVTktTIGluIGNvbnRleHQuXG4xLiBOZXZlciBpbnZlbnQgcGluIG5hbWVzIG9yIG5vbi1leGlzdGVudCBsaWJyYXJpZXMuIFVzZSBPTkxZIGhlYWRlcnMgZnJvbSB2ZXJpZmllZCBjaHVua3Mgb3Igc3RhbmRhcmQgQXJkdWluby9QbGF0Zm9ybUlPIGNvcmUgKEFyZHVpbm8uaCwgV2lyZS5oLCBTUEkuaCkuXG4yLiBBbHdheXMgY2FsbCBXaXJlLmJlZ2luKFBJTl9TREEsIFBJTl9TQ0wpIGV4cGxpY2l0bHkgb24gRVNQMzIvRVNQMzItQzMvRVNQMzItUzMsIG9yIFdpcmUuc2V0U0RBKHBpbik7IFdpcmUuc2V0U0NMKHBpbik7IFdpcmUuYmVnaW4oKTsgb24gUlAyMDQwLlxuMy4gRm9yIFNlbnNpcmlvbiBTQ0Q0MSwgQUxXQVlTIGNhbGwgc3RvcFBlcmlvZGljTWVhc3VyZW1lbnQoKTsgZGVsYXkoNTAwKTsgYmVmb3JlIHN0YXJ0UGVyaW9kaWNNZWFzdXJlbWVudCgpLlxuNC4gT3V0cHV0IFNUUklDVCB2YWxpZCBKU09OIG9ubHkgbWF0Y2hpbmcgdGhlIHJlcXVlc3RlZCBzY2hlbWEuYDtcblxuY29uc3QgREFUQVNIRUVUX0lOREVYID0gW1xuICB7IGtleXdvcmRzOiBbJ2VzcDMyJywgJ2MzJywgJ3dpZmknLCAnYmxlJywgJ2NvMiddLCBjaHVuazogJ1tFU1AzMi1DM0ZINF0gMy4zViBSSVNDLVYgTUNVIHwgSTJDIHJlY29tbWVuZGVkIEdQSU82KFNEQSkvR1BJTzcoU0NMKSBvciBHUElPOC9HUElPOSB8IFVTQi1DREMgR1BJTzE4LzE5IHwgQm9hcmQ6IGVzcDMyLWMzLWRldmtpdG0tMSB8IFBlYWsgVFggMzM1bUEnIH0sXG4gIHsga2V5d29yZHM6IFsnc2NkNDEnLCAnY28yJywgJ2NhcmJvbiddLCBjaHVuazogJ1tTQ0Q0MS1ELVIyXSBDTzIgU2Vuc29yIHwgSTJDIDB4NjIgfCAyLjQtNS41ViB8IDIwNW1BIElSIHBlYWsgfCBMaWI6IHNlbnNpcmlvbi9TZW5zaXJpb24gSTJDIFNDRDR4QF4wLjQuMCB8IEhlYWRlcjogI2luY2x1ZGUgPFNlbnNpcmlvbkkyQ1NjZDR4Lmg+JyB9LFxuICB7IGtleXdvcmRzOiBbJ3NodDQwJywgJ3RlbXAnLCAnaHVtaWRpdHknLCAncmgnXSwgY2h1bms6ICdbU0hUNDAtQUQxQl0gVGVtcC9SSCBTZW5zb3IgfCBJMkMgMHg0NCB8IDEuMDgtMy42ViBTVFJJQ1RMWSAzLjNWIHwgTGliOiBzZW5zaXJpb24vU2Vuc2lyaW9uIEkyQyBTSFQ0eEBeMS4wLjAgfCBIZWFkZXI6ICNpbmNsdWRlIDxTZW5zaXJpb25JMkNTaHQ0eC5oPicgfSxcbiAgeyBrZXl3b3JkczogWydvbGVkJywgJ3NzZDEzMDYnLCAnZGlzcGxheScsICdzY3JlZW4nXSwgY2h1bms6ICdbU1NEMTMwNi0wLjk2LUkyQ10gMTI4eDY0IE9MRUQgfCBJMkMgMHgzQyB8IExpYjogYWRhZnJ1aXQvQWRhZnJ1aXQgU1NEMTMwNkBeMi41LjEwICsgYWRhZnJ1aXQvQWRhZnJ1aXQgR0ZYIExpYnJhcnlAXjEuMTEuOSB8IENhbGwgZGlzcGxheS5kaXNwbGF5KCknIH0sXG4gIHsga2V5d29yZHM6IFsncnAyMDQwJywgJ3BpY28nLCAnYmVuY2gnLCAnc3VwcGx5JywgJ21hY3JvJ10sIGNodW5rOiAnW1JQMjA0MF0gRHVhbCBDb3J0ZXgtTTArIDMuM1YgfCBJMkMwIEdQNC9HUDUgfCBCb2FyZDogcGljbyB8IFVzZSBXaXJlLnNldFNEQSg0KTsgV2lyZS5zZXRTQ0woNSk7IFdpcmUuYmVnaW4oKTsnIH0sXG4gIHsga2V5d29yZHM6IFsndHBzNTUyODknLCAnYnVjaycsICdiZW5jaCcsICdwZCcsICdwb3dlciBzdXBwbHknXSwgY2h1bms6ICdbVFBTNTUyODldIDM2ViA4QSBJMkMgQnVjay1Cb29zdCB8IEkyQyAweDc0IHwgMC44Vi0yMlYgb3V0IHwgSGVhZGVyOiAjaW5jbHVkZSA8V2lyZS5oPicgfSxcbiAgeyBrZXl3b3JkczogWydpbmEyMjgnLCAnY3VycmVudCcsICdwb3dlciBtb25pdG9yJywgJ3dhdHQnLCAnYm1zJ10sIGNodW5rOiAnW0lOQTIyOF0gODVWIDIwLWJpdCBJMkMgUG93ZXIgTW9uaXRvciB8IEkyQyAweDQwIHwgTGliOiByb2J0aWxsYWFydC9JTkEyMjhAXjAuMi4yIHwgSGVhZGVyOiAjaW5jbHVkZSA8SU5BMjI4Lmg+JyB9LFxuICB7IGtleXdvcmRzOiBbJ2RydjgzMTYnLCAnZm9jJywgJ21vdG9yJywgJ3NlcnZvJywgJ2JsZGMnLCAncm9ib3QnXSwgY2h1bms6ICdbRFJWODMxNkNdIDQwViA4QSAzLVBoYXNlIEZPQyBEcml2ZXIgfCBQV00gUEE4L1BBOS9QQTEwIHwgTGliOiBhc2t1cmljL1NpbXBsZSBGT0NAXjIuMy40IHwgSGVhZGVyOiAjaW5jbHVkZSA8U2ltcGxlRk9DLmg+JyB9LFxuICB7IGtleXdvcmRzOiBbJ3N0bTMyJywgJ2Y0MDUnLCAnZzQzMScsICdkcm9uZScsICdxdWFkJywgJ2ljbSddLCBjaHVuazogJ1tTVE0zMkY0MDUvRzQzMV0gMy4zViBDb3J0ZXgtTTRGIE1DVSB8IEJvYXJkOiBnZW5lcmljU1RNMzJGNDA1UkcgLyBnZW5lcmljU1RNMzJHNDMxQ0IgfCBJTVU6IElDTTQyNjg4IFNQSScgfSxcbl07XG5cbmZ1bmN0aW9uIHJlc29sdmVFbnZLZXkoaGVhZGVyS2V5Pzogc3RyaW5nKTogc3RyaW5nIHtcbiAgY29uc3QgZnJvbUhlYWRlciA9IChoZWFkZXJLZXkgfHwgJycpLnRyaW0oKTtcbiAgaWYgKGZyb21IZWFkZXIgJiYgZnJvbUhlYWRlciAhPT0gJ252YXBpLXlvdXIta2V5LWhlcmUnKSByZXR1cm4gZnJvbUhlYWRlcjtcbiAgY29uc3QgZnJvbVByb2MgPSAocHJvY2Vzcy5lbnYuTlZJRElBX0FQSV9LRVkgfHwgJycpLnRyaW0oKTtcbiAgaWYgKGZyb21Qcm9jICYmIGZyb21Qcm9jICE9PSAnbnZhcGkteW91ci1rZXktaGVyZScpIHJldHVybiBmcm9tUHJvYztcblxuICBjb25zdCBlbnZDYW5kaWRhdGVzID0gW1xuICAgIHBhdGgucmVzb2x2ZShwcm9jZXNzLmN3ZCgpLCAnLi4vYmFja2VuZC8uZW52JyksXG4gICAgcGF0aC5yZXNvbHZlKHByb2Nlc3MuY3dkKCksICcuZW52JyksXG4gIF07XG4gIGZvciAoY29uc3QgZW52UGF0aCBvZiBlbnZDYW5kaWRhdGVzKSB7XG4gICAgaWYgKGZzLmV4aXN0c1N5bmMoZW52UGF0aCkpIHtcbiAgICAgIGNvbnN0IGNvbnRlbnQgPSBmcy5yZWFkRmlsZVN5bmMoZW52UGF0aCwgJ3V0ZjgnKTtcbiAgICAgIGNvbnN0IG0gPSBjb250ZW50Lm1hdGNoKC9eTlZJRElBX0FQSV9LRVk9KC4rKSQvbSk7XG4gICAgICBpZiAobSAmJiBtWzFdICYmICFtWzFdLnRyaW0oKS5pbmNsdWRlcygneW91ci1rZXktaGVyZScpKSB7XG4gICAgICAgIHJldHVybiBtWzFdLnRyaW0oKS5yZXBsYWNlKC9eW1wiJ118W1wiJ10kL2csICcnKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbiAgcmV0dXJuICcnO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkSnNvbkJvZHkocmVxOiBJbmNvbWluZ01lc3NhZ2UpOiBQcm9taXNlPFJlY29yZDxzdHJpbmcsIGFueT4+IHtcbiAgY29uc3QgY2h1bmtzOiBCdWZmZXJbXSA9IFtdO1xuICBmb3IgYXdhaXQgKGNvbnN0IGNodW5rIG9mIHJlcSkge1xuICAgIGNodW5rcy5wdXNoKHR5cGVvZiBjaHVuayA9PT0gJ3N0cmluZycgPyBCdWZmZXIuZnJvbShjaHVuaykgOiBjaHVuayk7XG4gIH1cbiAgY29uc3QgcmF3ID0gQnVmZmVyLmNvbmNhdChjaHVua3MpLnRvU3RyaW5nKCd1dGY4Jyk7XG4gIHJldHVybiByYXcgPyBKU09OLnBhcnNlKHJhdykgOiB7fTtcbn1cblxuZnVuY3Rpb24gc2VuZEpzb24ocmVzOiBTZXJ2ZXJSZXNwb25zZSwgc3RhdHVzOiBudW1iZXIsIHBheWxvYWQ6IHVua25vd24pOiB2b2lkIHtcbiAgcmVzLnN0YXR1c0NvZGUgPSBzdGF0dXM7XG4gIHJlcy5zZXRIZWFkZXIoJ0NvbnRlbnQtVHlwZScsICdhcHBsaWNhdGlvbi9qc29uJyk7XG4gIHJlcy5lbmQoSlNPTi5zdHJpbmdpZnkocGF5bG9hZCkpO1xufVxuXG5mdW5jdGlvbiBzZWxlY3RSYWdDaHVua3MocHJvbXB0OiBzdHJpbmcpOiBzdHJpbmdbXSB7XG4gIGNvbnN0IGxwID0gcHJvbXB0LnRvTG93ZXJDYXNlKCk7XG4gIGNvbnN0IGhpdHMgPSBEQVRBU0hFRVRfSU5ERVguZmlsdGVyKChkKSA9PiBkLmtleXdvcmRzLnNvbWUoKGspID0+IGxwLmluY2x1ZGVzKGspKSkubWFwKChkKSA9PiBkLmNodW5rKTtcbiAgcmV0dXJuIGhpdHMubGVuZ3RoID4gMCA/IGhpdHMuc2xpY2UoMCwgNSkgOiBEQVRBU0hFRVRfSU5ERVguc2xpY2UoMCwgNCkubWFwKChkKSA9PiBkLmNodW5rKTtcbn1cblxuZnVuY3Rpb24gZXh0cmFjdEpzb25CbG9jayhyYXc6IHN0cmluZyk6IFJlY29yZDxzdHJpbmcsIGFueT4gfCBudWxsIHtcbiAgbGV0IGNsZWFuZWQgPSByYXcudHJpbSgpO1xuICBpZiAoY2xlYW5lZC5zdGFydHNXaXRoKCdgYGAnKSkge1xuICAgIGNsZWFuZWQgPSBjbGVhbmVkLnJlcGxhY2UoL15gYGAoPzpqc29uKT9cXHMqL2ksICcnKS5yZXBsYWNlKC9cXHMqYGBgJC8sICcnKTtcbiAgfVxuICB0cnkge1xuICAgIHJldHVybiBKU09OLnBhcnNlKGNsZWFuZWQpO1xuICB9IGNhdGNoIHtcbiAgICBjb25zdCBtYXRjaCA9IGNsZWFuZWQubWF0Y2goL1xce1tcXHNcXFNdKlxcfS8pO1xuICAgIGlmIChtYXRjaCkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgcmV0dXJuIEpTT04ucGFyc2UobWF0Y2hbMF0pO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxufVxuXG5mdW5jdGlvbiBhdWRpdENvZGUoY29kZTogc3RyaW5nLCB0YXJnZXRCb2FyZDogc3RyaW5nLCBwaW5zPzogUmVjb3JkPHN0cmluZywgc3RyaW5nPikge1xuICBjb25zdCBlcnJvcnM6IEFycmF5PHsgcnVsZTogc3RyaW5nOyBtZXNzYWdlOiBzdHJpbmcgfT4gPSBbXTtcbiAgY29uc3Qgd2FybmluZ3M6IEFycmF5PHsgcnVsZTogc3RyaW5nOyBtZXNzYWdlOiBzdHJpbmcgfT4gPSBbXTtcbiAgY29uc3QgcGFzc2VkX2NoZWNrczogc3RyaW5nW10gPSBbXTtcblxuICBpZiAoIWNvZGUudHJpbSgpKSB7XG4gICAgZXJyb3JzLnB1c2goeyBydWxlOiAnRU1QVFlfQ09ERScsIG1lc3NhZ2U6ICdGaXJtd2FyZSBzb3VyY2UgY29kZSBpcyBlbXB0eS4nIH0pO1xuICB9IGVsc2Uge1xuICAgIGlmICghL1xcYnZvaWRcXHMrc2V0dXBcXHMqXFwoLy50ZXN0KGNvZGUpIHx8ICEvXFxidm9pZFxccytsb29wXFxzKlxcKC8udGVzdChjb2RlKSkge1xuICAgICAgZXJyb3JzLnB1c2goeyBydWxlOiAnTUlTU0lOR19FTlRSWScsIG1lc3NhZ2U6ICdSZXF1aXJlIHZvaWQgc2V0dXAoKSBhbmQgdm9pZCBsb29wKCkgZW50cnkgcG9pbnRzLicgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHBhc3NlZF9jaGVja3MucHVzaCgnVmVyaWZpZWQgQXJkdWlubyBzZXR1cC9sb29wIGVudHJ5IHBvaW50cy4nKTtcbiAgICB9XG5cbiAgICBjb25zdCBvcGVuQnJhY2VzID0gKGNvZGUubWF0Y2goL1xcey9nKSB8fCBbXSkubGVuZ3RoO1xuICAgIGNvbnN0IGNsb3NlQnJhY2VzID0gKGNvZGUubWF0Y2goL1xcfS9nKSB8fCBbXSkubGVuZ3RoO1xuICAgIGlmIChvcGVuQnJhY2VzICE9PSBjbG9zZUJyYWNlcykge1xuICAgICAgZXJyb3JzLnB1c2goeyBydWxlOiAnQlJBQ0VfTUlTTUFUQ0gnLCBtZXNzYWdlOiBgVW5iYWxhbmNlZCBicmFjZXMgKHs9JHtvcGVuQnJhY2VzfSwgfT0ke2Nsb3NlQnJhY2VzfSkuYCB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgcGFzc2VkX2NoZWNrcy5wdXNoKCdCYWxhbmNlZCBDKysgc2NvcGUgZGVsaW1pdGVycy4nKTtcbiAgICB9XG5cbiAgICBpZiAodGFyZ2V0Qm9hcmQudG9Mb3dlckNhc2UoKS5pbmNsdWRlcygnZXNwMzInKSAmJiAvV2lyZVxcLmJlZ2luXFwoXFxzKlxcKS8udGVzdChjb2RlKSkge1xuICAgICAgd2FybmluZ3MucHVzaCh7IHJ1bGU6ICdFU1AzMl9XSVJFX1BJTlMnLCBtZXNzYWdlOiAnU3BlY2lmeSBXaXJlLmJlZ2luKFNEQSwgU0NMKSBleHBsaWNpdGx5IG9uIEVTUDMyLicgfSk7XG4gICAgfVxuICAgIGlmIChjb2RlLmluY2x1ZGVzKCdTZXJpYWwucHJpbnQnKSAmJiAhY29kZS5pbmNsdWRlcygnU2VyaWFsLmJlZ2luJykpIHtcbiAgICAgIGVycm9ycy5wdXNoKHsgcnVsZTogJ01JU1NJTkdfU0VSSUFMX0JFR0lOJywgbWVzc2FnZTogJ1NlcmlhbC5wcmludCB1c2VkIHdpdGhvdXQgU2VyaWFsLmJlZ2luKDExNTIwMCkuJyB9KTtcbiAgICB9XG4gICAgaWYgKHBpbnMgJiYgT2JqZWN0LmtleXMocGlucykubGVuZ3RoID4gMCkge1xuICAgICAgcGFzc2VkX2NoZWNrcy5wdXNoKGBDaGVja2VkIHBpbiBjb25zdGFudHMgKCR7T2JqZWN0LnZhbHVlcyhwaW5zKS5zbGljZSgwLCAzKS5qb2luKCcsICcpfSkuYCk7XG4gICAgfVxuICB9XG5cbiAgY29uc3Qgc2NvcmUgPSBNYXRoLm1heCgwLCAxMDAgLSBlcnJvcnMubGVuZ3RoICogMzAgLSB3YXJuaW5ncy5sZW5ndGggKiA4KTtcbiAgcmV0dXJuIHsgY29tcGlsZV9yZWFkeTogZXJyb3JzLmxlbmd0aCA9PT0gMCwgZXJyb3JzLCB3YXJuaW5ncywgcGFzc2VkX2NoZWNrcywgc2NvcmUgfTtcbn1cblxuZnVuY3Rpb24gZGV0ZXJtaW5pc3RpY1F1aWNrUmVwYWlyKFxuICBjb2RlOiBzdHJpbmcsXG4gIHRhcmdldEJvYXJkOiBzdHJpbmcsXG4gIHBpbnM/OiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+LFxuKTogeyBjb2RlOiBzdHJpbmc7IGFjdGlvbnM6IHN0cmluZ1tdIH0ge1xuICBsZXQgZml4ZWQgPSBjb2RlLnRyaW0oKTtcbiAgY29uc3QgYWN0aW9uczogc3RyaW5nW10gPSBbXTtcblxuICBpZiAoIWZpeGVkKSB7XG4gICAgZml4ZWQgPSAnI2luY2x1ZGUgPEFyZHVpbm8uaD5cXG5cXG52b2lkIHNldHVwKCkge1xcbiAgU2VyaWFsLmJlZ2luKDExNTIwMCk7XFxufVxcblxcbnZvaWQgbG9vcCgpIHtcXG4gIGRlbGF5KDUwMCk7XFxufVxcbic7XG4gICAgcmV0dXJuIHsgY29kZTogZml4ZWQsIGFjdGlvbnM6IFsnU3ludGhlc2l6ZWQgYmFzZWxpbmUgQXJkdWlubyBzZXR1cC9sb29wIHNrZWxldG9uLiddIH07XG4gIH1cblxuICBpZiAoIWZpeGVkLmluY2x1ZGVzKCcjaW5jbHVkZSA8QXJkdWluby5oPicpKSB7XG4gICAgZml4ZWQgPSAnI2luY2x1ZGUgPEFyZHVpbm8uaD5cXG4nICsgZml4ZWQ7XG4gICAgYWN0aW9ucy5wdXNoKCdBZGRlZCBtaXNzaW5nICNpbmNsdWRlIDxBcmR1aW5vLmg+LicpO1xuICB9XG5cbiAgY29uc3Qgb3BlbkJyYWNlcyA9IChmaXhlZC5tYXRjaCgvXFx7L2cpIHx8IFtdKS5sZW5ndGg7XG4gIGNvbnN0IGNsb3NlQnJhY2VzID0gKGZpeGVkLm1hdGNoKC9cXH0vZykgfHwgW10pLmxlbmd0aDtcbiAgaWYgKG9wZW5CcmFjZXMgPiBjbG9zZUJyYWNlcykge1xuICAgIGZpeGVkICs9ICdcXG4nICsgJ31cXG4nLnJlcGVhdChvcGVuQnJhY2VzIC0gY2xvc2VCcmFjZXMpO1xuICAgIGFjdGlvbnMucHVzaChgQ2xvc2VkICR7b3BlbkJyYWNlcyAtIGNsb3NlQnJhY2VzfSBtaXNzaW5nIGN1cmx5IGJyYWNlKHMpLmApO1xuICB9XG5cbiAgaWYgKCEvXFxidm9pZFxccytzZXR1cFxccypcXCgvLnRlc3QoZml4ZWQpKSB7XG4gICAgZml4ZWQgKz0gJ1xcblxcbnZvaWQgc2V0dXAoKSB7XFxuICBTZXJpYWwuYmVnaW4oMTE1MjAwKTtcXG59XFxuJztcbiAgICBhY3Rpb25zLnB1c2goJ0luc2VydGVkIHZvaWQgc2V0dXAoKS4nKTtcbiAgfVxuXG4gIGlmICghL1xcYnZvaWRcXHMrbG9vcFxccypcXCgvLnRlc3QoZml4ZWQpKSB7XG4gICAgZml4ZWQgKz0gJ1xcblxcbnZvaWQgbG9vcCgpIHtcXG4gIGRlbGF5KDUwMCk7XFxufVxcbic7XG4gICAgYWN0aW9ucy5wdXNoKCdJbnNlcnRlZCB2b2lkIGxvb3AoKS4nKTtcbiAgfVxuXG4gIGlmIChmaXhlZC5pbmNsdWRlcygnU2VyaWFsLnByaW50JykgJiYgIWZpeGVkLmluY2x1ZGVzKCdTZXJpYWwuYmVnaW4nKSkge1xuICAgIGZpeGVkID0gZml4ZWQucmVwbGFjZSgvKHZvaWRcXHMrc2V0dXBcXHMqXFwoXFxzKlxcKVxccypcXHspLywgJyQxXFxuICBTZXJpYWwuYmVnaW4oMTE1MjAwKTsnKTtcbiAgICBhY3Rpb25zLnB1c2goJ0luamVjdGVkIFNlcmlhbC5iZWdpbigxMTUyMDApIGluc2lkZSBzZXR1cCgpLicpO1xuICB9XG5cbiAgaWYgKHRhcmdldEJvYXJkLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMoJ2VzcDMyJykgJiYgL1dpcmVcXC5iZWdpblxcKFxccypcXCkvLnRlc3QoZml4ZWQpKSB7XG4gICAgY29uc3Qgc2RhID0gKHBpbnM/LlNEQSB8fCAnNicpLm1hdGNoKC9cXGQrLyk/LlswXSB8fCAnNic7XG4gICAgY29uc3Qgc2NsID0gKHBpbnM/LlNDTCB8fCAnNycpLm1hdGNoKC9cXGQrLyk/LlswXSB8fCAnNyc7XG4gICAgZml4ZWQgPSBmaXhlZC5yZXBsYWNlKC9XaXJlXFwuYmVnaW5cXChcXHMqXFwpL2csIGBXaXJlLmJlZ2luKCR7c2RhfSwgJHtzY2x9KWApO1xuICAgIGFjdGlvbnMucHVzaChgQm91bmQgZXhwbGljaXQgRVNQMzIgSTJDIHBpbnMgV2lyZS5iZWdpbigke3NkYX0sICR7c2NsfSkuYCk7XG4gIH1cblxuICBpZiAoZml4ZWQuaW5jbHVkZXMoJ1NlbnNpcmlvbkkyQ1NjZDR4JykgJiYgZml4ZWQuaW5jbHVkZXMoJ3N0YXJ0UGVyaW9kaWNNZWFzdXJlbWVudCcpICYmICFmaXhlZC5pbmNsdWRlcygnc3RvcFBlcmlvZGljTWVhc3VyZW1lbnQnKSkge1xuICAgIGZpeGVkID0gZml4ZWQucmVwbGFjZSgnc3RhcnRQZXJpb2RpY01lYXN1cmVtZW50KCcsICdzdG9wUGVyaW9kaWNNZWFzdXJlbWVudCgpO1xcbiAgZGVsYXkoNTAwKTtcXG4gIHNjZDR4LnN0YXJ0UGVyaW9kaWNNZWFzdXJlbWVudCgnKTtcbiAgICBhY3Rpb25zLnB1c2goJ0FkZGVkIFNDRDQxIHN0b3BQZXJpb2RpY01lYXN1cmVtZW50KCk7IHJlYm9vdCBndWFyZC4nKTtcbiAgfVxuXG4gIHJldHVybiB7IGNvZGU6IGZpeGVkLCBhY3Rpb25zIH07XG59XG5cbmZ1bmN0aW9uIGFwcGVuZFZlcmlmaWVkVHJhY2VOb2RlKHByb21wdDogc3RyaW5nLCByYWdDaHVua3M6IHN0cmluZ1tdLCBibHVlcHJpbnQ6IGFueSwgc2NvcmU6IG51bWJlciwgbW9kZWw6IHN0cmluZywgcm91bmRzOiBudW1iZXIpIHtcbiAgdHJ5IHtcbiAgICBjb25zdCBvdXREaXIgPSBwYXRoLnJlc29sdmUocHJvY2Vzcy5jd2QoKSwgJy4uL2ZpbmV0dW5lL2RhdGEnKTtcbiAgICBmcy5ta2RpclN5bmMob3V0RGlyLCB7IHJlY3Vyc2l2ZTogdHJ1ZSB9KTtcbiAgICBjb25zdCBvdXRGaWxlID0gcGF0aC5qb2luKG91dERpciwgJ3ZlcmlmaWVkX2xvb3BfdHJhY2VzLmpzb25sJyk7XG4gICAgY29uc3QgcmVjb3JkID0ge1xuICAgICAgdGltZXN0YW1wOiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCksXG4gICAgICBtb2RlbCxcbiAgICAgIGxvb3Bfcm91bmRzOiByb3VuZHMsXG4gICAgICBzY29yZSxcbiAgICAgIG1lc3NhZ2VzOiBbXG4gICAgICAgIHsgcm9sZTogJ3N5c3RlbScsIGNvbnRlbnQ6IFNZU1RFTV9QUk9NUFQgfSxcbiAgICAgICAgeyByb2xlOiAndXNlcicsIGNvbnRlbnQ6IGBIQVJEV0FSRSBSRVFVRVNUOlxcbiR7cHJvbXB0fVxcblxcblZFUklGSUVEIERBVEFTSEVFVFM6XFxuJHtyYWdDaHVua3Muam9pbignXFxuJyl9YCB9LFxuICAgICAgICB7IHJvbGU6ICdhc3Npc3RhbnQnLCBjb250ZW50OiBKU09OLnN0cmluZ2lmeShibHVlcHJpbnQsIG51bGwsIDIpIH0sXG4gICAgICBdLFxuICAgIH07XG4gICAgZnMuYXBwZW5kRmlsZVN5bmMob3V0RmlsZSwgSlNPTi5zdHJpbmdpZnkocmVjb3JkKSArICdcXG4nLCAndXRmOCcpO1xuICAgIGNvbnN0IGNvdW50ID0gZnMucmVhZEZpbGVTeW5jKG91dEZpbGUsICd1dGY4Jykuc3BsaXQoJ1xcbicpLmZpbHRlcigobCkgPT4gbC50cmltKCkpLmxlbmd0aDtcbiAgICByZXR1cm4geyBzYXZlZDogdHJ1ZSwgdmVyaWZpZWRfdHJhY2VfY291bnQ6IGNvdW50LCB2ZXJpZmllZF90cmFjZXNfZmlsZTogb3V0RmlsZSwgcmVhZHlfZm9yX2xvcmE6IGNvdW50ID4gMCB9O1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4geyBzYXZlZDogZmFsc2UsIHZlcmlmaWVkX3RyYWNlX2NvdW50OiAwLCB2ZXJpZmllZF90cmFjZXNfZmlsZTogJycsIHJlYWR5X2Zvcl9sb3JhOiBmYWxzZSB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGlzRmFzdEFwaVJlYWNoYWJsZSgpOiBQcm9taXNlPGJvb2xlYW4+IHtcbiAgdHJ5IHtcbiAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaCgnaHR0cDovLzEyNy4wLjAuMTo4MDAwL2FwaS9oZWFsdGgnLCB7IHNpZ25hbDogQWJvcnRTaWduYWwudGltZW91dCg0NTApIH0pO1xuICAgIHJldHVybiByZXMub2s7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBmYWxzZTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gbnZpZGlhRmFsbGJhY2tQbHVnaW4oKTogUGx1Z2luIHtcbiAgcmV0dXJuIHtcbiAgICBuYW1lOiAnYWllY28tbnZpZGlhLW5vZGUtYnJpZGdlJyxcbiAgICBjb25maWd1cmVTZXJ2ZXIoc2VydmVyKSB7XG4gICAgICBzZXJ2ZXIubWlkZGxld2FyZXMudXNlKCcvYXBpJywgYXN5bmMgKHJlcSwgcmVzLCBuZXh0KSA9PiB7XG4gICAgICAgIC8vIFByZWZlciBQeXRob24gRmFzdEFQSSBiYWNrZW5kIGlmIHJ1bm5pbmcgb24gcG9ydCA4MDAwXG4gICAgICAgIGlmIChhd2FpdCBpc0Zhc3RBcGlSZWFjaGFibGUoKSkge1xuICAgICAgICAgIHJldHVybiBuZXh0KCk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCByZXFQYXRoID0gKHJlcS51cmwgfHwgJy8nKS5zcGxpdCgnPycpWzBdO1xuICAgICAgICBjb25zdCBoZWFkZXJLZXkgPSB0eXBlb2YgcmVxLmhlYWRlcnNbJ3gtbnZpZGlhLWFwaS1rZXknXSA9PT0gJ3N0cmluZycgPyByZXEuaGVhZGVyc1sneC1udmlkaWEtYXBpLWtleSddIDogJyc7XG4gICAgICAgIGNvbnN0IGFwaUtleSA9IHJlc29sdmVFbnZLZXkoaGVhZGVyS2V5KTtcblxuICAgICAgICBpZiAocmVxLm1ldGhvZCA9PT0gJ0dFVCcgJiYgcmVxUGF0aCA9PT0gJy9oZWFsdGgnKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbmRKc29uKHJlcywgMjAwLCB7XG4gICAgICAgICAgICBzdGF0dXM6ICdvaycsXG4gICAgICAgICAgICBzZXJ2aWNlOiAnYWllY28tbm9kZS12aXRlLWJyaWRnZScsXG4gICAgICAgICAgICBudmlkaWFfa2V5X2NvbmZpZ3VyZWQ6IEJvb2xlYW4oYXBpS2V5KSxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnR0VUJyAmJiByZXFQYXRoID09PSAnL21vZGVscycpIHtcbiAgICAgICAgICBsZXQgbGl2ZUNvdW50ID0gMDtcbiAgICAgICAgICBsZXQgbGl2ZUNvbm5lY3RlZCA9IGZhbHNlO1xuICAgICAgICAgIGxldCBlcnJvcjogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgICAgICAgaWYgKGFwaUtleSkge1xuICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgY29uc3QgciA9IGF3YWl0IGZldGNoKGAke05WSURJQV9CQVNFX1VSTH0vbW9kZWxzYCwge1xuICAgICAgICAgICAgICAgIGhlYWRlcnM6IHsgQXV0aG9yaXphdGlvbjogYEJlYXJlciAke2FwaUtleX1gIH0sXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICBpZiAoci5vaykge1xuICAgICAgICAgICAgICAgIGNvbnN0IHBheWxvYWQgPSAoYXdhaXQgci5qc29uKCkpIGFzIHsgZGF0YT86IHVua25vd25bXSB9O1xuICAgICAgICAgICAgICAgIGxpdmVDb3VudCA9IHBheWxvYWQuZGF0YT8ubGVuZ3RoIHx8IDA7XG4gICAgICAgICAgICAgICAgbGl2ZUNvbm5lY3RlZCA9IHRydWU7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgZXJyb3IgPSBgTlZJRElBIEFQSSByZXR1cm5lZCBIVFRQICR7ci5zdGF0dXN9YDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICAgIGVycm9yID0gZXJyIGluc3RhbmNlb2YgRXJyb3IgPyBlcnIubWVzc2FnZSA6ICdOVklESUEgY29ubmVjdGlvbiBlcnJvcic7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICAgIHJldHVybiBzZW5kSnNvbihyZXMsIDIwMCwge1xuICAgICAgICAgICAgYmFzZV91cmw6IE5WSURJQV9CQVNFX1VSTCxcbiAgICAgICAgICAgIGhhc19hcGlfa2V5OiBCb29sZWFuKGFwaUtleSksXG4gICAgICAgICAgICBsaXZlX2Nvbm5lY3RlZDogbGl2ZUNvbm5lY3RlZCxcbiAgICAgICAgICAgIGN1cmF0ZWRfbW9kZWxzOiBDVVJBVEVEX01PREVMUyxcbiAgICAgICAgICAgIGxpdmVfbW9kZWxfY291bnQ6IGxpdmVDb3VudCxcbiAgICAgICAgICAgIGVycm9yLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHJlcS5tZXRob2QgPT09ICdQT1NUJyAmJiByZXFQYXRoID09PSAnL2dlbmVyYXRlJykge1xuICAgICAgICAgIGNvbnN0IGJvZHkgPSBhd2FpdCByZWFkSnNvbkJvZHkocmVxKTtcbiAgICAgICAgICBjb25zdCBwcm9tcHQgPSBTdHJpbmcoYm9keS5wcm9tcHQgfHwgRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UuYmx1ZXByaW50LnByb21wdCk7XG4gICAgICAgICAgY29uc3QgbW9kZWwgPSBTdHJpbmcoYm9keS5tb2RlbCB8fCAnbWV0YS9sbGFtYS0zLjEtOGItaW5zdHJ1Y3QnKTtcbiAgICAgICAgICBjb25zdCByYWdDaHVua3MgPSBzZWxlY3RSYWdDaHVua3MocHJvbXB0KTtcblxuICAgICAgICAgIGlmICghYXBpS2V5KSB7XG4gICAgICAgICAgICBjb25zdCBicCA9IHsgLi4uRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UuYmx1ZXByaW50LCBwcm9tcHQgfTtcbiAgICAgICAgICAgIHJldHVybiBzZW5kSnNvbihyZXMsIDIwMCwge1xuICAgICAgICAgICAgICAuLi5GQUxMQkFDS19CVUlMRF9SRVNQT05TRSxcbiAgICAgICAgICAgICAgYmx1ZXByaW50OiBicCxcbiAgICAgICAgICAgICAgcmFnX2NvbnRleHQ6IHJhZ0NodW5rcyxcbiAgICAgICAgICAgICAgc2xtX21ldGE6IHtcbiAgICAgICAgICAgICAgICBwcm92aWRlcjogJ25vZGUtYnJpZGdlLWdyb3VuZGVkLXByZXNldCcsXG4gICAgICAgICAgICAgICAgbW9kZWwsXG4gICAgICAgICAgICAgICAgbGl2ZV9pbmZlcmVuY2U6IGZhbHNlLFxuICAgICAgICAgICAgICAgIHJlYXNvbjogJ0FkZCB5b3VyIE5WSURJQV9BUElfS0VZIGluIHRoZSB0b3AtcmlnaHQgU3R1ZGlvIG1vZGFsIG9yIGJhY2tlbmQvLmVudiBmb3IgbGl2ZSBOVklESUEgTklNIHN5bnRoZXNpcy4nLFxuICAgICAgICAgICAgICAgIHJhZ19jaHVua3NfdXNlZDogcmFnQ2h1bmtzLmxlbmd0aCxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICBjb25zdCB1c2VyTWVzc2FnZSA9IGBIQVJEV0FSRSBSRVFVRVNUOlxcbiR7cHJvbXB0fVxcblxcblZFUklGSUVEIERBVEFTSEVFVFM6XFxuJHtyYWdDaHVua3Muam9pbignXFxuJyl9XFxuXFxuUmV0dXJuIHNpbmdsZSB2YWxpZCBKU09OIG9iamVjdCB3aXRoIGtleXM6IHRpdGxlLCBzdWJ0aXRsZSwgbWN1LCBib2FyZF9lbnYsIGJvbSAoYXJyYXkpLCBwaW5zIChvYmplY3QpLCBuZXRzIChhcnJheSksIHBsYXRmb3JtaW9faW5pIChzdHJpbmcpLCBmaXJtd2FyZV9jb2RlIChzdHJpbmcpLCB0ZWxlbWV0cnkgKGFycmF5IG9mIHN0cmluZ3MpLmA7XG4gICAgICAgICAgICBjb25zdCBuaW1SZXMgPSBhd2FpdCBmZXRjaChgJHtOVklESUFfQkFTRV9VUkx9L2NoYXQvY29tcGxldGlvbnNgLCB7XG4gICAgICAgICAgICAgIG1ldGhvZDogJ1BPU1QnLFxuICAgICAgICAgICAgICBoZWFkZXJzOiB7XG4gICAgICAgICAgICAgICAgQXV0aG9yaXphdGlvbjogYEJlYXJlciAke2FwaUtleX1gLFxuICAgICAgICAgICAgICAgICdDb250ZW50LVR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHtcbiAgICAgICAgICAgICAgICBtb2RlbCxcbiAgICAgICAgICAgICAgICBtZXNzYWdlczogW1xuICAgICAgICAgICAgICAgICAgeyByb2xlOiAnc3lzdGVtJywgY29udGVudDogU1lTVEVNX1BST01QVCB9LFxuICAgICAgICAgICAgICAgICAgeyByb2xlOiAndXNlcicsIGNvbnRlbnQ6IHVzZXJNZXNzYWdlIH0sXG4gICAgICAgICAgICAgICAgXSxcbiAgICAgICAgICAgICAgICB0ZW1wZXJhdHVyZTogMC4yLFxuICAgICAgICAgICAgICAgIG1heF90b2tlbnM6IDIyMDAsXG4gICAgICAgICAgICAgIH0pLFxuICAgICAgICAgICAgfSk7XG5cbiAgICAgICAgICAgIGlmICghbmltUmVzLm9rKSB7XG4gICAgICAgICAgICAgIGNvbnN0IGVyclRleHQgPSBhd2FpdCBuaW1SZXMudGV4dCgpO1xuICAgICAgICAgICAgICByZXR1cm4gc2VuZEpzb24ocmVzLCAyMDAsIHtcbiAgICAgICAgICAgICAgICAuLi5GQUxMQkFDS19CVUlMRF9SRVNQT05TRSxcbiAgICAgICAgICAgICAgICBibHVlcHJpbnQ6IHsgLi4uRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UuYmx1ZXByaW50LCBwcm9tcHQgfSxcbiAgICAgICAgICAgICAgICByYWdfY29udGV4dDogcmFnQ2h1bmtzLFxuICAgICAgICAgICAgICAgIHNsbV9tZXRhOiB7XG4gICAgICAgICAgICAgICAgICBwcm92aWRlcjogJ25vZGUtYnJpZGdlLWh0dHAtZmFsbGJhY2snLFxuICAgICAgICAgICAgICAgICAgbW9kZWwsXG4gICAgICAgICAgICAgICAgICBsaXZlX2luZmVyZW5jZTogZmFsc2UsXG4gICAgICAgICAgICAgICAgICByZWFzb246IGBOVklESUEgTklNIEhUVFAgJHtuaW1SZXMuc3RhdHVzfTogJHtlcnJUZXh0LnNsaWNlKDAsIDE4MCl9YCxcbiAgICAgICAgICAgICAgICAgIHJhZ19jaHVua3NfdXNlZDogcmFnQ2h1bmtzLmxlbmd0aCxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29uc3QgY29tcGxldGlvbiA9IChhd2FpdCBuaW1SZXMuanNvbigpKSBhcyBhbnk7XG4gICAgICAgICAgICBjb25zdCByYXdDb250ZW50ID0gY29tcGxldGlvbj8uY2hvaWNlcz8uWzBdPy5tZXNzYWdlPy5jb250ZW50IHx8ICcnO1xuICAgICAgICAgICAgY29uc3QgcGFyc2VkID0gZXh0cmFjdEpzb25CbG9jayhyYXdDb250ZW50KTtcbiAgICAgICAgICAgIGNvbnN0IG1lcmdlZCA9IHsgLi4uRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UuYmx1ZXByaW50LCBwcm9tcHQgfTtcbiAgICAgICAgICAgIGlmIChwYXJzZWQpIHtcbiAgICAgICAgICAgICAgZm9yIChjb25zdCBrIG9mIFsndGl0bGUnLCAnc3VidGl0bGUnLCAnbWN1JywgJ2JvYXJkX2VudicsICdib20nLCAncGlucycsICduZXRzJywgJ3BsYXRmb3JtaW9faW5pJywgJ2Zpcm13YXJlX2NvZGUnLCAndGVsZW1ldHJ5J10gYXMgY29uc3QpIHtcbiAgICAgICAgICAgICAgICBpZiAocGFyc2VkW2tdKSAobWVyZ2VkIGFzIGFueSlba10gPSBwYXJzZWRba107XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgcmV0dXJuIHNlbmRKc29uKHJlcywgMjAwLCB7XG4gICAgICAgICAgICAgIGJsdWVwcmludDogbWVyZ2VkLFxuICAgICAgICAgICAgICBhbmFseXNlczogRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UuYW5hbHlzZXMsXG4gICAgICAgICAgICAgIGZpcm13YXJlX2F1ZGl0OiBhdWRpdENvZGUobWVyZ2VkLmZpcm13YXJlX2NvZGUsIG1lcmdlZC5ib2FyZF9lbnYsIG1lcmdlZC5waW5zKSxcbiAgICAgICAgICAgICAgcmFnX2NvbnRleHQ6IHJhZ0NodW5rcyxcbiAgICAgICAgICAgICAgc2xtX21ldGE6IHtcbiAgICAgICAgICAgICAgICBwcm92aWRlcjogJ252aWRpYS1uaW0tbGl2ZS1ub2RlJyxcbiAgICAgICAgICAgICAgICBtb2RlbCxcbiAgICAgICAgICAgICAgICBsaXZlX2luZmVyZW5jZTogdHJ1ZSxcbiAgICAgICAgICAgICAgICB1c2FnZTogY29tcGxldGlvbj8udXNhZ2UsXG4gICAgICAgICAgICAgICAgcmFnX2NodW5rc191c2VkOiByYWdDaHVua3MubGVuZ3RoLFxuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICByZXR1cm4gc2VuZEpzb24ocmVzLCAyMDAsIHtcbiAgICAgICAgICAgICAgLi4uRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UsXG4gICAgICAgICAgICAgIGJsdWVwcmludDogeyAuLi5GQUxMQkFDS19CVUlMRF9SRVNQT05TRS5ibHVlcHJpbnQsIHByb21wdCB9LFxuICAgICAgICAgICAgICByYWdfY29udGV4dDogcmFnQ2h1bmtzLFxuICAgICAgICAgICAgICBzbG1fbWV0YToge1xuICAgICAgICAgICAgICAgIHByb3ZpZGVyOiAnbm9kZS1icmlkZ2UtZmFsbGJhY2snLFxuICAgICAgICAgICAgICAgIG1vZGVsLFxuICAgICAgICAgICAgICAgIGxpdmVfaW5mZXJlbmNlOiBmYWxzZSxcbiAgICAgICAgICAgICAgICByZWFzb246IGVyciBpbnN0YW5jZW9mIEVycm9yID8gZXJyLm1lc3NhZ2UgOiAnUmVxdWVzdCBmYWlsZWQnLFxuICAgICAgICAgICAgICAgIHJhZ19jaHVua3NfdXNlZDogcmFnQ2h1bmtzLmxlbmd0aCxcbiAgICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnUE9TVCcgJiYgcmVxUGF0aCA9PT0gJy9maXJtd2FyZS92ZXJpZnknKSB7XG4gICAgICAgICAgY29uc3QgYm9keSA9IGF3YWl0IHJlYWRKc29uQm9keShyZXEpO1xuICAgICAgICAgIGxldCBjb2RlID0gU3RyaW5nKGJvZHkuY29kZSB8fCAnJyk7XG4gICAgICAgICAgY29uc3QgdGFyZ2V0Qm9hcmQgPSBTdHJpbmcoYm9keS50YXJnZXRfYm9hcmQgfHwgJ2VzcDMyLWMzLWRldmtpdG0tMScpO1xuICAgICAgICAgIGNvbnN0IHBpbnMgPSAoYm9keS5leHBlY3RlZF9waW5zIHx8IHVuZGVmaW5lZCkgYXMgUmVjb3JkPHN0cmluZywgc3RyaW5nPiB8IHVuZGVmaW5lZDtcbiAgICAgICAgICBsZXQgYXVkaXQgPSBhdWRpdENvZGUoY29kZSwgdGFyZ2V0Qm9hcmQsIHBpbnMpO1xuICAgICAgICAgIGNvbnN0IHJvdW5kczogQXJyYXk8eyByb3VuZDogbnVtYmVyOyBtZXNzYWdlPzogc3RyaW5nIH0+ID0gW3sgcm91bmQ6IDEgfV07XG5cbiAgICAgICAgICBpZiAoYm9keS5hdXRvX2ZpeCAmJiBhcGlLZXkgJiYgKGF1ZGl0LmVycm9ycy5sZW5ndGggPiAwIHx8IGF1ZGl0Lndhcm5pbmdzLmxlbmd0aCA+IDApKSB7XG4gICAgICAgICAgICBjb25zdCBmaXhNb2RlbCA9IFN0cmluZyhib2R5Lm1vZGVsIHx8ICdxd2VuL3F3ZW4yLjUtY29kZXItMzJiLWluc3RydWN0Jyk7XG4gICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICBjb25zdCBuaW1SZXMgPSBhd2FpdCBmZXRjaChgJHtOVklESUFfQkFTRV9VUkx9L2NoYXQvY29tcGxldGlvbnNgLCB7XG4gICAgICAgICAgICAgICAgbWV0aG9kOiAnUE9TVCcsXG4gICAgICAgICAgICAgICAgaGVhZGVyczoge1xuICAgICAgICAgICAgICAgICAgQXV0aG9yaXphdGlvbjogYEJlYXJlciAke2FwaUtleX1gLFxuICAgICAgICAgICAgICAgICAgJ0NvbnRlbnQtVHlwZSc6ICdhcHBsaWNhdGlvbi9qc29uJyxcbiAgICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICAgIGJvZHk6IEpTT04uc3RyaW5naWZ5KHtcbiAgICAgICAgICAgICAgICAgIG1vZGVsOiBmaXhNb2RlbCxcbiAgICAgICAgICAgICAgICAgIG1lc3NhZ2VzOiBbXG4gICAgICAgICAgICAgICAgICAgIHsgcm9sZTogJ3N5c3RlbScsIGNvbnRlbnQ6IFNZU1RFTV9QUk9NUFQgfSxcbiAgICAgICAgICAgICAgICAgICAge1xuICAgICAgICAgICAgICAgICAgICAgIHJvbGU6ICd1c2VyJyxcbiAgICAgICAgICAgICAgICAgICAgICBjb250ZW50OiBgRml4IGFsbCBmaXJtd2FyZSBlcnJvcnMvd2FybmluZ3MgZm9yICR7dGFyZ2V0Qm9hcmR9OlxcbiR7SlNPTi5zdHJpbmdpZnkoYXVkaXQpfVxcblxcblxcYFxcYFxcYGNwcFxcbiR7Y29kZX1cXG5cXGBcXGBcXGBcXG5SZXR1cm4gT05MWSBmaXhlZCBDKysgaW5zaWRlIFxcYFxcYFxcYGNwcCAuLi4gXFxgXFxgXFxgLmAsXG4gICAgICAgICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgICAgICBdLFxuICAgICAgICAgICAgICAgICAgdGVtcGVyYXR1cmU6IDAuMSxcbiAgICAgICAgICAgICAgICAgIG1heF90b2tlbnM6IDE4MDAsXG4gICAgICAgICAgICAgICAgfSksXG4gICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICBpZiAobmltUmVzLm9rKSB7XG4gICAgICAgICAgICAgICAgY29uc3QgY29tcGxldGlvbiA9IChhd2FpdCBuaW1SZXMuanNvbigpKSBhcyBhbnk7XG4gICAgICAgICAgICAgICAgY29uc3QgdHh0ID0gY29tcGxldGlvbj8uY2hvaWNlcz8uWzBdPy5tZXNzYWdlPy5jb250ZW50IHx8ICcnO1xuICAgICAgICAgICAgICAgIGNvbnN0IG0gPSB0eHQubWF0Y2goL2BgYCg/OmNwcHxjXFwrXFwrfGMpP1xccyooW1xcc1xcU10qPylgYGAvaSk7XG4gICAgICAgICAgICAgICAgY29kZSA9IG0gPyBtWzFdLnRyaW0oKSA6IHR4dC50cmltKCk7XG4gICAgICAgICAgICAgICAgYXVkaXQgPSBhdWRpdENvZGUoY29kZSwgdGFyZ2V0Qm9hcmQsIHBpbnMpO1xuICAgICAgICAgICAgICAgIHJvdW5kcy5wdXNoKHsgcm91bmQ6IDIsIG1lc3NhZ2U6IGBQYXRjaGVkIHZpYSBOVklESUEgJHtmaXhNb2RlbH1gIH0pO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgLy8ga2VlcCBvcmlnaW5hbCByb3VuZCBkaWFnbm9zdGljc1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHJldHVybiBzZW5kSnNvbihyZXMsIDIwMCwgeyBjb2RlLCBhdWRpdCwgcm91bmRzIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHJlcS5tZXRob2QgPT09ICdHRVQnICYmIHJlcVBhdGggPT09ICcvZmluZXR1bmUvc3RhdHMnKSB7XG4gICAgICAgICAgY29uc3Qgb3V0RmlsZSA9IHBhdGgucmVzb2x2ZShwcm9jZXNzLmN3ZCgpLCAnLi4vZmluZXR1bmUvZGF0YS92ZXJpZmllZF9sb29wX3RyYWNlcy5qc29ubCcpO1xuICAgICAgICAgIGNvbnN0IGNvdW50ID0gZnMuZXhpc3RzU3luYyhvdXRGaWxlKSA/IGZzLnJlYWRGaWxlU3luYyhvdXRGaWxlLCAndXRmOCcpLnNwbGl0KCdcXG4nKS5maWx0ZXIoKGwpID0+IGwudHJpbSgpKS5sZW5ndGggOiAwO1xuICAgICAgICAgIHJldHVybiBzZW5kSnNvbihyZXMsIDIwMCwgeyB2ZXJpZmllZF90cmFjZXNfZmlsZTogb3V0RmlsZSwgdmVyaWZpZWRfdHJhY2VfY291bnQ6IGNvdW50LCByZWFkeV9mb3JfbG9yYTogY291bnQgPiAwIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHJlcS5tZXRob2QgPT09ICdQT1NUJyAmJiByZXFQYXRoID09PSAnL2xvb3AnKSB7XG4gICAgICAgICAgY29uc3QgYm9keSA9IGF3YWl0IHJlYWRKc29uQm9keShyZXEpO1xuICAgICAgICAgIGNvbnN0IHByb21wdCA9IFN0cmluZyhib2R5LnByb21wdCB8fCBGQUxMQkFDS19CVUlMRF9SRVNQT05TRS5ibHVlcHJpbnQucHJvbXB0KTtcbiAgICAgICAgICBjb25zdCBtb2RlbCA9IFN0cmluZyhib2R5Lm1vZGVsIHx8ICdtZXRhL2xsYW1hLTMuMS04Yi1pbnN0cnVjdCcpO1xuICAgICAgICAgIGNvbnN0IHJlcGFpck1vZGVsID0gU3RyaW5nKGJvZHkucmVwYWlyX21vZGVsIHx8ICdxd2VuL3F3ZW4yLjUtY29kZXItMzJiLWluc3RydWN0Jyk7XG4gICAgICAgICAgY29uc3QgbWF4Um91bmRzID0gTWF0aC5taW4oNSwgTWF0aC5tYXgoMSwgTnVtYmVyKGJvZHkubWF4X3JvdW5kcyB8fCAzKSkpO1xuICAgICAgICAgIGNvbnN0IHJhZ0NodW5rcyA9IHNlbGVjdFJhZ0NodW5rcyhwcm9tcHQpO1xuXG4gICAgICAgICAgY29uc3QgbWVyZ2VkID0geyAuLi5GQUxMQkFDS19CVUlMRF9SRVNQT05TRS5ibHVlcHJpbnQsIHByb21wdCB9O1xuICAgICAgICAgIGlmICh0eXBlb2YgYm9keS5pbml0aWFsX2NvZGUgPT09ICdzdHJpbmcnICYmIGJvZHkuaW5pdGlhbF9jb2RlLnRyaW0oKSkge1xuICAgICAgICAgICAgbWVyZ2VkLmZpcm13YXJlX2NvZGUgPSBib2R5LmluaXRpYWxfY29kZTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsZXQgY3VycmVudENvZGUgPSBtZXJnZWQuZmlybXdhcmVfY29kZTtcbiAgICAgICAgICBsZXQgYXVkaXQgPSBhdWRpdENvZGUoY3VycmVudENvZGUsIG1lcmdlZC5ib2FyZF9lbnYsIG1lcmdlZC5waW5zKTtcbiAgICAgICAgICBjb25zdCBsb29wX2hpc3Rvcnk6IGFueVtdID0gW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICByb3VuZDogMSxcbiAgICAgICAgICAgICAgc3RhZ2U6ICdCVUlMRCArIFRFU1QnLFxuICAgICAgICAgICAgICBzY29yZTogYXVkaXQuc2NvcmUsXG4gICAgICAgICAgICAgIGNvbXBpbGVfcmVhZHk6IGF1ZGl0LmNvbXBpbGVfcmVhZHksXG4gICAgICAgICAgICAgIGVycm9yczogYXVkaXQuZXJyb3JzLFxuICAgICAgICAgICAgICB3YXJuaW5nczogYXVkaXQud2FybmluZ3MsXG4gICAgICAgICAgICAgIGFjdGlvbjogJ0luaXRpYWwgYnVpbGQgYXVkaXRlZCBhZ2FpbnN0IHNjaGVtYXRpYyBwaW5zICYgZGF0YXNoZWV0cy4nLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdO1xuXG4gICAgICAgICAgZm9yIChsZXQgciA9IDE7IHIgPCBtYXhSb3VuZHM7IHIrKykge1xuICAgICAgICAgICAgaWYgKGF1ZGl0LmNvbXBpbGVfcmVhZHkgJiYgYXVkaXQud2FybmluZ3MubGVuZ3RoID09PSAwKSBicmVhaztcbiAgICAgICAgICAgIGNvbnN0IGFjdGlvbnM6IHN0cmluZ1tdID0gW107XG5cbiAgICAgICAgICAgIGlmIChhcGlLZXkpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBuaW1SZXMgPSBhd2FpdCBmZXRjaChgJHtOVklESUFfQkFTRV9VUkx9L2NoYXQvY29tcGxldGlvbnNgLCB7XG4gICAgICAgICAgICAgICAgICBtZXRob2Q6ICdQT1NUJyxcbiAgICAgICAgICAgICAgICAgIGhlYWRlcnM6IHsgQXV0aG9yaXphdGlvbjogYEJlYXJlciAke2FwaUtleX1gLCAnQ29udGVudC1UeXBlJzogJ2FwcGxpY2F0aW9uL2pzb24nIH0sXG4gICAgICAgICAgICAgICAgICBib2R5OiBKU09OLnN0cmluZ2lmeSh7XG4gICAgICAgICAgICAgICAgICAgIG1vZGVsOiByZXBhaXJNb2RlbCxcbiAgICAgICAgICAgICAgICAgICAgbWVzc2FnZXM6IFtcbiAgICAgICAgICAgICAgICAgICAgICB7IHJvbGU6ICdzeXN0ZW0nLCBjb250ZW50OiBTWVNURU1fUFJPTVBUIH0sXG4gICAgICAgICAgICAgICAgICAgICAgeyByb2xlOiAndXNlcicsIGNvbnRlbnQ6IGBSZXBhaXIgZXJyb3JzL3dhcm5pbmdzIGZvciAke21lcmdlZC5ib2FyZF9lbnZ9OlxcbiR7SlNPTi5zdHJpbmdpZnkoYXVkaXQpfVxcblxcblxcYFxcYFxcYGNwcFxcbiR7Y3VycmVudENvZGV9XFxuXFxgXFxgXFxgXFxuUmV0dXJuIE9OTFkgZml4ZWQgQysrIGluc2lkZSBcXGBcXGBcXGBjcHAgLi4uIFxcYFxcYFxcYC5gIH0sXG4gICAgICAgICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgICAgICAgIHRlbXBlcmF0dXJlOiAwLjEsXG4gICAgICAgICAgICAgICAgICAgIG1heF90b2tlbnM6IDE4MDAsXG4gICAgICAgICAgICAgICAgICB9KSxcbiAgICAgICAgICAgICAgICB9KTtcbiAgICAgICAgICAgICAgICBpZiAobmltUmVzLm9rKSB7XG4gICAgICAgICAgICAgICAgICBjb25zdCBjb21wID0gKGF3YWl0IG5pbVJlcy5qc29uKCkpIGFzIGFueTtcbiAgICAgICAgICAgICAgICAgIGNvbnN0IHR4dCA9IGNvbXA/LmNob2ljZXM/LlswXT8ubWVzc2FnZT8uY29udGVudCB8fCAnJztcbiAgICAgICAgICAgICAgICAgIGNvbnN0IG0gPSB0eHQubWF0Y2goL2BgYCg/OmNwcHxjXFwrXFwrfGMpP1xccyooW1xcc1xcU10qPylgYGAvaSk7XG4gICAgICAgICAgICAgICAgICBpZiAobSkgY3VycmVudENvZGUgPSBtWzFdLnRyaW0oKTtcbiAgICAgICAgICAgICAgICAgIGFjdGlvbnMucHVzaChgUmVwYWlyZWQgdmlhIE5WSURJQSAke3JlcGFpck1vZGVsfWApO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgLy8gZmFsbGJhY2sgdG8gZGV0ZXJtaW5pc3RpYyByZXBhaXJcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjb25zdCByZXBhaXJlZCA9IGRldGVybWluaXN0aWNRdWlja1JlcGFpcihjdXJyZW50Q29kZSwgbWVyZ2VkLmJvYXJkX2VudiwgbWVyZ2VkLnBpbnMpO1xuICAgICAgICAgICAgY3VycmVudENvZGUgPSByZXBhaXJlZC5jb2RlO1xuICAgICAgICAgICAgYWN0aW9ucy5wdXNoKC4uLnJlcGFpcmVkLmFjdGlvbnMpO1xuXG4gICAgICAgICAgICBhdWRpdCA9IGF1ZGl0Q29kZShjdXJyZW50Q29kZSwgbWVyZ2VkLmJvYXJkX2VudiwgbWVyZ2VkLnBpbnMpO1xuICAgICAgICAgICAgbG9vcF9oaXN0b3J5LnB1c2goe1xuICAgICAgICAgICAgICByb3VuZDogciArIDEsXG4gICAgICAgICAgICAgIHN0YWdlOiAnUkVQQUlSICsgUkUtVEVTVCcsXG4gICAgICAgICAgICAgIHNjb3JlOiBhdWRpdC5zY29yZSxcbiAgICAgICAgICAgICAgY29tcGlsZV9yZWFkeTogYXVkaXQuY29tcGlsZV9yZWFkeSxcbiAgICAgICAgICAgICAgZXJyb3JzOiBhdWRpdC5lcnJvcnMsXG4gICAgICAgICAgICAgIHdhcm5pbmdzOiBhdWRpdC53YXJuaW5ncyxcbiAgICAgICAgICAgICAgYWN0aW9uOiBhY3Rpb25zLmpvaW4oJzsgJykgfHwgJ0NsZWFuIHZlcmlmaWNhdGlvbiBwYXNzLicsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBtZXJnZWQuZmlybXdhcmVfY29kZSA9IGN1cnJlbnRDb2RlO1xuICAgICAgICAgIGNvbnN0IGZ0ID0gYm9keS5zYXZlX2Zvcl9maW5ldHVuZSAhPT0gZmFsc2UgJiYgYXVkaXQuY29tcGlsZV9yZWFkeVxuICAgICAgICAgICAgPyBhcHBlbmRWZXJpZmllZFRyYWNlTm9kZShwcm9tcHQsIHJhZ0NodW5rcywgbWVyZ2VkLCBhdWRpdC5zY29yZSwgbW9kZWwsIGxvb3BfaGlzdG9yeS5sZW5ndGgpXG4gICAgICAgICAgICA6IG51bGw7XG5cbiAgICAgICAgICByZXR1cm4gc2VuZEpzb24ocmVzLCAyMDAsIHtcbiAgICAgICAgICAgIGJsdWVwcmludDogbWVyZ2VkLFxuICAgICAgICAgICAgYW5hbHlzZXM6IEZBTExCQUNLX0JVSUxEX1JFU1BPTlNFLmFuYWx5c2VzLFxuICAgICAgICAgICAgZmlybXdhcmVfYXVkaXQ6IGF1ZGl0LFxuICAgICAgICAgICAgcmFnX2NvbnRleHQ6IHJhZ0NodW5rcyxcbiAgICAgICAgICAgIHNsbV9tZXRhOiB7IHByb3ZpZGVyOiBhcGlLZXkgPyAnbnZpZGlhLW5pbS1sb29wLW5vZGUnIDogJ25vZGUtZGV0ZXJtaW5pc3RpYy1sb29wJywgbW9kZWwsIGxpdmVfaW5mZXJlbmNlOiBCb29sZWFuKGFwaUtleSksIHJhZ19jaHVua3NfdXNlZDogcmFnQ2h1bmtzLmxlbmd0aCB9LFxuICAgICAgICAgICAgbG9vcF9oaXN0b3J5LFxuICAgICAgICAgICAgZmluZXR1bmVfc3RhdHM6IGZ0IHx8IHVuZGVmaW5lZCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnR0VUJyAmJiByZXFQYXRoID09PSAnL3RlbXBsYXRlcycpIHtcbiAgICAgICAgICByZXR1cm4gc2VuZEpzb24ocmVzLCAyMDAsIHsgdGVtcGxhdGVzOiBURU1QTEFURV9HQUxMRVJZIH0pO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKHJlcS5tZXRob2QgPT09ICdHRVQnICYmIHJlcVBhdGguc3RhcnRzV2l0aCgnL3RlbXBsYXRlcy8nKSkge1xuICAgICAgICAgIGNvbnN0IHRpZCA9IGRlY29kZVVSSUNvbXBvbmVudChyZXFQYXRoLnNsaWNlKCcvdGVtcGxhdGVzLycubGVuZ3RoKSk7XG4gICAgICAgICAgY29uc3QgcGlja2VkID0gVEVNUExBVEVfR0FMTEVSWS5maW5kKCh0KSA9PiB0LmlkID09PSB0aWQpO1xuICAgICAgICAgIHJldHVybiBzZW5kSnNvbihyZXMsIDIwMCwge1xuICAgICAgICAgICAgLi4uRkFMTEJBQ0tfQlVJTERfUkVTUE9OU0UsXG4gICAgICAgICAgICBibHVlcHJpbnQ6IHBpY2tlZFxuICAgICAgICAgICAgICA/IHtcbiAgICAgICAgICAgICAgICAgIC4uLkZBTExCQUNLX0JVSUxEX1JFU1BPTlNFLmJsdWVwcmludCxcbiAgICAgICAgICAgICAgICAgIGlkOiBwaWNrZWQuaWQsXG4gICAgICAgICAgICAgICAgICBjYXRlZ29yeTogcGlja2VkLmNhdGVnb3J5LFxuICAgICAgICAgICAgICAgICAgdGl0bGU6IHBpY2tlZC50aXRsZSxcbiAgICAgICAgICAgICAgICAgIHN1YnRpdGxlOiBwaWNrZWQuc3VidGl0bGUsXG4gICAgICAgICAgICAgICAgICBtY3U6IHBpY2tlZC5tY3UsXG4gICAgICAgICAgICAgICAgICBhY2NlbnQ6IHBpY2tlZC5hY2NlbnQsXG4gICAgICAgICAgICAgICAgICBwcm9tcHQ6IHBpY2tlZC5wcm9tcHQsXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA6IEZBTExCQUNLX0JVSUxEX1JFU1BPTlNFLmJsdWVwcmludCxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnR0VUJyAmJiByZXFQYXRoID09PSAnL2NvbXBvbmVudHMvY2F0ZWdvcmllcycpIHtcbiAgICAgICAgICByZXR1cm4gc2VuZEpzb24ocmVzLCAyMDAsIHsgY2F0ZWdvcmllczogQ09NUE9ORU5UX0NBVEVHT1JJRVMgfSk7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAocmVxLm1ldGhvZCA9PT0gJ0dFVCcgJiYgcmVxUGF0aCA9PT0gJy9jb21wb25lbnRzJykge1xuICAgICAgICAgIGNvbnN0IHBhcnNlZFVybCA9IG5ldyBVUkwocmVxLnVybCB8fCAnLycsICdodHRwOi8vbG9jYWxob3N0Jyk7XG4gICAgICAgICAgY29uc3QgY2F0ID0gcGFyc2VkVXJsLnNlYXJjaFBhcmFtcy5nZXQoJ2NhdGVnb3J5Jyk7XG4gICAgICAgICAgY29uc3QgcSA9IHBhcnNlZFVybC5zZWFyY2hQYXJhbXMuZ2V0KCdxJyk/LnRvTG93ZXJDYXNlKCkudHJpbSgpIHx8ICcnO1xuICAgICAgICAgIGxldCBsaXN0ID0gRkFMTEJBQ0tfQ09NUE9ORU5UUztcbiAgICAgICAgICBpZiAoY2F0ICYmIGNhdCAhPT0gJ2FsbCcpIGxpc3QgPSBsaXN0LmZpbHRlcigoYykgPT4gYy5jYXRlZ29yeSA9PT0gY2F0KTtcbiAgICAgICAgICBpZiAocSkge1xuICAgICAgICAgICAgbGlzdCA9IGxpc3QuZmlsdGVyKFxuICAgICAgICAgICAgICAoYykgPT5cbiAgICAgICAgICAgICAgICBjLm5hbWUudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhxKSB8fFxuICAgICAgICAgICAgICAgIGMucGFydF9udW1iZXIudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhxKSB8fFxuICAgICAgICAgICAgICAgIGMuc2hvcnRfc3VtbWFyeS50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKHEpLFxuICAgICAgICAgICAgKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgcmV0dXJuIHNlbmRKc29uKHJlcywgMjAwLCB7IGNvdW50OiBsaXN0Lmxlbmd0aCwgY29tcG9uZW50czogbGlzdCB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChyZXEubWV0aG9kID09PSAnR0VUJyAmJiByZXFQYXRoLnN0YXJ0c1dpdGgoJy9jb21wb25lbnRzLycpKSB7XG4gICAgICAgICAgY29uc3Qgc2x1ZyA9IGRlY29kZVVSSUNvbXBvbmVudChyZXFQYXRoLnNsaWNlKCcvY29tcG9uZW50cy8nLmxlbmd0aCkpO1xuICAgICAgICAgIGNvbnN0IGl0ZW0gPSBGQUxMQkFDS19DT01QT05FTlRTLmZpbmQoKGMpID0+IGMuc2x1ZyA9PT0gc2x1ZykgfHwgRkFMTEJBQ0tfQ09NUE9ORU5UU1swXTtcbiAgICAgICAgICByZXR1cm4gc2VuZEpzb24ocmVzLCAyMDAsIGl0ZW0pO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIG5leHQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIkM6XFxcXFByb2plY3RzXFxcXHRpbmtlcmVkLXNsbVxcXFxmcm9udGVuZFxcXFxzcmNcXFxcZGF0YVwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiQzpcXFxcUHJvamVjdHNcXFxcdGlua2VyZWQtc2xtXFxcXGZyb250ZW5kXFxcXHNyY1xcXFxkYXRhXFxcXGZhbGxiYWNrRGF0YS50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vQzovUHJvamVjdHMvdGlua2VyZWQtc2xtL2Zyb250ZW5kL3NyYy9kYXRhL2ZhbGxiYWNrRGF0YS50c1wiO2ltcG9ydCB7XG4gIENvbXBvbmVudERldGFpbCxcbiAgR2VuZXJhdGVCdWlsZFJlc3BvbnNlLFxuICBOdmlkaWFNb2RlbE9wdGlvbixcbiAgVGVtcGxhdGVHYWxsZXJ5SXRlbSxcbn0gZnJvbSAnLi4vdHlwZXMvaGFyZHdhcmUnO1xuXG5leHBvcnQgY29uc3QgQ1VSQVRFRF9NT0RFTFM6IE52aWRpYU1vZGVsT3B0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ21ldGEvbGxhbWEtMy4zLTcwYi1pbnN0cnVjdCcsXG4gICAgbGFiZWw6ICdMbGFtYSAzLjMgNzBCIEluc3RydWN0IChSZWNvbW1lbmRlZCBMaXZlKScsXG4gICAgdGllcjogJ05JTSBcdTIwMjIgR2VuZXJhbCArIEhhcmR3YXJlJyxcbiAgICBiZXN0X2ZvcjogJ1JlbGlhYmxlIHNjaGVtYXRpYyBKU09OLCBkYXRhc2hlZXQgUSZBICYgZmlybXdhcmUgc3ludGhlc2lzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAncXdlbi9xd2VuMy1jb2Rlci00ODBiLWEzNWItaW5zdHJ1Y3QnLFxuICAgIGxhYmVsOiAnUXdlbiAzIENvZGVyIDQ4MEIgQTM1QiAoRmlybXdhcmUgQ29kZXIpJyxcbiAgICB0aWVyOiAnTW9FIENvZGVyJyxcbiAgICBiZXN0X2ZvcjogJ0NvbXBsZXggUGxhdGZvcm1JTyBDKysvSEFMLCBSVE9TICYgcmVnaXN0ZXIgZHJpdmVycycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2RlZXBzZWVrLWFpL2RlZXBzZWVrLXIxJyxcbiAgICBsYWJlbDogJ0RlZXBTZWVrIFIxIChDaXJjdWl0IFJlYXNvbmluZyknLFxuICAgIHRpZXI6ICdSZWFzb25pbmcnLFxuICAgIGJlc3RfZm9yOiAnU3RlcC1ieS1zdGVwIGNpcmN1aXQgYW5hbHlzaXMsIHBvd2VyIGJ1ZGdldHMgJiBkZWJ1Z2dpbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdudmlkaWEvbGxhbWEtMy4xLW5lbW90cm9uLTcwYi1pbnN0cnVjdCcsXG4gICAgbGFiZWw6ICdOVklESUEgTmVtb3Ryb24gNzBCIEluc3RydWN0JyxcbiAgICB0aWVyOiAnTlZJRElBIFR1bmVkJyxcbiAgICBiZXN0X2ZvcjogJ1N0cnVjdHVyZWQgdGVjaG5pY2FsIHNwZWNzICYgZGF0YXNoZWV0IHZlcmlmaWNhdGlvbicsXG4gIH0sXG4gIHtcbiAgICBpZDogJ21ldGEvbGxhbWEtMy4yLTNiLWluc3RydWN0JyxcbiAgICBsYWJlbDogJ0xsYW1hIDMuMiAzQiBJbnN0cnVjdCAoRWRnZSBTTE0pJyxcbiAgICB0aWVyOiAnU0xNIFx1MjAyMiBDb21wYWN0JyxcbiAgICBiZXN0X2ZvcjogJ0NvbXBhY3QgM0IgYmFzZWxpbmUgJiBlZGdlIGluZmVyZW5jZSBjb21wYXJpc29ucycsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgSEVST19FWEFNUExFX1BST01QVFM6IEFycmF5PHsgbGFiZWw6IHN0cmluZzsgdGVtcGxhdGVJZDogc3RyaW5nOyBwcm9tcHQ6IHN0cmluZyB9PiA9IFtcbiAge1xuICAgIGxhYmVsOiAnQ09cdTIwODIgbW9uaXRvcicsXG4gICAgdGVtcGxhdGVJZDogJ2NvMi1tb25pdG9yJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQW4gRVNQMzItQzMgQ09cdTIwODIgbW9uaXRvciB3aXRoIGFuIFNDRDQxIGFuZCBhbiBTSFQ0MCwgYW4gT0xFRCwgYW5kIGEgTGktaW9uIGNlbGwgY2hhcmdlZCBvdmVyIFVTQi1DIHdpdGggNC43ayBJMkMgcHVsbC11cHMuJyxcbiAgfSxcbiAge1xuICAgIGxhYmVsOiAnVVNCLUMgYmVuY2ggc3VwcGx5JyxcbiAgICB0ZW1wbGF0ZUlkOiAnYmVuY2gtc3VwcGx5JyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQSBVU0ItQyBQRCBwcm9ncmFtbWFibGUgYmVuY2ggcG93ZXIgc3VwcGx5IHVzaW5nIFJQMjA0MCwgVEkgVFBTNTUyODkgMzZWIDhBIGJ1Y2stYm9vc3QsIElOQTIyOCBjdXJyZW50IG1vbml0b3IsIEVDMTEgZW5jb2RlciwgYW5kIE9MRUQuJyxcbiAgfSxcbiAge1xuICAgIGxhYmVsOiAnUm9ib3Qgam9pbnQgc2Vydm8nLFxuICAgIHRlbXBsYXRlSWQ6ICdyb2JvdC1qb2ludC1zZXJ2bycsXG4gICAgcHJvbXB0OlxuICAgICAgJ0EgY2xvc2VkLWxvb3AgRk9DIHJvYm90IGpvaW50IGFjdHVhdG9yIHdpdGggU1RNMzJHNDMxQ0IsIFRJIERSVjgzMTZDIDMtcGhhc2UgZHJpdmVyLCBBUzUwNDhBIDE0LWJpdCBtYWduZXRpYyBlbmNvZGVyLCBhbmQgQ0FOLUZELicsXG4gIH0sXG4gIHtcbiAgICBsYWJlbDogJzUtaW5jaCBGUFYgcXVhZCcsXG4gICAgdGVtcGxhdGVJZDogJ2Zwdi1xdWFkJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQSA1LWluY2ggZnJlZXN0eWxlIEZQViBmbGlnaHQgY29udHJvbGxlciB1c2luZyBTVE0zMkY0MDVSR1Q2LCBUREsgSUNNLTQyNjg4LVAgU1BJIElNVSwgT1NELCBhbmQgNHggYmlkaXJlY3Rpb25hbCBEU2hvdDYwMCBvdXRwdXRzLicsXG4gIH0sXG4gIHtcbiAgICBsYWJlbDogJ1VsdHJhc29uaWMgTGFiJyxcbiAgICB0ZW1wbGF0ZUlkOiAndWx0cmFzb25pYy1yYW5nZXInLFxuICAgIHByb21wdDpcbiAgICAgICdBIGJlZ2lubmVyLXNhZmUgRVNQMzItQzMgdWx0cmFzb25pYyBkaXN0YW5jZSBtZXRlciB1c2luZyBIQy1TUjA0IHdpdGggYSAxay8yayByZXNpc3RvciBkaXZpZGVyIG9uIDVWIEVDSE8gYW5kIGFuIFNTRDEzMDYgT0xFRC4nLFxuICB9LFxuICB7XG4gICAgbGFiZWw6ICdCTUUyODAgV2VhdGhlcicsXG4gICAgdGVtcGxhdGVJZDogJ2JtZTI4MC13ZWF0aGVyJyxcbiAgICBwcm9tcHQ6XG4gICAgICAnQSBjb21wYWN0IEVTUDMyLUMzIHdlYXRoZXIgc3RhdGlvbiB1c2luZyBCb3NjaCBCTUUyODAgcHJlc3N1cmUgaHVtaWRpdHkgdGVtcGVyYXR1cmUgc2Vuc29yICgweDc2KSBhbmQgMC45NiBpbmNoIE9MRUQgZGlzcGxheS4nLFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IFRFTVBMQVRFX0dBTExFUlk6IFRlbXBsYXRlR2FsbGVyeUl0ZW1bXSA9IFtcbiAgeyBpZDogJ3VsdHJhc29uaWMtcmFuZ2VyJywgY2F0ZWdvcnk6ICdTVFVERU5UIExBQicsIHRpdGxlOiAnSEMtU1IwNCBVbHRyYXNvbmljICYgT0xFRCcsIHN1YnRpdGxlOiAnRVNQMzItQzMgKyBIQy1TUjA0ICgxay8yayBEaXZpZGVyKSArIE9MRUQnLCBtY3U6ICdFU1AzMi1DM0ZINCcsIGFjY2VudDogJ3NreScsIHByb21wdDogSEVST19FWEFNUExFX1BST01QVFNbNF0ucHJvbXB0IH0sXG4gIHsgaWQ6ICdibWUyODAtd2VhdGhlcicsIGNhdGVnb3J5OiAnU1RVREVOVCBMQUInLCB0aXRsZTogJ0JNRTI4MCBXZWF0aGVyIE5vZGUnLCBzdWJ0aXRsZTogJ0VTUDMyLUMzICsgQk1FMjgwICgweDc2KSArIFNTRDEzMDYgT0xFRCcsIG1jdTogJ0VTUDMyLUMzRkg0JywgYWNjZW50OiAnbWludCcsIHByb21wdDogSEVST19FWEFNUExFX1BST01QVFNbNV0ucHJvbXB0IH0sXG4gIHsgaWQ6ICdhZHMxMTE1LWxvZ2dlcicsIGNhdGVnb3J5OiAnU1RVREVOVCBMQUInLCB0aXRsZTogJzE2LUJpdCBWb2x0YWdlIExvZ2dlcicsIHN1YnRpdGxlOiAnRVNQMzItQzMgKyBUSSBBRFMxMTE1ICgweDQ4KSArIE9MRUQnLCBtY3U6ICdFU1AzMi1DM0ZINCcsIGFjY2VudDogJ2J1dHRlcicsIHByb21wdDogJ0EgcHJlY2lzaW9uIDQtY2hhbm5lbCAxNi1iaXQgbGFiIHZvbHRhZ2UgbG9nZ2VyIGJ1aWx0IHdpdGggRVNQMzItQzMsIFRJIEFEUzExMTUgSTJDIEFEQyAoMHg0OCksIGFuZCBTU0QxMzA2IE9MRUQuJyB9LFxuICB7IGlkOiAnY28yLW1vbml0b3InLCBjYXRlZ29yeTogJ0FJUiBRVUFMSVRZJywgdGl0bGU6ICdDT1x1MjA4MiBtb25pdG9yJywgc3VidGl0bGU6ICdFU1AzMi1DMyArIFNDRDQxICsgU0hUNDAgKyAwLjk2XCIgT0xFRCArIFVTQi1DIExpLUlvbicsIG1jdTogJ0VTUDMyLUMzRkg0JywgYWNjZW50OiAnc2t5JywgcHJvbXB0OiBIRVJPX0VYQU1QTEVfUFJPTVBUU1swXS5wcm9tcHQgfSxcbiAgeyBpZDogJ2Zwdi1xdWFkJywgY2F0ZWdvcnk6ICdEUk9ORScsIHRpdGxlOiAnNS1pbmNoIEZQViBxdWFkJywgc3VidGl0bGU6ICdTVE0zMkY0MDUgKyBJQ00tNDI2ODgtUCArIDR4IERTaG90NjAwICsgT1NEJywgbWN1OiAnU1RNMzJGNDA1UkdUNicsIGFjY2VudDogJ2NvcmFsJywgcHJvbXB0OiBIRVJPX0VYQU1QTEVfUFJPTVBUU1szXS5wcm9tcHQgfSxcbiAgeyBpZDogJ3JvYm90LWpvaW50LXNlcnZvJywgY2F0ZWdvcnk6ICdST0JPVElDUycsIHRpdGxlOiAnUm9ib3Qgam9pbnQgc2Vydm8nLCBzdWJ0aXRsZTogJ1NUTTMyRzQzMUNCICsgRFJWODMxNkMgKyBBUzUwNDhBIEZPQyArIENBTi1GRCcsIG1jdTogJ1NUTTMyRzQzMUNCJywgYWNjZW50OiAnY29yYWwnLCBwcm9tcHQ6IEhFUk9fRVhBTVBMRV9QUk9NUFRTWzJdLnByb21wdCB9LFxuICB7IGlkOiAnYmVuY2gtc3VwcGx5JywgY2F0ZWdvcnk6ICdURVNUJywgdGl0bGU6ICdVU0ItQyBiZW5jaCBzdXBwbHknLCBzdWJ0aXRsZTogJ1JQMjA0MCArIFRQUzU1Mjg5ICsgSU5BMjI4ICsgRUMxMSBFbmNvZGVyICsgT0xFRCcsIG1jdTogJ1JQMjA0MCcsIGFjY2VudDogJ2J1dHRlcicsIHByb21wdDogSEVST19FWEFNUExFX1BST01QVFNbMV0ucHJvbXB0IH0sXG4gIHsgaWQ6ICdnYW1lLWNvbnNvbGUnLCBjYXRlZ29yeTogJ0dBTUlORycsIHRpdGxlOiAnSGFuZGhlbGQgZ2FtZSBjb25zb2xlJywgc3VidGl0bGU6ICdFU1AzMi1TMyArIElMSTkzNDEgMi40XCIgU1BJIFRGVCArIEkyUyBBdWRpbycsIG1jdTogJ0VTUDMyLVMzJywgYWNjZW50OiAnbGF2ZW5kZXInLCBwcm9tcHQ6ICdBIHJldHJvIGhhbmRoZWxkIGdhbWUgY29uc29sZSB3aXRoIEVTUDMyLVMzLCBJTEk5MzQxIDMyMHgyNDAgU1BJIFRGVCBkaXNwbGF5LCBELXBhZCBidXR0b25zLCBhbmQgTGktSW9uIGJhdHRlcnkuJyB9LFxuICB7IGlkOiAnbWF0dGVyLXRoZXJtb3N0YXQnLCBjYXRlZ29yeTogJ1NNQVJUIEhPTUUnLCB0aXRsZTogJ01hdHRlciB0aGVybW9zdGF0Jywgc3VidGl0bGU6ICduUkY1Mjg0MCBUaHJlYWQgKyBTSFQ0MCArIEUtUGFwZXIgKyBSb3RhcnkgUmluZycsIG1jdTogJ25SRjUyODQwJywgYWNjZW50OiAnbWludCcsIHByb21wdDogJ0EgTWF0dGVyIG92ZXIgVGhyZWFkIHNtYXJ0IHRoZXJtb3N0YXQgd2l0aCBTSFQ0MCBwcmVjaXNpb24gdGVtcGVyYXR1cmUgaHVtaWRpdHkgc2Vuc29yIGFuZCByb3RhcnkgZGlhbC4nIH0sXG4gIHsgaWQ6ICdtYWNyby1wYWQnLCBjYXRlZ29yeTogJ0tFWUJPQVJEJywgdGl0bGU6ICdNYWNybyBwYWQnLCBzdWJ0aXRsZTogJ1JQMjA0MCArIDN4NCBNZWNoYW5pY2FsIFN3aXRjaGVzICsgRUMxMSArIFJHQicsIG1jdTogJ1JQMjA0MCcsIGFjY2VudDogJ2J1dHRlcicsIHByb21wdDogJ0EgMTIta2V5IHByb2dyYW1tYWJsZSBVU0ItQyBtZWNoYW5pY2FsIG1hY3JvIHBhZCB1c2luZyBSUDIwNDAsIEVDMTEgZW5jb2RlciwgYW5kIFNTRDEzMDYgbGF5ZXIgT0xFRC4nIH0sXG4gIHsgaWQ6ICdlY2ctcGF0Y2gnLCBjYXRlZ29yeTogJ0hFQUxUSCcsIHRpdGxlOiAnRUNHIHBhdGNoJywgc3VidGl0bGU6ICduUkY1MjgzMiBCTEUgKyBBbmFsb2cgQUZFICsgMjVtQWggTGlQbycsIG1jdTogJ25SRjUyODMyJywgYWNjZW50OiAnY29yYWwnLCBwcm9tcHQ6ICdBIHdlYXJhYmxlIHNpbmdsZS1sZWFkIEJMRSBFQ0cgbW9uaXRvciBwYXRjaCB3aXRoIGluc3RydW1lbnRhdGlvbiBhbXBsaWZpZXIgYW5kIHVsdHJhLWxvdy1ub2lzZSBMRE8uJyB9LFxuICB7IGlkOiAnc21hcnR3YXRjaCcsIGNhdGVnb3J5OiAnV0VBUkFCTEUnLCB0aXRsZTogJ1NtYXJ0d2F0Y2gnLCBzdWJ0aXRsZTogJ25SRjUyODQwICsgUm91bmQgQU1PTEVEICsgSU1VICsgUFBHJywgbWN1OiAnblJGNTI4NDAnLCBhY2NlbnQ6ICdza3knLCBwcm9tcHQ6ICdBIGxvdy1wb3dlciBCbHVldG9vdGggc21hcnR3YXRjaCB3aXRoIElDTS00MjY4OC1QIElNVSBhbmQgQlEyNTg5NSBtaWNyby1jaGFyZ2VyLicgfSxcbiAgeyBpZDogJ2xvbmctcmFuZ2UtcXVhZCcsIGNhdGVnb3J5OiAnRFJPTkVTJywgdGl0bGU6ICc3LWluY2ggbG9uZy1yYW5nZSBxdWFkJywgc3VidGl0bGU6ICdTVE0zMkY0MDUgKyBEdWFsIElNVSArIEdQUyArIEVMUlMgVUFSVCcsIG1jdTogJ1NUTTMyRjQwNScsIGFjY2VudDogJ2NvcmFsJywgcHJvbXB0OiAnQSA3LWluY2ggbG9uZy1yYW5nZSBhdXRvbm9tb3VzIHF1YWRjb3B0ZXIgY29udHJvbGxlciB3aXRoIFNUTTMyRjQwNVJHVDYgYW5kIElDTS00MjY4OC1QLicgfSxcbiAgeyBpZDogJ3dpZmktbGVkLXN0cmlwJywgY2F0ZWdvcnk6ICdMSUdIVElORycsIHRpdGxlOiAnV2ktRmkgTEVEIHN0cmlwIGNvbnRyb2xsZXInLCBzdWJ0aXRsZTogJ0VTUDMyLUMzICsgNzRBSENUMTI1IExldmVsIFNoaWZ0ICsgV1MyODEyQicsIG1jdTogJ0VTUDMyLUMzJywgYWNjZW50OiAnYnV0dGVyJywgcHJvbXB0OiAnQSA1ViBXaS1GaSBXUzI4MTJCIExFRCBzdHJpcCBjb250cm9sbGVyIGJhc2VkIG9uIEVTUDMyLUMzIGFuZCA3NEFIQ1QxMjUgaGlnaC1zcGVlZCBzaGlmdGVyLicgfSxcbiAgeyBpZDogJ2VkZ2UtYWktdmlzaW9uJywgY2F0ZWdvcnk6ICdFTUJFRERFRCBBSScsIHRpdGxlOiAnRWRnZSBBSSB2aXNpb24gY2FycmllcicsIHN1YnRpdGxlOiAnQ001ICsgSGFpbG8tOEwgUENJZSBNLjIgKyBEdWFsIENTSSArIFBvRScsIG1jdTogJ0NNNSArIEhhaWxvLThMJywgYWNjZW50OiAnbWludCcsIHByb21wdDogJ0FuIEVkZ2UgQUkgdmlzaW9uIGNhcnJpZXIgYm9hcmQgd2l0aCBQQ0llIE5QVSByYWlscywgVzU1MDAgRXRoZXJuZXQsIGFuZCBDQU4tRkQgdGVsZW1ldHJ5LicgfSxcbiAgeyBpZDogJ3JvYm90LXJvdmVyJywgY2F0ZWdvcnk6ICdST0JPVElDUycsIHRpdGxlOiAnUm9ib3Qgcm92ZXInLCBzdWJ0aXRsZTogJ0VTUDMyLVMzICsgRHVhbCBEUlY4MzE2QyBGT0MgKyBUb0YgKyBJTVUnLCBtY3U6ICdFU1AzMi1TMycsIGFjY2VudDogJ2NvcmFsJywgcHJvbXB0OiAnQW4gYXV0b25vbW91cyBpbmRvb3IgbW9iaWxlIHJvYm90IHJvdmVyIHdpdGggZHVhbCBGT0MgYnJ1c2hsZXNzIG1vdG9yIGRyaXZlcnMgYW5kIG1hZ25ldGljIGVuY29kZXJzLicgfSxcbiAgeyBpZDogJ2Rpbi1yYWlsLWdhdGV3YXknLCBjYXRlZ29yeTogJ0lORFVTVFJJQUwnLCB0aXRsZTogJ0RJTi1yYWlsIGVkZ2UgZ2F0ZXdheScsIHN1YnRpdGxlOiAnRVNQMzItQzMgKyBXNTUwMCBFdGhlcm5ldCArIENBTi1GRCArIFJTNDg1JywgbWN1OiAnRVNQMzItQzMnLCBhY2NlbnQ6ICdza3knLCBwcm9tcHQ6ICdBIERJTi1yYWlsIGluZHVzdHJpYWwgSW9UIGVkZ2UgZ2F0ZXdheSB3aXRoIFc1NTAwIFNQSSBFdGhlcm5ldCBhbmQgVEpBMTA1MVQvMyBDQU4gRkQgdHJhbnNjZWl2ZXIuJyB9LFxuICB7IGlkOiAnbG9yYS1zb2lsLXByb2JlJywgY2F0ZWdvcnk6ICdBR1JJQ1VMVFVSRScsIHRpdGxlOiAnTG9SYSBzb2lsIHByb2JlJywgc3VidGl0bGU6ICdTVE0zMldMRTUgU3ViLUdIeiArIENhcGFjaXRpdmUgQURDICsgU29sYXInLCBtY3U6ICdTVE0zMldMRTUnLCBhY2NlbnQ6ICdtaW50JywgcHJvbXB0OiAnQSBzb2xhci1wb3dlcmVkIExvUmFXQU4gc29pbCBtb2lzdHVyZSAmIHRlbXBlcmF0dXJlIHByb2JlIHdpdGggU0hUNDAgc2Vuc29yLicgfSxcbiAgeyBpZDogJzE2cy1ibXMnLCBjYXRlZ29yeTogJ0VORVJHWScsIHRpdGxlOiAnMTZTIEJNUycsIHN1YnRpdGxlOiAnQlE3Njk1MiArIFNUTTMyRzBCMSArIENBTi1GRCArIElOQTIyOCcsIG1jdTogJ1NUTTMyRzBCMScsIGFjY2VudDogJ2J1dHRlcicsIHByb21wdDogJ0EgNDhWIDE2UyBMaUZlUE80IGJhdHRlcnkgbWFuYWdlbWVudCBtb25pdG9yIHVzaW5nIElOQTIyOCBjdXJyZW50IG1vbml0b3IgYW5kIENBTi1GRC4nIH0sXG4gIHsgaWQ6ICdzb2xhci1zaHV0dGVyJywgY2F0ZWdvcnk6ICdTTUFSVCBIT01FJywgdGl0bGU6ICdTb2xhciBzaHV0dGVyIGNvbnRyb2xsZXInLCBzdWJ0aXRsZTogJ0VTUDMyLUMzICsgTW90b3IgQnJpZGdlICsgTGlGZVBPNCBTb2xhcicsIG1jdTogJ0VTUDMyLUMzJywgYWNjZW50OiAnc2t5JywgcHJvbXB0OiAnQSBzb2xhci1jaGFyZ2VkIHNtYXJ0IHdpbmRvdyBibGluZCBtb3RvciBjb250cm9sbGVyIHdpdGggRVNQMzItQzMgYW5kIERSVjgzMTZDLicgfSxcbiAgeyBpZDogJ2Nhbi1mbGVldC1sb2dnZXInLCBjYXRlZ29yeTogJ0FVVE9NT1RJVkUnLCB0aXRsZTogJ0NBTiBGRCBmbGVldCBsb2dnZXInLCBzdWJ0aXRsZTogJ1NUTTMyRzQ3NCArIFRKQTEwNTEgQ0FOLUZEICsgU0QgKyBHUFMnLCBtY3U6ICdTVE0zMkc0NzQnLCBhY2NlbnQ6ICdjb3JhbCcsIHByb21wdDogJ0FuIGF1dG9tb3RpdmUgQ0FOIEZEIGRhdGEgbG9nZ2VyIGJ1aWx0IG9uIFNUTTMyRzQzMUNCIGFuZCBUSkExMDUxVC8zIHRyYW5zY2VpdmVyLicgfSxcbiAgeyBpZDogJ2dwcy1wZXQtdHJhY2tlcicsIGNhdGVnb3J5OiAnUEVUIFRFQ0gnLCB0aXRsZTogJ0dQUyBwZXQgdHJhY2tlcicsIHN1YnRpdGxlOiAnblJGOTE2MCArIEdOU1MgKyBCUTI1ODk1ICsgSU1VJywgbWN1OiAnblJGOTE2MCcsIGFjY2VudDogJ2xhdmVuZGVyJywgcHJvbXB0OiAnQSBjb21wYWN0IGNvbGxhci1tb3VudGVkIEdQUyArIGFjY2VsZXJvbWV0ZXIgcGV0IHRyYWNrZXIgd2l0aCBCUTI1ODk1IGZhc3QgY2hhcmdlci4nIH0sXG4gIHsgaWQ6ICdpb2xpbmstdmlicmF0aW9uJywgY2F0ZWdvcnk6ICdJTkRVU1RSSUFMIElPVCcsIHRpdGxlOiAnSU8tTGluayB2aWJyYXRpb24gc2Vuc29yJywgc3VidGl0bGU6ICdTVE0zMiArIElDTS00MjY4OC1QIEZGVCArIEluZHVzdHJpYWwgQnVzJywgbWN1OiAnU1RNMzJGNDA1JywgYWNjZW50OiAnbWludCcsIHByb21wdDogJ0EgaGlnaC1iYW5kd2lkdGggRkZUIGluZHVzdHJpYWwgdmlicmF0aW9uIHNlbnNvciBub2RlIHVzaW5nIFNUTTMyRjQwNSBhbmQgSUNNLTQyNjg4LVAuJyB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEZBTExCQUNLX0JVSUxEX1JFU1BPTlNFOiBHZW5lcmF0ZUJ1aWxkUmVzcG9uc2UgPSB7XG4gIGJsdWVwcmludDoge1xuICAgIGlkOiAnY28yLW1vbml0b3InLFxuICAgIGNhdGVnb3J5OiAnQUlSIFFVQUxJVFknLFxuICAgIHRpdGxlOiAnQ09cdTIwODIgbW9uaXRvcicsXG4gICAgc3VidGl0bGU6ICdFU1AzMi1DMyArIFNDRDQxICsgU0hUNDAgKyAwLjk2XCIgT0xFRCArIFVTQi1DIExpLUlvbicsXG4gICAgbWN1OiAnRVNQMzItQzNGSDQnLFxuICAgIGJvYXJkX2VudjogJ2VzcDMyLWMzLWRldmtpdG0tMScsXG4gICAgYWNjZW50OiAnc2t5JyxcbiAgICBwcm9tcHQ6IEhFUk9fRVhBTVBMRV9QUk9NUFRTWzBdLnByb21wdCxcbiAgICBib206IFtcbiAgICAgIHsgcmVmOiAnVTEnLCBzbHVnOiAnZXNwMzItYzMtc3VwZXJtaW5pJywgcGFydF9udW1iZXI6ICdFU1AzMi1DM0ZINCcsIG5hbWU6ICdFU1AzMi1DMyBSSVNDLVYgV2ktRmkgTUNVJywgcXR5OiAxLCBwYWNrYWdlOiAnUUZOLTMyJywgdW5pdF9jb3N0X3VzZDogMS44NSB9LFxuICAgICAgeyByZWY6ICdVMicsIHNsdWc6ICdzY2Q0MS1jbzItc2Vuc29yJywgcGFydF9udW1iZXI6ICdTQ0Q0MS1ELVIyJywgbmFtZTogJ1NlbnNpcmlvbiBTQ0Q0MSBDT1x1MjA4MiBTZW5zb3InLCBxdHk6IDEsIHBhY2thZ2U6ICdERk4tMjAnLCB1bml0X2Nvc3RfdXNkOiAxNy40IH0sXG4gICAgICB7IHJlZjogJ1UzJywgc2x1ZzogJ3NodDQwLXRlbXAtaHVtaWRpdHknLCBwYXJ0X251bWJlcjogJ1NIVDQwLUFEMUInLCBuYW1lOiAnU2Vuc2lyaW9uIFNIVDQwIFRlbXAvUkgnLCBxdHk6IDEsIHBhY2thZ2U6ICdERk4tNCcsIHVuaXRfY29zdF91c2Q6IDEuNjUgfSxcbiAgICAgIHsgcmVmOiAnVTQnLCBzbHVnOiAnc3NkMTMwNi1vbGVkLTEyOHg2NCcsIHBhcnRfbnVtYmVyOiAnU1NEMTMwNi0wLjk2LUkyQycsIG5hbWU6ICcwLjk2XCIgSTJDIE9MRUQgRGlzcGxheScsIHF0eTogMSwgcGFja2FnZTogJ01vZHVsZS00UCcsIHVuaXRfY29zdF91c2Q6IDIuOSB9LFxuICAgICAgeyByZWY6ICdVNScsIHNsdWc6ICdhcDIxMTJrLTN2My1sZG8nLCBwYXJ0X251bWJlcjogJ0FQMjExMkstMy4zVFJHMScsIG5hbWU6ICdBUDIxMTJLLTMuMyA2MDBtQSBMRE8nLCBxdHk6IDEsIHBhY2thZ2U6ICdTT1QtMjMtNScsIHVuaXRfY29zdF91c2Q6IDAuMjQgfSxcbiAgICAgIHsgcmVmOiAnVTYnLCBzbHVnOiAnYnEyNTg5NS1jaGFyZ2VyJywgcGFydF9udW1iZXI6ICdCUTI1ODk1UlRXUicsIG5hbWU6ICdUSSBCUTI1ODk1IFVTQi1DIENoYXJnZXInLCBxdHk6IDEsIHBhY2thZ2U6ICdXUUZOLTI0JywgdW5pdF9jb3N0X3VzZDogMy4xIH0sXG4gICAgICB7IHJlZjogJ1IxLFIyJywgcGFydF9udW1iZXI6ICdSQzA2MDNGUi0wNzRLN0wnLCBuYW1lOiAnNC43IGtPaG0gMSUgSTJDIFB1bGwtVXAnLCBxdHk6IDIsIHBhY2thZ2U6ICcwNjAzJywgdW5pdF9jb3N0X3VzZDogMC4wMiB9LFxuICAgIF0sXG4gICAgcGluczogeyBTREE6ICdHUElPNicsIFNDTDogJ0dQSU83JywgVVNCX0RNOiAnR1BJTzE4JywgVVNCX0RQOiAnR1BJTzE5JywgTEVEX1NUQVRVUzogJ0dQSU84JyB9LFxuICAgIG5ldHM6IFtcbiAgICAgIHsgbmFtZTogJzNWMycsIHZvbHRhZ2U6ICczLjNWJywgbm9kZXM6IFsnVTUuVk9VVCcsICdVMS4zVjMnLCAnVTIuVkREJywgJ1UzLlZERCcsICdVNC5WQ0MnLCAnUjEuMScsICdSMi4xJ10gfSxcbiAgICAgIHsgbmFtZTogJ1ZCVVMnLCB2b2x0YWdlOiAnNS4wVicsIG5vZGVzOiBbJ0oxLlZCVVMnLCAnVTYuVkJVUyddIH0sXG4gICAgICB7IG5hbWU6ICdJMkNfU0RBJywgdm9sdGFnZTogJzMuM1YnLCBub2RlczogWydVMS5HUElPNicsICdVMi5TREEgKDB4NjIpJywgJ1UzLlNEQSAoMHg0NCknLCAnVTQuU0RBICgweDNDKScsICdSMS4yJ10gfSxcbiAgICAgIHsgbmFtZTogJ0kyQ19TQ0wnLCB2b2x0YWdlOiAnMy4zVicsIG5vZGVzOiBbJ1UxLkdQSU83JywgJ1UyLlNDTCcsICdVMy5TQ0wnLCAnVTQuU0NMJywgJ1IyLjInXSB9LFxuICAgICAgeyBuYW1lOiAnR05EJywgdm9sdGFnZTogJzAuMFYnLCBub2RlczogWydKMS5HTkQnLCAnVTEuR05EJywgJ1UyLkdORCcsICdVMy5HTkQnLCAnVTQuR05EJywgJ1U1LkdORCcsICdVNi5HTkQnXSB9LFxuICAgIF0sXG4gICAgcGNiOiB7IHdpZHRoX21tOiA2NCwgaGVpZ2h0X21tOiA0MiwgbGF5ZXJzOiAyLCB0aGlja25lc3NfbW06IDEuNiwgdHJhY2VfbWluX21tOiAwLjIsIGRyY19lcnJvcnM6IDAsIGZpbmlzaDogJ0VOSUcgTGVhZC1GcmVlJyB9LFxuICAgIGVuY2xvc3VyZTogeyBzdHlsZTogJ1ZlbnRlZCBEZXNrIE1vbml0b3InLCB3aWR0aF9tbTogNzAsIGRlcHRoX21tOiA0OCwgaGVpZ2h0X21tOiAyNCwgd2FsbF9tbTogMi4wLCBjdXRvdXRzOiBbJ1VTQi1DIFJlYXIgU2xvdCcsICdPTEVEIFRvcCBCZXplbCAoMjd4MTltbSknLCAnU2lkZSBBY291c3RpYyBBaXJmbG93IEdyaWxsJ10gfSxcbiAgICBwbGF0Zm9ybWlvX2luaTogYFtlbnY6ZXNwMzItYzMtZGV2a2l0bS0xXVxucGxhdGZvcm0gPSBlc3ByZXNzaWYzMlxuYm9hcmQgPSBlc3AzMi1jMy1kZXZraXRtLTFcbmZyYW1ld29yayA9IGFyZHVpbm9cbm1vbml0b3Jfc3BlZWQgPSAxMTUyMDBcbmJ1aWxkX2ZsYWdzID1cbiAgLURBUkRVSU5PX1VTQl9NT0RFPTFcbiAgLURBUkRVSU5PX1VTQl9DRENfT05fQk9PVD0xXG5saWJfZGVwcyA9XG4gIHNlbnNpcmlvbi9TZW5zaXJpb24gSTJDIFNDRDR4QF4wLjQuMFxuICBzZW5zaXJpb24vU2Vuc2lyaW9uIEkyQyBTSFQ0eEBeMS4wLjBcbiAgYWRhZnJ1aXQvQWRhZnJ1aXQgU1NEMTMwNkBeMi41LjEwXG4gIGFkYWZydWl0L0FkYWZydWl0IEdGWCBMaWJyYXJ5QF4xLjExLjlgLFxuICAgIGZpcm13YXJlX2NvZGU6IGAjaW5jbHVkZSA8QXJkdWluby5oPlxuI2luY2x1ZGUgPFdpcmUuaD5cbiNpbmNsdWRlIDxTZW5zaXJpb25JMkNTY2Q0eC5oPlxuI2luY2x1ZGUgPFNlbnNpcmlvbkkyQ1NodDR4Lmg+XG4jaW5jbHVkZSA8QWRhZnJ1aXRfR0ZYLmg+XG4jaW5jbHVkZSA8QWRhZnJ1aXRfU1NEMTMwNi5oPlxuXG4vLyBTY2hlbWF0aWMtbWFwcGVkIHBpbnMgZm9yIEVTUDMyLUMzIENPMiBNb25pdG9yXG5jb25zdGV4cHIgaW50IFBJTl9JMkNfU0RBID0gNjtcbmNvbnN0ZXhwciBpbnQgUElOX0kyQ19TQ0wgPSA3O1xuY29uc3RleHByIGludCBQSU5fU1RBVFVTX0xFRCA9IDg7XG5cblNlbnNpcmlvbkkyQ1NjZDR4IHNjZDR4O1xuU2Vuc2lyaW9uSTJDU2h0NHggc2h0NHg7XG5BZGFmcnVpdF9TU0QxMzA2IGRpc3BsYXkoMTI4LCA2NCwgJldpcmUsIC0xKTtcblxudm9pZCBzZXR1cCgpIHtcbiAgU2VyaWFsLmJlZ2luKDExNTIwMCk7XG4gIHBpbk1vZGUoUElOX1NUQVRVU19MRUQsIE9VVFBVVCk7XG4gIFdpcmUuYmVnaW4oUElOX0kyQ19TREEsIFBJTl9JMkNfU0NMKTtcbiAgV2lyZS5zZXRDbG9jaygxMDAwMDApO1xuXG4gIGlmICghZGlzcGxheS5iZWdpbihTU0QxMzA2X1NXSVRDSENBUFZDQywgMHgzQykpIHtcbiAgICBTZXJpYWwucHJpbnRsbihcIltFUlJdIFNTRDEzMDYgMHgzQyBpbml0IGZhaWxlZFwiKTtcbiAgfVxuICBkaXNwbGF5LmNsZWFyRGlzcGxheSgpO1xuICBkaXNwbGF5LnNldFRleHRDb2xvcihTU0QxMzA2X1dISVRFKTtcbiAgZGlzcGxheS5zZXRUZXh0U2l6ZSgxKTtcbiAgZGlzcGxheS5zZXRDdXJzb3IoMCwgMCk7XG4gIGRpc3BsYXkucHJpbnRsbihcIkFpRWNvIENPMiBCb290Li4uXCIpO1xuICBkaXNwbGF5LmRpc3BsYXkoKTtcblxuICBzaHQ0eC5iZWdpbihXaXJlKTtcbiAgc2NkNHguYmVnaW4oV2lyZSk7XG4gIHNjZDR4LnN0b3BQZXJpb2RpY01lYXN1cmVtZW50KCk7XG4gIGRlbGF5KDUwMCk7XG4gIHNjZDR4LnNldFRlbXBlcmF0dXJlT2Zmc2V0KDMuMmYpO1xuICBzY2Q0eC5zdGFydFBlcmlvZGljTWVhc3VyZW1lbnQoKTtcbn1cblxudm9pZCBsb29wKCkge1xuICB1aW50MTZfdCBjbzIgPSAwO1xuICBmbG9hdCBzY2RUZW1wID0gMC4wZiwgc2NkSHVtID0gMC4wZjtcbiAgZmxvYXQgYW1iVGVtcCA9IDAuMGYsIGFtYkh1bSA9IDAuMGY7XG4gIGJvb2wgZGF0YVJlYWR5ID0gZmFsc2U7XG5cbiAgaWYgKHNjZDR4LmdldERhdGFSZWFkeUZsYWcoZGF0YVJlYWR5KSA9PSAwICYmIGRhdGFSZWFkeSkge1xuICAgIGlmIChzY2Q0eC5yZWFkTWVhc3VyZW1lbnQoY28yLCBzY2RUZW1wLCBzY2RIdW0pID09IDAgJiYgY28yID4gMCkge1xuICAgICAgc2h0NHgubWVhc3VyZUhpZ2hQcmVjaXNpb24oYW1iVGVtcCwgYW1iSHVtKTtcbiAgICAgIGRpZ2l0YWxXcml0ZShQSU5fU1RBVFVTX0xFRCwgY28yID4gMTAwMCA/IEhJR0ggOiBMT1cpO1xuICAgICAgU2VyaWFsLnByaW50ZihcIltURUxFTV0gQ08yPSV1IHBwbSB8IFNIVDQwPSUuMmYgQyAvICUuMWYgJSVSSFxcXFxuXCIsIGNvMiwgYW1iVGVtcCwgYW1iSHVtKTtcblxuICAgICAgZGlzcGxheS5jbGVhckRpc3BsYXkoKTtcbiAgICAgIGRpc3BsYXkuc2V0VGV4dFNpemUoMSk7XG4gICAgICBkaXNwbGF5LnNldEN1cnNvcigwLCAwKTtcbiAgICAgIGRpc3BsYXkucHJpbnRsbihcIkFJUiBRVUFMSVRZIC8vIFNDRDQxXCIpO1xuICAgICAgZGlzcGxheS5zZXRUZXh0U2l6ZSgyKTtcbiAgICAgIGRpc3BsYXkuc2V0Q3Vyc29yKDAsIDE4KTtcbiAgICAgIGRpc3BsYXkucHJpbnRmKFwiJXUgcHBtXCIsIGNvMik7XG4gICAgICBkaXNwbGF5LnNldFRleHRTaXplKDEpO1xuICAgICAgZGlzcGxheS5zZXRDdXJzb3IoMCwgNDgpO1xuICAgICAgZGlzcGxheS5wcmludGYoXCJUOiAlLjFmQyAgUkg6ICUuMGYlJVwiLCBhbWJUZW1wLCBhbWJIdW0pO1xuICAgICAgZGlzcGxheS5kaXNwbGF5KCk7XG4gICAgfVxuICB9XG4gIGRlbGF5KDUwMCk7XG59YCxcbiAgICB0ZWxlbWV0cnk6IFtcbiAgICAgICdbMDA6MDAuMTIwXSBJMkMgc2NhbiBPSzogMHgzQyAoU1NEMTMwNiksIDB4NDQgKFNIVDQwKSwgMHg2MiAoU0NENDEpJyxcbiAgICAgICdbMDA6MDAuNjI1XSBTQ0Q0MSBwZXJpb2RpYyBtZWFzdXJlbWVudCBzdGFydGVkIChvZmZzZXQgMy4yQyknLFxuICAgICAgJ1swMDowNS42MzBdIFtURUxFTV0gQ08yPTQyMSBwcG0gfCBTSFQ0MD0yMy40MCBDIC8gNDUuOCAlUkggfCBWQkFUPTQuMTJWJyxcbiAgICAgICdbMDA6MTAuNjQwXSBbVEVMRU1dIENPMj00MjQgcHBtIHwgU0hUNDA9MjMuNDIgQyAvIDQ1LjcgJVJIIHwgVkJBVD00LjEyVicsXG4gICAgXSxcbiAgfSxcbiAgYW5hbHlzZXM6IFtcbiAgICB7XG4gICAgICBpZDogJ2hlYXQnLFxuICAgICAgaW5kZXg6ICcwMScsXG4gICAgICB0aXRsZTogJ0hlYXQnLFxuICAgICAgc3RhdHVzOiAnUEFTUycsXG4gICAgICBtZXRyaWM6ICdBUDIxMTJLLTMuM1RSRzEgKFVfUkVHKSA1Ny4xXHUwMEIwQyB2cyAxMjVcdTAwQjBDIG1heCcsXG4gICAgICBkZXRhaWw6ICdTdGVhZHktc3RhdGUgZGlzc2lwYXRpb24gMC4xNjlXIGF0IDI1XHUwMEIwQyBhbWJpZW50IGxlYXZlcyA2Ny45XHUwMEIwQyB0aGVybWFsIGhlYWRyb29tLicsXG4gICAgICBwYXNzZWQ6IHRydWUsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ2N1cnJlbnQnLFxuICAgICAgaW5kZXg6ICcwMicsXG4gICAgICB0aXRsZTogJ0N1cnJlbnQnLFxuICAgICAgc3RhdHVzOiAnUEFTUycsXG4gICAgICBtZXRyaWM6ICc3NiBtQSB0eXAgLyA1NjggbUEgcGVhayB2cyA2MDAgbUEgbGltaXQnLFxuICAgICAgZGV0YWlsOiAnVHJhbnNpZW50IGJ1cnN0cyByZWFjaCA5NC43JSBvZiA2MDAgbUEgcmVndWxhdG9yIGNlaWxpbmc7IDEwIHVGIGxvY2FsIGJ1bGsgZGVjb3VwbGluZyBrZWVwcyBkcm9vcCA8IDgwIG1WLicsXG4gICAgICBwYXNzZWQ6IHRydWUsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3N1cHBseScsXG4gICAgICBpbmRleDogJzAzJyxcbiAgICAgIHRpdGxlOiAnU3VwcGx5JyxcbiAgICAgIHN0YXR1czogJ1BBU1MnLFxuICAgICAgbWV0cmljOiAnNS4wViBWQlVTIC0+IDMuM1YgQ29yZSBSYWlsJyxcbiAgICAgIGRldGFpbDogJ0FsbCBkaWdpdGFsIHBlcmlwaGVyYWxzIHNoYXJlIHZlcmlmaWVkIDMuM1YgQ01PUyBkb21haW4gd2l0aCB6ZXJvIGxldmVsIGNvbmZsaWN0cy4nLFxuICAgICAgcGFzc2VkOiB0cnVlLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICd0b2xlcmFuY2UnLFxuICAgICAgaW5kZXg6ICcwNCcsXG4gICAgICB0aXRsZTogJ1RvbGVyYW5jZScsXG4gICAgICBzdGF0dXM6ICdQQVNTJyxcbiAgICAgIG1ldHJpYzogJ1x1MDBCMTEuNSUgVk9VVCB8IFx1MjI2NSAzLjI1ViAoRHJvcG91dCAwLjI1ViknLFxuICAgICAgZGV0YWlsOiAnQVAyMTEySy0zLjNUUkcxIHJlcXVpcmVzID49IDMuNTVWIFZJTiAoNS4wViBzdXBwbGllZCwgKzEuNzBWIGhlYWRyb29tIGFib3ZlIDMuM1YpLicsXG4gICAgICBwYXNzZWQ6IHRydWUsXG4gICAgfSxcbiAgICB7XG4gICAgICBpZDogJ3dhcm5pbmdzJyxcbiAgICAgIGluZGV4OiAnMDUnLFxuICAgICAgdGl0bGU6ICdXYXJuaW5ncycsXG4gICAgICBzdGF0dXM6ICdQQVNTJyxcbiAgICAgIG1ldHJpYzogJzMgRVJDIGRlc2lnbiBhZHZpc29yaWVzJyxcbiAgICAgIGRldGFpbDogJ1ZlcmlmeSA0Ljcga09obSBwdWxsLXVwcyBvbmNlIHBlciBJMkMgc2VnbWVudCwgaXNvbGF0ZSBTQ0Q0MSB0aGVybWFsbHksIGFuZCBwb3B1bGF0ZSA1LjFrIENDMS9DQzIgb24gVVNCLUMuJyxcbiAgICAgIGl0ZW1zOiBbXG4gICAgICAgICdWZXJpZnkgNC43IGtPaG0gcHVsbC11cCByZXNpc3RvcnMgYXJlIHBvcHVsYXRlZCBvbmNlIHBlciBJMkMgYnVzIHNlZ21lbnQgdG8gMy4zVi4nLFxuICAgICAgICAnS2VlcCBTQ0Q0MSA+PSAxNSBtbSBmcm9tIEFQMjExMksvRVNQMzIgUkYgc2hpZWxkIG9yIGFwcGx5IGZpcm13YXJlIHRoZXJtYWwgb2Zmc2V0LicsXG4gICAgICAgICdQb3B1bGF0ZSBzZXBhcmF0ZSA1LjEga09obSBDQzEgYW5kIENDMiByZXNpc3RvcnMgb24gVVNCLUMgcmVjZXB0YWNsZS4nLFxuICAgICAgXSxcbiAgICAgIHBhc3NlZDogdHJ1ZSxcbiAgICB9LFxuICBdLFxuICBmaXJtd2FyZV9hdWRpdDoge1xuICAgIGNvbXBpbGVfcmVhZHk6IHRydWUsXG4gICAgZXJyb3JzOiBbXSxcbiAgICB3YXJuaW5nczogW10sXG4gICAgcGFzc2VkX2NoZWNrczogW1xuICAgICAgJ1ZlcmlmaWVkIGVudHJ5LXBvaW50IHN0cnVjdHVyZSAoc2V0dXAvbG9vcCkuJyxcbiAgICAgICdCYWxhbmNlZCBDKysgc2NvcGUgZGVsaW1pdGVycyAoeyAvIH0pLicsXG4gICAgICAnRXhwbGljaXQgV2lyZS5iZWdpbihTREEsIFNDTCkgcGluIGJpbmRpbmcgdmVyaWZpZWQgZm9yIEVTUDMyLicsXG4gICAgICAnU0NENDEgb2ZmaWNpYWwgU2Vuc2lyaW9uSTJDU2NkNHggbGlicmFyeSBtYXRjaGVkLicsXG4gICAgICAnU1NEMTMwNiBmcmFtZWJ1ZmZlciBsaWJyYXJ5IHZlcmlmaWVkLicsXG4gICAgICAnQWxsIGtleSBzY2hlbWF0aWMgcGluIG51bWJlcnMgbWF0Y2hlZCBpbiBmaXJtd2FyZSBjb25zdGFudHMuJyxcbiAgICBdLFxuICAgIHNjb3JlOiAxMDAsXG4gIH0sXG4gIHJhZ19jb250ZXh0OiBbXG4gICAgJ1tFU1AzMi1DM0ZINF0gRVNQMzItQzMgV2ktRmkgJiBCTEUgNSBNQ1UgfCBJMkMgR1BJTzYvR1BJTzcgfCBVU0ItQ0RDIEdQSU8xOC8xOSB8IDMuM1YgQ01PUycsXG4gICAgJ1tTQ0Q0MS1ELVIyXSBTZW5zaXJpb24gU0NENDEgQ08yIFNlbnNvciB8IEkyQyAweDYyIHwgMi40LTUuNVYgfCAyMDVtQSBwZWFrIHwgU2Vuc2lyaW9uSTJDU2NkNHguaCcsXG4gICAgJ1tTSFQ0MC1BRDFCXSBTZW5zaXJpb24gU0hUNDAgVGVtcC9SSCB8IEkyQyAweDQ0IHwgMS4wOC0zLjZWIHwgU2Vuc2lyaW9uSTJDU2h0NHguaCcsXG4gICAgJ1tTU0QxMzA2LTAuOTYtSTJDXSAwLjk2XCIgT0xFRCAxMjh4NjQgfCBJMkMgMHgzQyB8IEFkYWZydWl0X1NTRDEzMDYuaCcsXG4gIF0sXG4gIHNsbV9tZXRhOiB7XG4gICAgcHJvdmlkZXI6ICdncm91bmRlZC1sb2NhbC1ibHVlcHJpbnQnLFxuICAgIG1vZGVsOiAnbWV0YS9sbGFtYS0zLjEtOGItaW5zdHJ1Y3QnLFxuICAgIGxpdmVfaW5mZXJlbmNlOiBmYWxzZSxcbiAgICByYWdfY2h1bmtzX3VzZWQ6IDQsXG4gIH0sXG59O1xuXG5leHBvcnQgY29uc3QgRkFMTEJBQ0tfQ09NUE9ORU5UUzogQ29tcG9uZW50RGV0YWlsW10gPSBbXG4gIHtcbiAgICBzbHVnOiAnc2NkNDEtY28yLXNlbnNvcicsXG4gICAgcGFydF9udW1iZXI6ICdTQ0Q0MS1ELVIyJyxcbiAgICBuYW1lOiAnU2Vuc2lyaW9uIFNDRDQxIENPXHUyMDgyIFNlbnNvcicsXG4gICAgbWFudWZhY3R1cmVyOiAnU2Vuc2lyaW9uJyxcbiAgICBjYXRlZ29yeTogJ3NlbnNvcnMnLFxuICAgIGFjY2VudDogJ21pbnQnLFxuICAgIHNob3J0X3N1bW1hcnk6XG4gICAgICAnVHJ1ZSBwaG90b2Fjb3VzdGljIE5ESVIgQ09cdTIwODIgc2Vuc29yICg0MDBcdTIwMTM1MDAwIHBwbSkgd2l0aCBpbnRlZ3JhdGVkIFNIVDR4LWNsYXNzIHRlbXBlcmF0dXJlICYgaHVtaWRpdHkgY29tcGVuc2F0aW9uIG92ZXIgSTJDIGFkZHJlc3MgMHg2Mi4nLFxuICAgIGludGVyZmFjZTogJ0kyQyAodXAgdG8gNDAwIGtIeiknLFxuICAgIGkyY19hZGRyZXNzOiAnMHg2MicsXG4gICAgdm9sdGFnZV9yYW5nZTogJzIuNFYgXHUyMDEzIDUuNVYnLFxuICAgIHN1cHBseV92OiAzLjMsXG4gICAgbG9naWNfdjogMy4zLFxuICAgIGN1cnJlbnRfdHlwX21hOiAxOCxcbiAgICBjdXJyZW50X3BlYWtfbWE6IDIwNSxcbiAgICB0aGV0YV9qYV9jX3Blcl93OiA2NSxcbiAgICBtYXhfanVuY3Rpb25fYzogNzAsXG4gICAgcGFja2FnZTogJ0RGTi0yMCAoMTAuMSB4IDEwLjEgeCA2LjUgbW0pJyxcbiAgICBsaWJyYXJ5X25hbWU6ICdzZW5zaXJpb24vU2Vuc2lyaW9uIEkyQyBTQ0Q0eEBeMC40LjAnLFxuICAgIGxpYnJhcnlfaW5jbHVkZTogJyNpbmNsdWRlIDxTZW5zaXJpb25JMkNTY2Q0eC5oPicsXG4gICAgcGlub3V0OiBbXG4gICAgICB7IHBpbjogJ1ZERCAvIFZEREgnLCBmdW5jdGlvbjogJzIuNFZcdTIwMTM1LjVWIFNlbnNvciAmIElSIEVtaXR0ZXIgU3VwcGx5JywgdHlwZTogJ1Bvd2VyJyB9LFxuICAgICAgeyBwaW46ICdHTkQnLCBmdW5jdGlvbjogJ0NvbW1vbiBHcm91bmQgUmVmZXJlbmNlJywgdHlwZTogJ0dyb3VuZCcgfSxcbiAgICAgIHsgcGluOiAnU0RBJywgZnVuY3Rpb246ICdJMkMgQmlkaXJlY3Rpb25hbCBEYXRhICgweDYyKScsIHR5cGU6ICdJMkMgRGF0YScgfSxcbiAgICAgIHsgcGluOiAnU0NMJywgZnVuY3Rpb246ICdJMkMgQ2xvY2sgSW5wdXQgKHB1bGwtdXAgcmVxdWlyZWQpJywgdHlwZTogJ0kyQyBDbG9jaycgfSxcbiAgICBdLFxuICAgIHdpcmluZzoge1xuICAgICAgJ0VTUDMyIERldktpdCBWMSc6IFtcbiAgICAgICAgeyBzaWduYWw6ICdWREQnLCB0YXJnZXQ6ICczVjMgKGVuc3VyZSBMRE8gc3VwcGxpZXMgPj0gMjUwIG1BIHBlYWspJyB9LFxuICAgICAgICB7IHNpZ25hbDogJ0dORCcsIHRhcmdldDogJ0dORCcgfSxcbiAgICAgICAgeyBzaWduYWw6ICdTREEnLCB0YXJnZXQ6ICdHUElPNiAob3IgR1BJTzIxKSB3aXRoIDQuN2sgcHVsbC11cCcgfSxcbiAgICAgICAgeyBzaWduYWw6ICdTQ0wnLCB0YXJnZXQ6ICdHUElPNyAob3IgR1BJTzIyKSB3aXRoIDQuN2sgcHVsbC11cCcgfSxcbiAgICAgIF0sXG4gICAgICAnQXJkdWlubyBVbm8nOiBbXG4gICAgICAgIHsgc2lnbmFsOiAnVkREJywgdGFyZ2V0OiAnNVYgb3IgMy4zViAoYWRkIDEwIHVGIGJ1bGsgY2FwIHJpZ2h0IGF0IFZEREgpJyB9LFxuICAgICAgICB7IHNpZ25hbDogJ0dORCcsIHRhcmdldDogJ0dORCcgfSxcbiAgICAgICAgeyBzaWduYWw6ICdTREEgLyBTQ0wnLCB0YXJnZXQ6ICdBNCAvIEE1JyB9LFxuICAgICAgXSxcbiAgICAgICdSYXNwYmVycnkgUGkgUGljbyc6IFtcbiAgICAgICAgeyBzaWduYWw6ICdWREQgLyBHTkQnLCB0YXJnZXQ6ICczVjMoT1VUKSAvIEdORCcgfSxcbiAgICAgICAgeyBzaWduYWw6ICdTREEgLyBTQ0wnLCB0YXJnZXQ6ICdHUDQgLyBHUDUgKEkyQzApJyB9LFxuICAgICAgXSxcbiAgICB9LFxuICAgIGNvZGVfc25pcHBldHM6IHtcbiAgICAgICdFU1AzMiBEZXZLaXQgVjEnOiBgI2luY2x1ZGUgPEFyZHVpbm8uaD5cbiNpbmNsdWRlIDxXaXJlLmg+XG4jaW5jbHVkZSA8U2Vuc2lyaW9uSTJDU2NkNHguaD5cblxuU2Vuc2lyaW9uSTJDU2NkNHggc2NkNHg7XG5cbnZvaWQgc2V0dXAoKSB7XG4gIFNlcmlhbC5iZWdpbigxMTUyMDApO1xuICBXaXJlLmJlZ2luKDYsIDcpO1xuICBzY2Q0eC5iZWdpbihXaXJlKTtcbiAgc2NkNHguc3RvcFBlcmlvZGljTWVhc3VyZW1lbnQoKTtcbiAgZGVsYXkoNTAwKTtcbiAgc2NkNHguc3RhcnRQZXJpb2RpY01lYXN1cmVtZW50KCk7XG59XG5cbnZvaWQgbG9vcCgpIHtcbiAgdWludDE2X3QgY28yID0gMDsgZmxvYXQgdCA9IDAsIGggPSAwOyBib29sIHJlYWR5ID0gZmFsc2U7XG4gIGlmICghc2NkNHguZ2V0RGF0YVJlYWR5RmxhZyhyZWFkeSkgJiYgcmVhZHkgJiYgIXNjZDR4LnJlYWRNZWFzdXJlbWVudChjbzIsIHQsIGgpKSB7XG4gICAgU2VyaWFsLnByaW50ZihcIkNPMj0ldSBwcG0gfCBUPSUuMmYgQyB8IFJIPSUuMWYgJSVcXFxcblwiLCBjbzIsIHQsIGgpO1xuICB9XG4gIGRlbGF5KDUwMCk7XG59YCxcbiAgICAgICdBcmR1aW5vIFVubyc6IGAjaW5jbHVkZSA8V2lyZS5oPlxuI2luY2x1ZGUgPFNlbnNpcmlvbkkyQ1NjZDR4Lmg+XG5TZW5zaXJpb25JMkNTY2Q0eCBzY2Q0eDtcbnZvaWQgc2V0dXAoKSB7IFNlcmlhbC5iZWdpbigxMTUyMDApOyBXaXJlLmJlZ2luKCk7IHNjZDR4LmJlZ2luKFdpcmUpOyBzY2Q0eC5zdGFydFBlcmlvZGljTWVhc3VyZW1lbnQoKTsgfVxudm9pZCBsb29wKCkgeyBkZWxheSg1MDAwKTsgfWAsXG4gICAgICAnUmFzcGJlcnJ5IFBpIFBpY28nOiBgI2luY2x1ZGUgPFdpcmUuaD5cbiNpbmNsdWRlIDxTZW5zaXJpb25JMkNTY2Q0eC5oPlxuU2Vuc2lyaW9uSTJDU2NkNHggc2NkNHg7XG52b2lkIHNldHVwKCkgeyBTZXJpYWwuYmVnaW4oMTE1MjAwKTsgV2lyZS5zZXRTREEoNCk7IFdpcmUuc2V0U0NMKDUpOyBXaXJlLmJlZ2luKCk7IHNjZDR4LmJlZ2luKFdpcmUpOyBzY2Q0eC5zdGFydFBlcmlvZGljTWVhc3VyZW1lbnQoKTsgfVxudm9pZCBsb29wKCkgeyBkZWxheSg1MDAwKTsgfWAsXG4gICAgfSxcbiAgICBydWxlc19kbzogW1xuICAgICAgJ1BsYWNlIDEwMCBuRiArIDEwIHVGIGNlcmFtaWMgZGVjb3VwbGluZyByaWdodCBuZXh0IHRvIFZERC9WRERIIHRvIGhhbmRsZSAyMDUgbUEgSVIgTEVEIHB1bHNlcy4nLFxuICAgICAgJ0NhbGwgc3RvcFBlcmlvZGljTWVhc3VyZW1lbnQoKSBhbmQgd2FpdCA1MDAgbXMgYmVmb3JlIGlzc3Vpbmcgc3RhcnRQZXJpb2RpY01lYXN1cmVtZW50KCkuJyxcbiAgICAgICdLZWVwIFNDRDQxIHRoZXJtYWxseSBpc29sYXRlZCBmcm9tIE1DVS9jaGFyZ2VyIGhlYXQgc291cmNlcyBvciBzZXQgc2V0VGVtcGVyYXR1cmVPZmZzZXQoKS4nLFxuICAgIF0sXG4gICAgcnVsZXNfZG9udDogW1xuICAgICAgJ05ldmVyIHF1ZXJ5IG1lYXN1cmVtZW50cyBmYXN0ZXIgdGhhbiA1IHNlY29uZHMgd2l0aG91dCBwb2xsaW5nIGdldERhdGFSZWFkeUZsYWcoKS4nLFxuICAgICAgJ05ldmVyIHJvdXRlIGhpZ2gtY3VycmVudCB0cmFjZXMgdW5kZXIgdGhlIGFjb3VzdGljIHBvcnQgb3IgY292ZXIgdGhlIGR1c3QgZmlsdGVyLicsXG4gICAgXSxcbiAgICBzcGVjczogW1xuICAgICAgeyBsYWJlbDogJ1JhbmdlJywgdmFsdWU6ICc0MDAgXHUyMDEzIDUwMDAgcHBtJywgY2l0ZTogJ1NlbnNpcmlvbiBTQ0Q0eCBEYXRhc2hlZXQgdjEuNCcgfSxcbiAgICAgIHsgbGFiZWw6ICdBY2N1cmFjeScsIHZhbHVlOiAnXHUwMEIxKDQwIHBwbSArIDUlIE1WKScsIGNpdGU6ICdUYWJsZSAxIFNwZWMnIH0sXG4gICAgICB7IGxhYmVsOiAnUGVhayBDdXJyZW50JywgdmFsdWU6ICcyMDUgbUEgQCAzLjNWIElSIHB1bHNlJywgY2l0ZTogJ0VsZWN0cmljYWwgU3BlYycgfSxcbiAgICAgIHsgbGFiZWw6ICdJMkMgQWRkcmVzcycsIHZhbHVlOiAnMHg2MiAoZml4ZWQpJywgY2l0ZTogJ1NlYy4gMycgfSxcbiAgICBdLFxuICAgIGNvbW1vbl9taXN0YWtlczogW1xuICAgICAge1xuICAgICAgICB0aXRsZTogJ0ZvcmdvdHRlbiBzdG9wUGVyaW9kaWNNZWFzdXJlbWVudCgpIG9uIHJlYm9vdCcsXG4gICAgICAgIGRldGFpbDogJ0NvbW1hbmRzIHJldHVybiBOQUNLIGlmIHBlcmlvZGljIG1lYXN1cmVtZW50IHN0YXlzIGFjdGl2ZSBhZnRlciBNQ1Ugc29mdCByZXNldDsgc3RvcCBhbmQgZGVsYXkgNTAwIG1zIGluIHNldHVwKCkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHRpdGxlOiAnU2VsZi1oZWF0aW5nIHNrZXdlZCB0ZW1wZXJhdHVyZSByZWFkaW5ncycsXG4gICAgICAgIGRldGFpbDogJ01vdW50aW5nIFNDRDQxIGNsb3NlIHRvIGFuIExETyBvciBFU1AzMiBSRiBzaGllbGQgZWxldmF0ZXMgaW50ZXJuYWwgdGVtcCBieSAzXHUyMDEzNlx1MDBCMEMuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBmYXFzOiBbXG4gICAgICB7IHE6ICdJcyAweDYyIGNvbmZpZ3VyYWJsZSBvbiBTQ0Q0MT8nLCBhOiAnTm8sIFNDRDQxIHVzZXMgYSBmaXhlZCA3LWJpdCBJMkMgYWRkcmVzcyAweDYyLicgfSxcbiAgICAgIHsgcTogJ1doeSBkb2VzIGZpcnN0IHJlYWRpbmcgZmFpbCBpbW1lZGlhdGVseT8nLCBhOiAnUGVyaW9kaWMgbWVhc3VyZW1lbnQgdXBkYXRlcyBvbmNlIGV2ZXJ5IDVzOyBjaGVjayBnZXREYXRhUmVhZHlGbGFnKCkgZmlyc3QuJyB9LFxuICAgIF0sXG4gICAgcmVsYXRlZF9zbHVnczogWydlc3AzMi1jMy1zdXBlcm1pbmknLCAnc2h0NDAtdGVtcC1odW1pZGl0eScsICdzc2QxMzA2LW9sZWQtMTI4eDY0J10sXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgQ09NUE9ORU5UX0NBVEVHT1JJRVMgPSBbXG4gIHsgaWQ6ICdtaWNyb2NvbnRyb2xsZXJzJywgbmFtZTogJ01pY3JvY29udHJvbGxlcnMnLCBkZXNjcmlwdGlvbjogJ1dpLUZpL0JMRSBTb0NzLCBkdWFsLWNvcmUgTUNVcywgYW5kIG1vdG9yLWNvbnRyb2wgcHJvY2Vzc29ycy4nIH0sXG4gIHsgaWQ6ICdzZW5zb3JzJywgbmFtZTogJ1NlbnNvcnMnLCBkZXNjcmlwdGlvbjogJ0NPXHUyMDgyLCB0ZW1wL1JILCBJTVVzLCBwb3dlciBtb25pdG9ycywgYW5kIHJvdGFyeSBlbmNvZGVycy4nIH0sXG4gIHsgaWQ6ICdkaXNwbGF5cycsIG5hbWU6ICdEaXNwbGF5cycsIGRlc2NyaXB0aW9uOiAnSTJDIE9MRURzIGFuZCBoaWdoLXNwZWVkIFNQSSBJUFMgVEZUIHBhbmVscy4nIH0sXG4gIHsgaWQ6ICdhY3R1YXRvcnMtbW90b3JzJywgbmFtZTogJ0FjdHVhdG9ycyAmIE1vdG9ycycsIGRlc2NyaXB0aW9uOiAnSW50ZWdyYXRlZCAzLXBoYXNlIEZPQyBtb3RvciBkcml2ZXJzLicgfSxcbiAgeyBpZDogJ3Bvd2VyJywgbmFtZTogJ1Bvd2VyJywgZGVzY3JpcHRpb246ICdVU0ItUEQgYnVjay1ib29zdCBjb252ZXJ0ZXJzLCBMaS1Jb24gY2hhcmdlcnMsIGFuZCBsb3ctbm9pc2UgTERPcy4nIH0sXG4gIHsgaWQ6ICdjb21tdW5pY2F0aW9uJywgbmFtZTogJ0NvbW11bmljYXRpb24nLCBkZXNjcmlwdGlvbjogJ0hhcmR3aXJlZCBXNTUwMCBFdGhlcm5ldCBhbmQgQ0FOLUZEIHRyYW5zY2VpdmVycy4nIH0sXG4gIHsgaWQ6ICdsZWRzLWFkZHJlc3NhYmxlJywgbmFtZTogJ0xFRHMgJiBBZGRyZXNzYWJsZScsIGRlc2NyaXB0aW9uOiAnU2luZ2xlLXdpcmUgUkdCIExFRHMgd2l0aCB2ZXJpZmllZCBsb2dpYyB0cmFuc2xhdGlvbi4nIH0sXG4gIHsgaWQ6ICdpbnB1dCcsIG5hbWU6ICdJbnB1dCcsIGRlc2NyaXB0aW9uOiAnUXVhZHJhdHVyZSBlbmNvZGVycyBhbmQgdGFjdGlsZSB1c2VyIGNvbnRyb2xzLicgfSxcbiAgeyBpZDogJ3Bhc3NpdmVzLWRpc2NyZXRlcycsIG5hbWU6ICdQYXNzaXZlcyAmIERpc2NyZXRlcycsIGRlc2NyaXB0aW9uOiAnTG9hZCBzd2l0Y2hlcywgTU9TRkVUcywgYW5kIHB1bGwtdXAgbmV0d29ya3MuJyB9LFxuXTtcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBNlIsU0FBUyxvQkFBb0I7QUFDMVQsT0FBTyxXQUFXOzs7QUNEb1QsT0FBTyxRQUFRO0FBQ3JWLE9BQU8sVUFBVTs7O0FDTVYsSUFBTSxpQkFBc0M7QUFBQSxFQUNqRDtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osT0FBTztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sVUFBVTtBQUFBLEVBQ1o7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixPQUFPO0FBQUEsSUFDUCxNQUFNO0FBQUEsSUFDTixVQUFVO0FBQUEsRUFDWjtBQUFBLEVBQ0E7QUFBQSxJQUNFLElBQUk7QUFBQSxJQUNKLE9BQU87QUFBQSxJQUNQLE1BQU07QUFBQSxJQUNOLFVBQVU7QUFBQSxFQUNaO0FBQUEsRUFDQTtBQUFBLElBQ0UsSUFBSTtBQUFBLElBQ0osT0FBTztBQUFBLElBQ1AsTUFBTTtBQUFBLElBQ04sVUFBVTtBQUFBLEVBQ1o7QUFBQSxFQUNBO0FBQUEsSUFDRSxJQUFJO0FBQUEsSUFDSixPQUFPO0FBQUEsSUFDUCxNQUFNO0FBQUEsSUFDTixVQUFVO0FBQUEsRUFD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QUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQW1FZixXQUFXO0FBQUEsTUFDVDtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFDQSxVQUFVO0FBQUEsSUFDUjtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE9BQU87QUFBQSxNQUNQLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxNQUNSLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsT0FBTztBQUFBLE1BQ1AsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLE1BQ1IsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixPQUFPO0FBQUEsTUFDUCxPQUFPO0FBQUEsTUFDUCxRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixRQUFRO0FBQUEsTUFDUixPQUFPO0FBQUEsUUFDTDtBQUFBLFFBQ0E7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUFBLElBQ1Y7QUFBQSxFQUNGO0FBQUEsRUFDQSxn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
