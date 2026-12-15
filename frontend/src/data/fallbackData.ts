import {
  ComponentDetail,
  GenerateBuildResponse,
  NvidiaModelOption,
  TemplateGalleryItem,
} from '../types/hardware';

export const CURATED_MODELS: NvidiaModelOption[] = [
  {
    id: 'meta/llama-3.3-70b-instruct',
    label: 'Llama 3.3 70B Instruct (Recommended Live)',
    tier: 'NIM • General + Hardware',
    best_for: 'Reliable schematic JSON, datasheet Q&A & firmware synthesis',
  },
  {
    id: 'qwen/qwen3-coder-480b-a35b-instruct',
    label: 'Qwen 3 Coder 480B A35B (Firmware Coder)',
    tier: 'MoE Coder',
    best_for: 'Complex PlatformIO C++/HAL, RTOS & register drivers',
  },
  {
    id: 'deepseek-ai/deepseek-r1',
    label: 'DeepSeek R1 (Circuit Reasoning)',
    tier: 'Reasoning',
    best_for: 'Step-by-step circuit analysis, power budgets & debugging',
  },
  {
    id: 'nvidia/llama-3.1-nemotron-70b-instruct',
    label: 'NVIDIA Nemotron 70B Instruct',
    tier: 'NVIDIA Tuned',
    best_for: 'Structured technical specs & datasheet verification',
  },
  {
    id: 'meta/llama-3.2-3b-instruct',
    label: 'Llama 3.2 3B Instruct (Edge SLM)',
    tier: 'SLM • Compact',
    best_for: 'Compact 3B baseline & edge inference comparisons',
  },
];

export const HERO_EXAMPLE_PROMPTS: Array<{ label: string; templateId: string; prompt: string }> = [
  {
    label: 'CO₂ monitor',
    templateId: 'co2-monitor',
    prompt:
      'An ESP32-C3 CO₂ monitor with an SCD41 and an SHT40, an OLED, and a Li-ion cell charged over USB-C with 4.7k I2C pull-ups.',
  },
  {
    label: 'USB-C bench supply',
    templateId: 'bench-supply',
    prompt:
      'A USB-C PD programmable bench power supply using RP2040, TI TPS55289 36V 8A buck-boost, INA228 current monitor, EC11 encoder, and OLED.',
  },
  {
    label: 'Robot joint servo',
    templateId: 'robot-joint-servo',
    prompt:
      'A closed-loop FOC robot joint actuator with STM32G431CB, TI DRV8316C 3-phase driver, AS5048A 14-bit magnetic encoder, and CAN-FD.',
  },
  {
    label: '5-inch FPV quad',
    templateId: 'fpv-quad',
    prompt:
      'A 5-inch freestyle FPV flight controller using STM32F405RGT6, TDK ICM-42688-P SPI IMU, OSD, and 4x bidirectional DShot600 outputs.',
  },
  {
    label: 'Ultrasonic Lab',
    templateId: 'ultrasonic-ranger',
    prompt:
      'A beginner-safe ESP32-C3 ultrasonic distance meter using HC-SR04 with a 1k/2k resistor divider on 5V ECHO and an SSD1306 OLED.',
  },
  {
    label: 'BME280 Weather',
    templateId: 'bme280-weather',
    prompt:
      'A compact ESP32-C3 weather station using Bosch BME280 pressure humidity temperature sensor (0x76) and 0.96 inch OLED display.',
  },
];

export const TEMPLATE_GALLERY: TemplateGalleryItem[] = [
  { id: 'ultrasonic-ranger', category: 'STUDENT LAB', title: 'HC-SR04 Ultrasonic & OLED', subtitle: 'ESP32-C3 + HC-SR04 (1k/2k Divider) + OLED', mcu: 'ESP32-C3FH4', accent: 'sky', prompt: HERO_EXAMPLE_PROMPTS[4].prompt },
  { id: 'bme280-weather', category: 'STUDENT LAB', title: 'BME280 Weather Node', subtitle: 'ESP32-C3 + BME280 (0x76) + SSD1306 OLED', mcu: 'ESP32-C3FH4', accent: 'mint', prompt: HERO_EXAMPLE_PROMPTS[5].prompt },
  { id: 'ads1115-logger', category: 'STUDENT LAB', title: '16-Bit Voltage Logger', subtitle: 'ESP32-C3 + TI ADS1115 (0x48) + OLED', mcu: 'ESP32-C3FH4', accent: 'butter', prompt: 'A precision 4-channel 16-bit lab voltage logger built with ESP32-C3, TI ADS1115 I2C ADC (0x48), and SSD1306 OLED.' },
  { id: 'co2-monitor', category: 'AIR QUALITY', title: 'CO₂ monitor', subtitle: 'ESP32-C3 + SCD41 + SHT40 + 0.96" OLED + USB-C Li-Ion', mcu: 'ESP32-C3FH4', accent: 'sky', prompt: HERO_EXAMPLE_PROMPTS[0].prompt },
  { id: 'fpv-quad', category: 'DRONE', title: '5-inch FPV quad', subtitle: 'STM32F405 + ICM-42688-P + 4x DShot600 + OSD', mcu: 'STM32F405RGT6', accent: 'coral', prompt: HERO_EXAMPLE_PROMPTS[3].prompt },
  { id: 'robot-joint-servo', category: 'ROBOTICS', title: 'Robot joint servo', subtitle: 'STM32G431CB + DRV8316C + AS5048A FOC + CAN-FD', mcu: 'STM32G431CB', accent: 'coral', prompt: HERO_EXAMPLE_PROMPTS[2].prompt },
  { id: 'bench-supply', category: 'TEST', title: 'USB-C bench supply', subtitle: 'RP2040 + TPS55289 + INA228 + EC11 Encoder + OLED', mcu: 'RP2040', accent: 'butter', prompt: HERO_EXAMPLE_PROMPTS[1].prompt },
  { id: 'game-console', category: 'GAMING', title: 'Handheld game console', subtitle: 'ESP32-S3 + ILI9341 2.4" SPI TFT + I2S Audio', mcu: 'ESP32-S3', accent: 'lavender', prompt: 'A retro handheld game console with ESP32-S3, ILI9341 320x240 SPI TFT display, D-pad buttons, and Li-Ion battery.' },
  { id: 'matter-thermostat', category: 'SMART HOME', title: 'Matter thermostat', subtitle: 'nRF52840 Thread + SHT40 + E-Paper + Rotary Ring', mcu: 'nRF52840', accent: 'mint', prompt: 'A Matter over Thread smart thermostat with SHT40 precision temperature humidity sensor and rotary dial.' },
  { id: 'macro-pad', category: 'KEYBOARD', title: 'Macro pad', subtitle: 'RP2040 + 3x4 Mechanical Switches + EC11 + RGB', mcu: 'RP2040', accent: 'butter', prompt: 'A 12-key programmable USB-C mechanical macro pad using RP2040, EC11 encoder, and SSD1306 layer OLED.' },
  { id: 'ecg-patch', category: 'HEALTH', title: 'ECG patch', subtitle: 'nRF52832 BLE + Analog AFE + 25mAh LiPo', mcu: 'nRF52832', accent: 'coral', prompt: 'A wearable single-lead BLE ECG monitor patch with instrumentation amplifier and ultra-low-noise LDO.' },
  { id: 'smartwatch', category: 'WEARABLE', title: 'Smartwatch', subtitle: 'nRF52840 + Round AMOLED + IMU + PPG', mcu: 'nRF52840', accent: 'sky', prompt: 'A low-power Bluetooth smartwatch with ICM-42688-P IMU and BQ25895 micro-charger.' },
  { id: 'long-range-quad', category: 'DRONES', title: '7-inch long-range quad', subtitle: 'STM32F405 + Dual IMU + GPS + ELRS UART', mcu: 'STM32F405', accent: 'coral', prompt: 'A 7-inch long-range autonomous quadcopter controller with STM32F405RGT6 and ICM-42688-P.' },
  { id: 'wifi-led-strip', category: 'LIGHTING', title: 'Wi-Fi LED strip controller', subtitle: 'ESP32-C3 + 74AHCT125 Level Shift + WS2812B', mcu: 'ESP32-C3', accent: 'butter', prompt: 'A 5V Wi-Fi WS2812B LED strip controller based on ESP32-C3 and 74AHCT125 high-speed shifter.' },
  { id: 'edge-ai-vision', category: 'EMBEDDED AI', title: 'Edge AI vision carrier', subtitle: 'CM5 + Hailo-8L PCIe M.2 + Dual CSI + PoE', mcu: 'CM5 + Hailo-8L', accent: 'mint', prompt: 'An Edge AI vision carrier board with PCIe NPU rails, W5500 Ethernet, and CAN-FD telemetry.' },
  { id: 'robot-rover', category: 'ROBOTICS', title: 'Robot rover', subtitle: 'ESP32-S3 + Dual DRV8316C FOC + ToF + IMU', mcu: 'ESP32-S3', accent: 'coral', prompt: 'An autonomous indoor mobile robot rover with dual FOC brushless motor drivers and magnetic encoders.' },
  { id: 'din-rail-gateway', category: 'INDUSTRIAL', title: 'DIN-rail edge gateway', subtitle: 'ESP32-C3 + W5500 Ethernet + CAN-FD + RS485', mcu: 'ESP32-C3', accent: 'sky', prompt: 'A DIN-rail industrial IoT edge gateway with W5500 SPI Ethernet and TJA1051T/3 CAN FD transceiver.' },
  { id: 'lora-soil-probe', category: 'AGRICULTURE', title: 'LoRa soil probe', subtitle: 'STM32WLE5 Sub-GHz + Capacitive ADC + Solar', mcu: 'STM32WLE5', accent: 'mint', prompt: 'A solar-powered LoRaWAN soil moisture & temperature probe with SHT40 sensor.' },
  { id: '16s-bms', category: 'ENERGY', title: '16S BMS', subtitle: 'BQ76952 + STM32G0B1 + CAN-FD + INA228', mcu: 'STM32G0B1', accent: 'butter', prompt: 'A 48V 16S LiFePO4 battery management monitor using INA228 current monitor and CAN-FD.' },
  { id: 'solar-shutter', category: 'SMART HOME', title: 'Solar shutter controller', subtitle: 'ESP32-C3 + Motor Bridge + LiFePO4 Solar', mcu: 'ESP32-C3', accent: 'sky', prompt: 'A solar-charged smart window blind motor controller with ESP32-C3 and DRV8316C.' },
  { id: 'can-fleet-logger', category: 'AUTOMOTIVE', title: 'CAN FD fleet logger', subtitle: 'STM32G474 + TJA1051 CAN-FD + SD + GPS', mcu: 'STM32G474', accent: 'coral', prompt: 'An automotive CAN FD data logger built on STM32G431CB and TJA1051T/3 transceiver.' },
  { id: 'gps-pet-tracker', category: 'PET TECH', title: 'GPS pet tracker', subtitle: 'nRF9160 + GNSS + BQ25895 + IMU', mcu: 'nRF9160', accent: 'lavender', prompt: 'A compact collar-mounted GPS + accelerometer pet tracker with BQ25895 fast charger.' },
  { id: 'iolink-vibration', category: 'INDUSTRIAL IOT', title: 'IO-Link vibration sensor', subtitle: 'STM32 + ICM-42688-P FFT + Industrial Bus', mcu: 'STM32F405', accent: 'mint', prompt: 'A high-bandwidth FFT industrial vibration sensor node using STM32F405 and ICM-42688-P.' },
];

export const FALLBACK_BUILD_RESPONSE: GenerateBuildResponse = {
  blueprint: {
    id: 'co2-monitor',
    category: 'AIR QUALITY',
    title: 'CO₂ monitor',
    subtitle: 'ESP32-C3 + SCD41 + SHT40 + 0.96" OLED + USB-C Li-Ion',
    mcu: 'ESP32-C3FH4',
    board_env: 'esp32-c3-devkitm-1',
    accent: 'sky',
    prompt: HERO_EXAMPLE_PROMPTS[0].prompt,
    bom: [
      { ref: 'U1', slug: 'esp32-c3-supermini', part_number: 'ESP32-C3FH4', name: 'ESP32-C3 RISC-V Wi-Fi MCU', qty: 1, package: 'QFN-32', unit_cost_usd: 1.85 },
      { ref: 'U2', slug: 'scd41-co2-sensor', part_number: 'SCD41-D-R2', name: 'Sensirion SCD41 CO₂ Sensor', qty: 1, package: 'DFN-20', unit_cost_usd: 17.4 },
      { ref: 'U3', slug: 'sht40-temp-humidity', part_number: 'SHT40-AD1B', name: 'Sensirion SHT40 Temp/RH', qty: 1, package: 'DFN-4', unit_cost_usd: 1.65 },
      { ref: 'U4', slug: 'ssd1306-oled-128x64', part_number: 'SSD1306-0.96-I2C', name: '0.96" I2C OLED Display', qty: 1, package: 'Module-4P', unit_cost_usd: 2.9 },
      { ref: 'U5', slug: 'ap2112k-3v3-ldo', part_number: 'AP2112K-3.3TRG1', name: 'AP2112K-3.3 600mA LDO', qty: 1, package: 'SOT-23-5', unit_cost_usd: 0.24 },
      { ref: 'U6', slug: 'bq25895-charger', part_number: 'BQ25895RTWR', name: 'TI BQ25895 USB-C Charger', qty: 1, package: 'WQFN-24', unit_cost_usd: 3.1 },
      { ref: 'R1,R2', part_number: 'RC0603FR-074K7L', name: '4.7 kOhm 1% I2C Pull-Up', qty: 2, package: '0603', unit_cost_usd: 0.02 },
    ],
    pins: { SDA: 'GPIO6', SCL: 'GPIO7', USB_DM: 'GPIO18', USB_DP: 'GPIO19', LED_STATUS: 'GPIO8' },
    nets: [
      { name: '3V3', voltage: '3.3V', nodes: ['U5.VOUT', 'U1.3V3', 'U2.VDD', 'U3.VDD', 'U4.VCC', 'R1.1', 'R2.1'] },
      { name: 'VBUS', voltage: '5.0V', nodes: ['J1.VBUS', 'U6.VBUS'] },
      { name: 'I2C_SDA', voltage: '3.3V', nodes: ['U1.GPIO6', 'U2.SDA (0x62)', 'U3.SDA (0x44)', 'U4.SDA (0x3C)', 'R1.2'] },
      { name: 'I2C_SCL', voltage: '3.3V', nodes: ['U1.GPIO7', 'U2.SCL', 'U3.SCL', 'U4.SCL', 'R2.2'] },
      { name: 'GND', voltage: '0.0V', nodes: ['J1.GND', 'U1.GND', 'U2.GND', 'U3.GND', 'U4.GND', 'U5.GND', 'U6.GND'] },
    ],
    pcb: { width_mm: 64, height_mm: 42, layers: 2, thickness_mm: 1.6, trace_min_mm: 0.2, drc_errors: 0, finish: 'ENIG Lead-Free' },
    enclosure: { style: 'Vented Desk Monitor', width_mm: 70, depth_mm: 48, height_mm: 24, wall_mm: 2.0, cutouts: ['USB-C Rear Slot', 'OLED Top Bezel (27x19mm)', 'Side Acoustic Airflow Grill'] },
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
      '[00:00.120] I2C scan OK: 0x3C (SSD1306), 0x44 (SHT40), 0x62 (SCD41)',
      '[00:00.625] SCD41 periodic measurement started (offset 3.2C)',
      '[00:05.630] [TELEM] CO2=421 ppm | SHT40=23.40 C / 45.8 %RH | VBAT=4.12V',
      '[00:10.640] [TELEM] CO2=424 ppm | SHT40=23.42 C / 45.7 %RH | VBAT=4.12V',
    ],
  },
  analyses: [
    {
      id: 'heat',
      index: '01',
      title: 'Heat',
      status: 'PASS',
      metric: 'AP2112K-3.3TRG1 (U_REG) 57.1°C vs 125°C max',
      detail: 'Steady-state dissipation 0.169W at 25°C ambient leaves 67.9°C thermal headroom.',
      passed: true,
    },
    {
      id: 'current',
      index: '02',
      title: 'Current',
      status: 'PASS',
      metric: '76 mA typ / 568 mA peak vs 600 mA limit',
      detail: 'Transient bursts reach 94.7% of 600 mA regulator ceiling; 10 uF local bulk decoupling keeps droop < 80 mV.',
      passed: true,
    },
    {
      id: 'supply',
      index: '03',
      title: 'Supply',
      status: 'PASS',
      metric: '5.0V VBUS -> 3.3V Core Rail',
      detail: 'All digital peripherals share verified 3.3V CMOS domain with zero level conflicts.',
      passed: true,
    },
    {
      id: 'tolerance',
      index: '04',
      title: 'Tolerance',
      status: 'PASS',
      metric: '±1.5% VOUT | ≥ 3.10V worst-case',
      detail: 'Worst-case 1% feedback resistor + LDO load regulation stays safely above MCU brownout threshold across 0–60°C.',
      passed: true,
    },
    {
      id: 'warnings',
      index: '05',
      title: 'Warnings',
      status: 'PASS',
      metric: '3 ERC design advisories',
      detail: 'Verify 4.7 kOhm pull-ups once per I2C segment, isolate SCD41 thermally, and populate 5.1k CC1/CC2 on USB-C.',
      items: [
        'Verify 4.7 kOhm pull-up resistors are populated once per I2C bus segment to 3.3V.',
        'Keep SCD41 >= 15 mm from AP2112K/ESP32 RF shield or apply firmware thermal offset.',
        'Populate separate 5.1 kOhm CC1 and CC2 resistors on USB-C receptacle.',
      ],
      passed: true,
    },
  ],
  firmware_audit: {
    compile_ready: true,
    errors: [],
    warnings: [],
    passed_checks: [
      'Verified entry-point structure (setup/loop).',
      'Balanced C++ scope delimiters ({ / }).',
      'Explicit Wire.begin(SDA, SCL) pin binding verified for ESP32.',
      'SCD41 official SensirionI2CScd4x library matched.',
      'SSD1306 framebuffer library verified.',
      'All key schematic pin numbers matched in firmware constants.',
    ],
    score: 100,
  },
  rag_context: [
    '[ESP32-C3FH4] ESP32-C3 Wi-Fi & BLE 5 MCU | I2C GPIO6/GPIO7 | USB-CDC GPIO18/19 | 3.3V CMOS',
    '[SCD41-D-R2] Sensirion SCD41 CO2 Sensor | I2C 0x62 | 2.4-5.5V | 205mA peak | SensirionI2CScd4x.h',
    '[SHT40-AD1B] Sensirion SHT40 Temp/RH | I2C 0x44 | 1.08-3.6V | SensirionI2CSht4x.h',
    '[SSD1306-0.96-I2C] 0.96" OLED 128x64 | I2C 0x3C | Adafruit_SSD1306.h',
  ],
  slm_meta: {
    provider: 'grounded-local-blueprint',
    model: 'meta/llama-3.1-8b-instruct',
    live_inference: false,
    rag_chunks_used: 4,
  },
};

export const FALLBACK_COMPONENTS: ComponentDetail[] = [
  {
    slug: 'scd41-co2-sensor',
    part_number: 'SCD41-D-R2',
    name: 'Sensirion SCD41 CO₂ Sensor',
    manufacturer: 'Sensirion',
    category: 'sensors',
    accent: 'mint',
    short_summary:
      'True photoacoustic NDIR CO₂ sensor (400–5000 ppm) with integrated SHT4x-class temperature & humidity compensation over I2C address 0x62.',
    interface: 'I2C (up to 400 kHz)',
    i2c_address: '0x62',
    voltage_range: '2.4V – 5.5V',
    supply_v: 3.3,
    logic_v: 3.3,
    current_typ_ma: 18,
    current_peak_ma: 205,
    theta_ja_c_per_w: 65,
    max_junction_c: 70,
    package: 'DFN-20 (10.1 x 10.1 x 6.5 mm)',
    library_name: 'sensirion/Sensirion I2C SCD4x@^0.4.0',
    library_include: '#include <SensirionI2CScd4x.h>',
    pinout: [
      { pin: 'VDD / VDDH', function: '2.4V–5.5V Sensor & IR Emitter Supply', type: 'Power' },
      { pin: 'GND', function: 'Common Ground Reference', type: 'Ground' },
      { pin: 'SDA', function: 'I2C Bidirectional Data (0x62)', type: 'I2C Data' },
      { pin: 'SCL', function: 'I2C Clock Input (pull-up required)', type: 'I2C Clock' },
    ],
    wiring: {
      'ESP32 DevKit V1': [
        { signal: 'VDD', target: '3V3 (ensure LDO supplies >= 250 mA peak)' },
        { signal: 'GND', target: 'GND' },
        { signal: 'SDA', target: 'GPIO6 (or GPIO21) with 4.7k pull-up' },
        { signal: 'SCL', target: 'GPIO7 (or GPIO22) with 4.7k pull-up' },
      ],
      'Arduino Uno': [
        { signal: 'VDD', target: '5V or 3.3V (add 10 uF bulk cap right at VDDH)' },
        { signal: 'GND', target: 'GND' },
        { signal: 'SDA / SCL', target: 'A4 / A5' },
      ],
      'Raspberry Pi Pico': [
        { signal: 'VDD / GND', target: '3V3(OUT) / GND' },
        { signal: 'SDA / SCL', target: 'GP4 / GP5 (I2C0)' },
      ],
    },
    code_snippets: {
      'ESP32 DevKit V1': `#include <Arduino.h>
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
      'Arduino Uno': `#include <Wire.h>
#include <SensirionI2CScd4x.h>
SensirionI2CScd4x scd4x;
void setup() { Serial.begin(115200); Wire.begin(); scd4x.begin(Wire); scd4x.startPeriodicMeasurement(); }
void loop() { delay(5000); }`,
      'Raspberry Pi Pico': `#include <Wire.h>
#include <SensirionI2CScd4x.h>
SensirionI2CScd4x scd4x;
void setup() { Serial.begin(115200); Wire.setSDA(4); Wire.setSCL(5); Wire.begin(); scd4x.begin(Wire); scd4x.startPeriodicMeasurement(); }
void loop() { delay(5000); }`,
    },
    rules_do: [
      'Place 100 nF + 10 uF ceramic decoupling right next to VDD/VDDH to handle 205 mA IR LED pulses.',
      'Call stopPeriodicMeasurement() and wait 500 ms before issuing startPeriodicMeasurement().',
      'Keep SCD41 thermally isolated from MCU/charger heat sources or set setTemperatureOffset().',
    ],
    rules_dont: [
      'Never query measurements faster than 5 seconds without polling getDataReadyFlag().',
      'Never route high-current traces under the acoustic port or cover the dust filter.',
    ],
    specs: [
      { label: 'Range', value: '400 – 5000 ppm', cite: 'Sensirion SCD4x Datasheet v1.4' },
      { label: 'Accuracy', value: '±(40 ppm + 5% MV)', cite: 'Table 1 Spec' },
      { label: 'Peak Current', value: '205 mA @ 3.3V IR pulse', cite: 'Electrical Spec' },
      { label: 'I2C Address', value: '0x62 (fixed)', cite: 'Sec. 3' },
    ],
    common_mistakes: [
      {
        title: 'Forgotten stopPeriodicMeasurement() on reboot',
        detail: 'Commands return NACK if periodic measurement stays active after MCU soft reset; stop and delay 500 ms in setup().',
      },
      {
        title: 'Self-heating skewed temperature readings',
        detail: 'Mounting SCD41 close to an LDO or ESP32 RF shield elevates internal temp by 3–6°C.',
      },
    ],
    faqs: [
      { q: 'Is 0x62 configurable on SCD41?', a: 'No, SCD41 uses a fixed 7-bit I2C address 0x62.' },
      { q: 'Why does first reading fail immediately?', a: 'Periodic measurement updates once every 5s; check getDataReadyFlag() first.' },
    ],
    related_slugs: ['esp32-c3-supermini', 'sht40-temp-humidity', 'ssd1306-oled-128x64'],
  },
];

export const COMPONENT_CATEGORIES = [
  { id: 'microcontrollers', name: 'Microcontrollers', description: 'Wi-Fi/BLE SoCs, dual-core MCUs, and motor-control processors.' },
  { id: 'sensors', name: 'Sensors', description: 'CO₂, temp/RH, IMUs, power monitors, and rotary encoders.' },
  { id: 'displays', name: 'Displays', description: 'I2C OLEDs and high-speed SPI IPS TFT panels.' },
  { id: 'actuators-motors', name: 'Actuators & Motors', description: 'Integrated 3-phase FOC motor drivers.' },
  { id: 'power', name: 'Power', description: 'USB-PD buck-boost converters, Li-Ion chargers, and low-noise LDOs.' },
  { id: 'communication', name: 'Communication', description: 'Hardwired W5500 Ethernet and CAN-FD transceivers.' },
  { id: 'leds-addressable', name: 'LEDs & Addressable', description: 'Single-wire RGB LEDs with verified logic translation.' },
  { id: 'input', name: 'Input', description: 'Quadrature encoders and tactile user controls.' },
  { id: 'passives-discretes', name: 'Passives & Discretes', description: 'Load switches, MOSFETs, and pull-up networks.' },
];
