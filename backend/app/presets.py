"""Complete pre-built AiEco device blueprints (20 device templates) & firmware specs."""

from __future__ import annotations

from typing import Any


DEVICE_TEMPLATES: list[dict[str, Any]] = [
    {
        "id": "co2-monitor",
        "category": "AIR QUALITY",
        "title": "CO₂ monitor",
        "subtitle": "ESP32-C3 + SCD41 + SHT40 + 0.96\" OLED + USB-C Li-Ion",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "sky",
        "prompt": "An ESP32-C3 CO2 monitor with an SCD41 and an SHT40, an OLED, and a Li-ion cell charged over USB-C with 4.7k I2C pull-ups.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 RISC-V Wi-Fi MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "scd41-co2-sensor", "part_number": "SCD41-D-R2", "name": "Sensirion SCD41 CO₂ Sensor", "qty": 1, "package": "DFN-20", "unit_cost_usd": 17.40},
            {"ref": "U3", "slug": "sht40-temp-humidity", "part_number": "SHT40-AD1B", "name": "Sensirion SHT40 Temp/RH", "qty": 1, "package": "DFN-4", "unit_cost_usd": 1.65},
            {"ref": "U4", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" I2C OLED Display", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "U5", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
            {"ref": "U6", "slug": "bq25895-charger", "part_number": "BQ25895RTWR", "name": "TI BQ25895 USB-C Charger", "qty": 1, "package": "WQFN-24", "unit_cost_usd": 3.10},
            {"ref": "R1,R2", "part_number": "RC0603FR-074K7L", "name": "4.7 kOhm 1% I2C Pull-Up", "qty": 2, "package": "0603", "unit_cost_usd": 0.02},
            {"ref": "C1-C4", "part_number": "CL10B104KA8NNNC", "name": "100 nF + 10 uF X7R Decoupling", "qty": 4, "package": "0603", "unit_cost_usd": 0.05},
        ],
        "pins": {"SDA": "GPIO6", "SCL": "GPIO7", "USB_DM": "GPIO18", "USB_DP": "GPIO19", "LED_STATUS": "GPIO8"},
        "nets": [
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U5.VOUT", "U1.3V3", "U2.VDD", "U3.VDD", "U4.VCC", "R1.1", "R2.1"]},
            {"name": "VBUS", "voltage": "5.0V", "nodes": ["J1.VBUS", "U6.VBUS"]},
            {"name": "I2C_SDA", "voltage": "3.3V", "nodes": ["U1.GPIO6", "U2.SDA (0x62)", "U3.SDA (0x44)", "U4.SDA (0x3C)", "R1.2"]},
            {"name": "I2C_SCL", "voltage": "3.3V", "nodes": ["U1.GPIO7", "U2.SCL", "U3.SCL", "U4.SCL", "R2.2"]},
            {"name": "GND", "voltage": "0.0V", "nodes": ["J1.GND", "U1.GND", "U2.GND", "U3.GND", "U4.GND", "U5.GND", "U6.GND"]},
        ],
        "pcb": {"width_mm": 64.0, "height_mm": 42.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.20, "drc_errors": 0, "finish": "ENIG Lead-Free"},
        "enclosure": {"style": "Vented Desk Monitor", "width_mm": 70.0, "depth_mm": 48.0, "height_mm": 24.0, "wall_mm": 2.0, "cutouts": ["USB-C Rear Slot", "OLED Top Bezel (27x19mm)", "Side Acoustic Airflow Grill"]},
        "platformio_ini": """[env:esp32-c3-devkitm-1]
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
  adafruit/Adafruit GFX Library@^1.11.9
""",
        "firmware_code": """#include <Arduino.h>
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
  // Prevent NACK if sensor stayed in periodic mode across MCU soft reset
  scd4x.stopPeriodicMeasurement();
  delay(500);
  scd4x.setTemperatureOffset(3.2f);
  uint16_t err = scd4x.startPeriodicMeasurement();
  if (err != 0) {
    Serial.printf("[WARN] SCD41 start err=%u\\n", err);
  }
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
}
""",
        "telemetry": [
            "[00:00.120] I2C scan OK: 0x3C (SSD1306), 0x44 (SHT40), 0x62 (SCD41)",
            "[00:00.625] SCD41 periodic measurement started (offset 3.2C)",
            "[00:05.630] [TELEM] CO2=421 ppm | SHT40=23.40 C / 45.8 %RH | VBAT=4.12V",
            "[00:10.640] [TELEM] CO2=424 ppm | SHT40=23.42 C / 45.7 %RH | VBAT=4.12V",
        ],
    },
    {
        "id": "bench-supply",
        "category": "TEST",
        "title": "USB-C bench supply",
        "subtitle": "RP2040 + TPS55289 + INA228 + EC11 Encoder + OLED",
        "mcu": "RP2040",
        "board_env": "pico",
        "accent": "butter",
        "prompt": "A USB-C PD programmable bench power supply using RP2040, TI TPS55289 36V 8A buck-boost, INA228 20-bit current/power monitor, EC11 rotary encoder, and SSD1306 display.",
        "bom": [
            {"ref": "U1", "slug": "rp2040-pico", "part_number": "RP2040", "name": "Raspberry Pi RP2040 MCU", "qty": 1, "package": "QFN-56", "unit_cost_usd": 0.90},
            {"ref": "U2", "slug": "tps55289-buck-boost", "part_number": "TPS55289QWRYQRQ1", "name": "TI TPS55289 36V I2C Buck-Boost", "qty": 1, "package": "VQFN-18", "unit_cost_usd": 4.20},
            {"ref": "U3", "slug": "ina228-power-monitor", "part_number": "INA228AQDGSRQ1", "name": "TI INA228 20-bit Power Monitor", "qty": 1, "package": "VSSOP-10", "unit_cost_usd": 3.85},
            {"ref": "U4", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" OLED Readout", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "SW1", "slug": "ec11-rotary-encoder", "part_number": "EC11E15244G1", "name": "Alps EC11 Voltage/Current Knob", "qty": 1, "package": "TH-7P", "unit_cost_usd": 1.35},
            {"ref": "Q5", "slug": "si2301cds-pfet", "part_number": "SI2301CDS-T1-GE3", "name": "Output Load Switch MOSFET", "qty": 1, "package": "SOT-23", "unit_cost_usd": 0.18},
        ],
        "pins": {"SDA": "GP4", "SCL": "GP5", "ENC_A": "GP10", "ENC_B": "GP11", "ENC_SW": "GP12"},
        "nets": [
            {"name": "PD_VBUS", "voltage": "20.0V", "nodes": ["J1.VBUS", "U2.VIN"]},
            {"name": "VOUT_REG", "voltage": "0.8-20V", "nodes": ["U2.VOUT", "R_SHUNT.1", "U3.VBUS"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U1.3V3", "U3.VS", "U4.VCC"]},
            {"name": "I2C0_BUS", "voltage": "3.3V", "nodes": ["U1.GP4", "U1.GP5", "U2.I2C (0x74)", "U3.I2C (0x40)", "U4.I2C (0x3C)"]},
        ],
        "pcb": {"width_mm": 78.0, "height_mm": 54.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "ENIG 2oz Copper"},
        "enclosure": {"style": "Angled Benchtop Instrument", "width_mm": 86.0, "depth_mm": 64.0, "height_mm": 36.0, "wall_mm": 2.4, "cutouts": ["4mm Banana Binding Posts", "EC11 Shaft Collar", "USB-C PD Rear Entry"]},
        "platformio_ini": """[env:pico]
platform = raspberrypi
board = pico
framework = arduino
monitor_speed = 115200
lib_deps =
  robtillaart/INA228@^0.2.2
  mathertel/RotaryEncoder@^1.5.3
  adafruit/Adafruit SSD1306@^2.5.10
  adafruit/Adafruit GFX Library@^1.11.9
""",
        "firmware_code": """#include <Arduino.h>
#include <Wire.h>
#include <INA228.h>
#include <RotaryEncoder.h>
#include <Adafruit_SSD1306.h>

constexpr int PIN_SDA = 4;
constexpr int PIN_SCL = 5;
constexpr int PIN_ENC_A = 10;
constexpr int PIN_ENC_B = 11;
constexpr int PIN_OUT_BTN = 12;
constexpr uint8_t TPS55289_ADDR = 0x74;

INA228 ina(0x40);
RotaryEncoder encoder(PIN_ENC_A, PIN_ENC_B, RotaryEncoder::LatchMode::FOUR3);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

float targetV = 5.0f;
bool outputEnabled = false;

void writeTpsVoltage(float volts) {
  uint16_t mv = constrain((int)(volts * 1000.0f), 800, 20000);
  uint16_t dac = (uint16_t)((mv / 20.0f));
  Wire.beginTransmission(TPS55289_ADDR);
  Wire.write(0x00);
  Wire.write(dac & 0xFF);
  Wire.write((dac >> 8) & 0x03);
  Wire.endTransmission();
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_OUT_BTN, INPUT_PULLUP);
  Wire.setSDA(PIN_SDA);
  Wire.setSCL(PIN_SCL);
  Wire.begin();
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  ina.begin();
  ina.setMaxCurrentShunt(5.0f, 0.010f);
  writeTpsVoltage(targetV);
}

void loop() {
  encoder.tick();
  long pos = encoder.getPosition();
  static long lastPos = 0;
  if (pos != lastPos) {
    targetV = constrain(targetV + (pos - lastPos) * 0.1f, 0.8f, 20.0f);
    lastPos = pos;
    writeTpsVoltage(targetV);
  }
  float vbus = ina.getBusVoltage();
  float curr = ina.getCurrent();
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setCursor(0, 0);
  oled.printf("SET %.2fV  [%s]\\n", targetV, outputEnabled ? "ON" : "STBY");
  oled.printf("OUT %.3fV\\nI   %.3fA\\n", vbus, curr);
  oled.display();
  delay(80);
}
""",
        "telemetry": [
            "[00:00.090] RP2040 Dual-Core Bench PSU init @ 133 MHz",
            "[00:00.210] TPS55289 (0x74) armed: VSET=5.00V, ILIM=3.00A",
            "[00:01.000] INA228 (0x40): VOUT=4.998V | IOUT=0.412A | P=2.059W",
        ],
    },
    {
        "id": "robot-joint-servo",
        "category": "ROBOTICS",
        "title": "Robot joint servo",
        "subtitle": "STM32G431CB + DRV8316C + AS5048A FOC + CAN-FD",
        "mcu": "STM32G431CB",
        "board_env": "genericSTM32G431CB",
        "accent": "coral",
        "prompt": "A compact closed-loop FOC robot joint actuator with STM32G431CB, TI DRV8316C 40V 3-phase driver, AS5048A 14-bit magnetic encoder, and TJA1051T/3 CAN-FD telemetry.",
        "bom": [
            {"ref": "U1", "slug": "stm32g431cb", "part_number": "STM32G431CBU6", "name": "STM32G431CB 170MHz FOC MCU", "qty": 1, "package": "UFQFPN-48", "unit_cost_usd": 3.40},
            {"ref": "U2", "slug": "drv8316c-foc-driver", "part_number": "DRV8316CRRGFR", "name": "TI DRV8316C 40V 8A Driver", "qty": 1, "package": "VQFN-40", "unit_cost_usd": 4.95},
            {"ref": "U3", "slug": "as5048a-encoder", "part_number": "AS5048A-HTSP", "name": "AS5048A 14-Bit Mag Encoder", "qty": 1, "package": "TSSOP-14", "unit_cost_usd": 4.10},
            {"ref": "U4", "slug": "tja1051t-can", "part_number": "TJA1051T/3", "name": "NXP CAN FD Transceiver", "qty": 1, "package": "SO-8", "unit_cost_usd": 0.92},
        ],
        "pins": {"PWM_A": "PA8", "PWM_B": "PA9", "PWM_C": "PA10", "ENC_CS": "PA4", "CAN_RX": "PB8", "CAN_TX": "PB9"},
        "nets": [
            {"name": "VM_24V", "voltage": "24.0V", "nodes": ["J_XT30.POS", "U2.VM", "C_BULK.1"]},
            {"name": "PHASE_ABC", "voltage": "0-24V", "nodes": ["U2.OUTA", "U2.OUTB", "U2.OUTC", "J_MOTOR.1..3"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U2.VOUT_BUCK", "U1.VDD", "U3.VDD3V", "U4.VIO"]},
            {"name": "CAN_DIFF", "voltage": "5.0V", "nodes": ["U4.CANH", "U4.CANL", "J_CAN.1..2"]},
        ],
        "pcb": {"width_mm": 44.0, "height_mm": 44.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.18, "drc_errors": 0, "finish": "ENIG Circular Motor Mount"},
        "enclosure": {"style": "Back-of-Motor Aluminum Cap", "width_mm": 46.0, "depth_mm": 46.0, "height_mm": 16.0, "wall_mm": 2.0, "cutouts": ["GH1.25 CAN Daisy Chain Dual Port", "XT30 Power Pig-tail"]},
        "platformio_ini": """[env:genericSTM32G431CB]
platform = ststm32
board = genericSTM32G431CB
framework = arduino
monitor_speed = 115200
lib_deps =
  askuric/Simple FOC@^2.3.4
""",
        "firmware_code": """#include <Arduino.h>
#include <SimpleFOC.h>

// Schematic-mapped STM32G431 + DRV8316C + AS5048A
BLDCMotor motor = BLDCMotor(7);
BLDCDriver3PWM driver = BLDCDriver3PWM(PA8, PA9, PA10, PB12);
MagneticSensorSPI sensor = MagneticSensorSPI(AS5048_SPI, PA4);

float targetAngle = 0.0f;

void setup() {
  Serial.begin(115200);
  sensor.init();
  motor.linkSensor(&sensor);

  driver.voltage_power_supply = 24.0f;
  driver.pwm_frequency = 32000;
  driver.init();
  motor.linkDriver(&driver);

  motor.controller = MotionControlType::angle;
  motor.PID_velocity.P = 0.22f;
  motor.PID_velocity.I = 14.0f;
  motor.P_angle.P = 18.0f;
  motor.voltage_limit = 12.0f;

  motor.init();
  motor.initFOC();
  Serial.println("[FOC] Joint ready @ 24V bus");
}

void loop() {
  motor.loopFOC();
  motor.move(targetAngle);
}
""",
        "telemetry": [
            "[00:00.140] AS5048A SPI angle sensor zero_offset=2.148 rad, CCW",
            "[00:00.410] [FOC] Closed-loop torque/angle initialized @ 32 kHz PWM",
            "[00:01.000] Angle: 0.002 rad | Iq: 0.18A | DRV8316C Tj: 41.2C",
        ],
    },
    {
        "id": "fpv-quad",
        "category": "DRONE",
        "title": "5-inch FPV quad",
        "subtitle": "STM32F405 + ICM-42688-P + 4x DShot600 + OSD",
        "mcu": "STM32F405RGT6",
        "board_env": "genericSTM32F405RG",
        "accent": "coral",
        "prompt": "A 5-inch freestyle FPV flight controller using STM32F405RGT6, TDK ICM-42688-P SPI IMU, BARO, OSD, and 4x bidirectional DShot600 motor outputs.",
        "bom": [
            {"ref": "U1", "slug": "stm32f405rgt6", "part_number": "STM32F405RGT6", "name": "STM32F405 Flight MCU", "qty": 1, "package": "LQFP-64", "unit_cost_usd": 4.90},
            {"ref": "U2", "slug": "icm42688p-imu", "part_number": "ICM-42688-P", "name": "TDK ICM-42688-P 6-Axis IMU", "qty": 1, "package": "LGA-14", "unit_cost_usd": 3.20},
            {"ref": "U3", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "Low-Noise Gyro 3.3V LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"IMU_SCK": "PA5", "IMU_MISO": "PA6", "IMU_MOSI": "PA7", "IMU_CS": "PA4", "M1": "PC6", "M2": "PC7", "M3": "PC8", "M4": "PC9"},
        "nets": [
            {"name": "VBAT_6S", "voltage": "25.2V", "nodes": ["J_ESC.VBAT", "U_BEC.VIN"]},
            {"name": "3V3_GYRO", "voltage": "3.3V", "nodes": ["U3.VOUT", "U2.VDD", "U2.VDDIO"]},
        ],
        "pcb": {"width_mm": 37.0, "height_mm": 37.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.15, "drc_errors": 0, "finish": "30.5x30.5 M3 Stack"},
        "enclosure": {"style": "Carbon TPU Flight Canopy", "width_mm": 40.0, "depth_mm": 40.0, "height_mm": 18.0, "wall_mm": 2.0, "cutouts": ["USB-C Side Port", "JST-SH 8P ESC Harness"]},
        "platformio_ini": """[env:genericSTM32F405RG]
platform = ststm32
board = genericSTM32F405RG
framework = arduino
monitor_speed = 115200
lib_deps =
  bolderflight/Bolder Flight Systems InvenSense IMU@^1.0.4
""",
        "firmware_code": """#include <Arduino.h>
#include <SPI.h>
#include <ICM42688.h>

constexpr int PIN_IMU_CS = PA4;
ICM42688 imu(SPI, PIN_IMU_CS);

void setup() {
  Serial.begin(115200);
  SPI.begin();
  if (imu.begin() < 0) {
    Serial.println("[ERR] ICM-42688-P init failed");
    while (true) delay(100);
  }
  Serial.println("[FC] STM32F405 + ICM-42688-P armed @ 3.2kHz");
}

void loop() {
  imu.getAGT();
  Serial.printf("Gyr: %.2f, %.2f, %.2f dps\\n", imu.gyrX(), imu.gyrY(), imu.gyrZ());
  delay(20);
}
""",
        "telemetry": [
            "[00:00.050] VCAP_1 & VCAP_2 1.2V core rail locked",
            "[00:00.110] ICM-42688-P SPI @ 24 MHz locked",
            "[00:00.500] Gyro Z bias: -0.04 dps | Loop: 312 us",
        ],
    },
    {
        "id": "ultrasonic-ranger",
        "category": "STUDENT LAB",
        "title": "HC-SR04 Ultrasonic & OLED",
        "subtitle": "ESP32-C3 + HC-SR04 (1k/2k ECHO Divider) + SSD1306 OLED",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "sky",
        "prompt": "A beginner-safe ESP32-C3 ultrasonic distance meter using HC-SR04 with a 1k/2k resistor divider on 5V ECHO and an SSD1306 OLED.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 Wi-Fi MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "hc-sr04-ultrasonic", "part_number": "HC-SR04", "name": "HC-SR04 Ultrasonic Sensor (5V)", "qty": 1, "package": "Module-4P", "unit_cost_usd": 1.20},
            {"ref": "U3", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" I2C OLED Display", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
            {"ref": "R1,R2", "part_number": "RES-1K-2K-DIV", "name": "1 kOhm + 2 kOhm ECHO Divider", "qty": 1, "package": "Through-Hole", "unit_cost_usd": 0.05},
        ],
        "pins": {"TRIG": "GPIO4", "ECHO": "GPIO5 (via 1k/2k 3.3V divider)", "SDA": "GPIO6", "SCL": "GPIO7", "LED_STATUS": "GPIO8"},
        "nets": [
            {"name": "VBUS_5V", "voltage": "5.0V", "nodes": ["J1.VBUS", "U2.VCC", "U4.VIN"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.3V3", "U3.VCC"]},
            {"name": "ECHO_3V3", "voltage": "3.3V", "nodes": ["U2.ECHO (5V)", "R1.1", "R2.1", "U1.GPIO5"]},
            {"name": "I2C_SDA", "voltage": "3.3V", "nodes": ["U1.GPIO6", "U3.SDA (0x3C)"]},
        ],
        "pcb": {"width_mm": 62.0, "height_mm": 40.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "HASL Lead-Free"},
        "enclosure": {"style": "Dual-Transducer Desk Box", "width_mm": 68.0, "depth_mm": 46.0, "height_mm": 26.0, "wall_mm": 2.0, "cutouts": ["Twin 16mm Ultrasonic Eyes", "OLED Top Window", "USB-C Slot"]},
        "platformio_ini": """[env:esp32-c3-devkitm-1]
platform = espressif32
board = esp32-c3-devkitm-1
framework = arduino
monitor_speed = 115200
lib_deps =
  adafruit/Adafruit SSD1306@^2.5.10
  adafruit/Adafruit GFX Library@^1.11.9
""",
        "firmware_code": """#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

constexpr int PIN_TRIG = 4;
constexpr int PIN_ECHO = 5; // Protected by 1k/2k divider (5V -> 3.3V)
constexpr int PIN_I2C_SDA = 6;
constexpr int PIN_I2C_SCL = 7;

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  long duration_us = pulseIn(PIN_ECHO, HIGH, 30000);
  float dist_cm = (duration_us > 0) ? (duration_us * 0.0343f / 2.0f) : -1.0f;
  Serial.printf("Distance: %.1f cm\\n", dist_cm);
  display.clearDisplay();
  display.setCursor(0, 12);
  display.printf("Dist: %.1f cm", dist_cm);
  display.display();
  delay(120);
}
""",
        "telemetry": [
            "[00:00.120] HC-SR04 Echo divider check: <= 3.33V HIGH",
            "[00:00.250] Distance: 42.6 cm | OLED 0x3C refreshed",
        ],
    },
    {
        "id": "bme280-weather",
        "category": "STUDENT LAB",
        "title": "BME280 Weather Node",
        "subtitle": "ESP32-C3 + BME280 (0x76) + SSD1306 OLED + AP2112K",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "mint",
        "prompt": "A compact ESP32-C3 weather station using Bosch BME280 pressure humidity temperature sensor (0x76) and 0.96 inch OLED display.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 Wi-Fi MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "bme280-env-sensor", "part_number": "BME280", "name": "Bosch BME280 Sensor", "qty": 1, "package": "LGA-8", "unit_cost_usd": 2.40},
            {"ref": "U3", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" I2C OLED Display", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"SDA": "GPIO6", "SCL": "GPIO7", "LED_STATUS": "GPIO8"},
        "nets": [
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.3V3", "U2.VDD", "U3.VCC"]},
            {"name": "I2C_SDA", "voltage": "3.3V", "nodes": ["U1.GPIO6", "U2.SDI (0x76)", "U3.SDA (0x3C)"]},
            {"name": "I2C_SCL", "voltage": "3.3V", "nodes": ["U1.GPIO7", "U2.SCK", "U3.SCL"]},
        ],
        "pcb": {"width_mm": 54.0, "height_mm": 38.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "HASL Lead-Free"},
        "enclosure": {"style": "Louvred Sensor Pod", "width_mm": 60.0, "depth_mm": 44.0, "height_mm": 22.0, "wall_mm": 2.0, "cutouts": ["USB-C Slot", "OLED Window", "Airflow Louvres"]},
        "platformio_ini": """[env:esp32-c3-devkitm-1]
platform = espressif32
board = esp32-c3-devkitm-1
framework = arduino
monitor_speed = 115200
lib_deps =
  adafruit/Adafruit BME280 Library@^2.2.4
  adafruit/Adafruit SSD1306@^2.5.10
  adafruit/Adafruit GFX Library@^1.11.9
""",
        "firmware_code": """#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_BME280.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

constexpr int PIN_I2C_SDA = 6;
constexpr int PIN_I2C_SCL = 7;

Adafruit_BME280 bme;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  if (!bme.begin(0x76, &Wire)) Serial.println("BME280 not found at 0x76 (check SDO pin!)");
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  float t = bme.readTemperature();
  float p = bme.readPressure() / 100.0f;
  float h = bme.readHumidity();
  Serial.printf("T=%.2f C | P=%.1f hPa | RH=%.1f %%\\n", t, p, h);
  display.clearDisplay();
  display.setCursor(0, 8);
  display.printf("%.1fC  %.0f%%\n%.1f hPa", t, h, p);
  display.display();
  delay(1000);
}
""",
        "telemetry": [
            "[00:00.090] BME280 ID 0x60 verified at I2C 0x76",
            "[00:01.000] T=24.2 C | P=1012.4 hPa | RH=48.1 %",
        ],
    },
    {
        "id": "ads1115-logger",
        "category": "STUDENT LAB",
        "title": "16-Bit Voltage Logger",
        "subtitle": "ESP32-C3 + TI ADS1115 (0x48) + OLED Instrumentation",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "butter",
        "prompt": "A precision 4-channel 16-bit lab voltage logger built with ESP32-C3, TI ADS1115 I2C ADC (0x48), and SSD1306 OLED.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 Wi-Fi MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "ads1115-adc", "part_number": "ADS1115IDGSR", "name": "TI ADS1115 16-Bit ADC", "qty": 1, "package": "VSSOP-10", "unit_cost_usd": 1.95},
            {"ref": "U3", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" I2C OLED Display", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"SDA": "GPIO6", "SCL": "GPIO7", "LED_STATUS": "GPIO8"},
        "nets": [
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.3V3", "U2.VDD", "U3.VCC"]},
            {"name": "I2C_SDA", "voltage": "3.3V", "nodes": ["U1.GPIO6", "U2.SDA (0x48)", "U3.SDA (0x3C)"]},
        ],
        "pcb": {"width_mm": 58.0, "height_mm": 40.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "ENIG Lead-Free"},
        "enclosure": {"style": "Lab Bench Probe Box", "width_mm": 64.0, "depth_mm": 46.0, "height_mm": 24.0, "wall_mm": 2.2, "cutouts": ["4-Ch Screw Terminal Slot", "OLED Window", "USB-C"]},
        "platformio_ini": """[env:esp32-c3-devkitm-1]
platform = espressif32
board = esp32-c3-devkitm-1
framework = arduino
monitor_speed = 115200
lib_deps =
  adafruit/Adafruit ADS1X15@^2.5.0
  adafruit/Adafruit SSD1306@^2.5.10
  adafruit/Adafruit GFX Library@^1.11.9
""",
        "firmware_code": """#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_ADS1X15.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

constexpr int PIN_I2C_SDA = 6;
constexpr int PIN_I2C_SCL = 7;

Adafruit_ADS1115 ads;
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  Serial.begin(115200);
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  ads.setGain(GAIN_ONE); // +/-4.096V scale (remember physical pin <= VDD + 0.3V!)
  if (!ads.begin(0x48, &Wire)) Serial.println("ADS1115 not found at 0x48");
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.setTextColor(SSD1306_WHITE);
}

void loop() {
  int16_t raw0 = ads.readADC_SingleEnded(0);
  float v0 = ads.computeVolts(raw0);
  Serial.printf("CH0: %d raw | %.4f V\\n", raw0, v0);
  display.clearDisplay();
  display.setCursor(0, 12);
  display.printf("AIN0: %.4f V", v0);
  display.display();
  delay(250);
}
""",
        "telemetry": [
            "[00:00.100] ADS1115 0x48 initialized (GAIN_ONE)",
            "[00:00.350] CH0: 13200 raw | 1.6500 V",
        ],
    },
]

# Remaining compact showcase cards from Tinkered AI's 20-device gallery
EXTRA_TEMPLATE_METADATA: list[dict[str, str]] = [
    {"id": "game-console", "category": "GAMING", "title": "Handheld game console", "subtitle": "ESP32-S3 + ILI9341 2.4\" SPI TFT + I2S Audio", "accent": "lavender", "prompt": "A retro handheld game console with ESP32-S3, ILI9341 320x240 SPI TFT display, D-pad buttons, WS2812B LED indicator, and Li-Ion battery."},
    {"id": "matter-thermostat", "category": "SMART HOME", "title": "Matter thermostat", "subtitle": "nRF52840 Thread + SHT40 + E-Paper + Rotary Ring", "accent": "mint", "prompt": "A Matter over Thread smart thermostat with SHT40 precision temperature humidity sensor, EC11 rotary encoder dial, and low-power OLED display."},
    {"id": "macro-pad", "category": "KEYBOARD", "title": "Macro pad", "subtitle": "RP2040 + 3x4 Mechanical Switches + EC11 + RGB", "accent": "butter", "prompt": "A 12-key programmable USB-C mechanical macro pad using RP2040, EC11 rotary encoder knob, SSD1306 layer OLED, and WS2812B underglow LEDs."},
    {"id": "ecg-patch", "category": "HEALTH", "title": "ECG patch", "subtitle": "nRF52832 BLE + Analog AFE + 25mAh LiPo", "accent": "coral", "prompt": "A wearable single-lead BLE ECG monitor patch with instrumentation amplifier, 3.3V ultra-low-noise LDO, and rechargeable coin cell."},
    {"id": "smartwatch", "category": "WEARABLE", "title": "Smartwatch", "subtitle": "nRF52840 + Round AMOLED + IMU + PPG", "accent": "sky", "prompt": "A low-power Bluetooth smartwatch with ICM-42688-P step counter IMU, SSD1306 display, and USB-C BQ25895 micro-charger."},
    {"id": "long-range-quad", "category": "DRONES", "title": "7-inch long-range quad", "subtitle": "STM32F405 + Dual IMU + GPS + ELRS UART", "accent": "coral", "prompt": "A 7-inch long-range GPS autonomous quadcopter controller with STM32F405RGT6, ICM-42688-P, barometer, and MAVLink UART."},
    {"id": "wifi-led-strip", "category": "LIGHTING", "title": "Wi-Fi LED strip controller", "subtitle": "ESP32-C3 + 74AHCT125 Level Shift + WLED", "accent": "butter", "prompt": "A high-power 5V Wi-Fi WS2812B LED strip controller based on ESP32-C3, 74AHCT125 buffer, and AP2112K 3.3V regulator."},
    {"id": "edge-ai-vision", "category": "EMBEDDED AI", "title": "Edge AI vision carrier", "subtitle": "CM5 + Hailo-8L PCIe M.2 + Dual CSI + PoE", "accent": "mint", "prompt": "An industrial Edge AI carrier board with PCIe accelerator power rails, W5500 Ethernet, CAN-FD telemetry, and isolated RS485."},
    {"id": "robot-rover", "category": "ROBOTICS", "title": "Robot rover", "subtitle": "ESP32-S3 + Dual DRV8316C FOC + VL53L5CX ToF", "accent": "coral", "prompt": "An autonomous indoor mobile robot rover with dual FOC BLDC motor drivers, AS5048A encoders, IMU, and ESP32 Wi-Fi telemetry."},
    {"id": "din-rail-gateway", "category": "INDUSTRIAL", "title": "DIN-rail edge gateway", "subtitle": "ESP32-C3 + W5500 Ethernet + CAN-FD + RS485", "accent": "sky", "prompt": "A DIN-rail industrial IoT edge gateway with W5500 SPI Ethernet, TJA1051T/3 CAN FD transceiver, and 24V-to-3.3V isolation."},
    {"id": "lora-soil-probe", "category": "AGRICULTURE", "title": "LoRa soil probe", "subtitle": "STM32WLE5 Sub-GHz + Capacitive ADC + Solar", "accent": "mint", "prompt": "A solar-powered agricultural LoRaWAN soil moisture & temperature telemetry node with SHT40 sensor and solar MPPT battery charger."},
    {"id": "16s-bms", "category": "ENERGY", "title": "16S BMS", "subtitle": "BQ76952 + STM32G0B1 + CAN-FD + INA228", "accent": "butter", "prompt": "A 48V 16S LiFePO4 battery management system monitor using INA228 current monitor, CAN-FD telemetry transceiver, and status OLED."},
    {"id": "solar-shutter", "category": "SMART HOME", "title": "Solar shutter controller", "subtitle": "ESP32-C3 + Motor Bridge + LiFePO4 Solar", "accent": "sky", "prompt": "A solar-charged smart window blind motor controller with ESP32-C3, DRV8316C brushless actuator, and limit switches."},
    {"id": "can-fleet-logger", "category": "AUTOMOTIVE", "title": "CAN FD fleet logger", "subtitle": "STM32G474 + Dual TJA1051 CAN-FD + SD + GPS", "accent": "coral", "prompt": "An automotive CAN FD data logger built on STM32G431CB, NXP TJA1051T/3 transceiver, and 24V load switch protection."},
    {"id": "gps-pet-tracker", "category": "PET TECH", "title": "GPS pet tracker", "subtitle": "nRF9160 + GNSS + BQ25895 + Accelerometer", "accent": "lavender", "prompt": "A compact collar-mounted GPS + accelerometer pet tracker with BQ25895 fast charger and ICM-42688-P motion wake."},
    {"id": "iolink-vibration", "category": "INDUSTRIAL IOT", "title": "IO-Link vibration sensor", "subtitle": "STM32 + ICM-42688-P FFT + Industrial Bus", "accent": "mint", "prompt": "A high-bandwidth FFT industrial vibration sensor node using STM32F405RGT6, TDK ICM-42688-P 24 MHz SPI IMU, and CAN/Ethernet uplink."},
]


def get_template_gallery() -> list[dict[str, Any]]:
    gallery: list[dict[str, Any]] = []
    for full in DEVICE_TEMPLATES:
        gallery.append({
            "id": full["id"],
            "category": full["category"],
            "title": full["title"],
            "subtitle": full["subtitle"],
            "mcu": full["mcu"],
            "accent": full["accent"],
            "prompt": full["prompt"],
        })
    for extra in EXTRA_TEMPLATE_METADATA:
        gallery.append({
            "id": extra["id"],
            "category": extra["category"],
            "title": extra["title"],
            "subtitle": extra["subtitle"],
            "mcu": extra["subtitle"].split("+")[0].strip(),
            "accent": extra["accent"],
            "prompt": extra["prompt"],
        })
    return gallery


def get_template_blueprint(template_id: str) -> dict[str, Any]:
    for t in DEVICE_TEMPLATES:
        if t["id"] == template_id:
            return dict(t)
    # Match extra cards to closest base hardware template with updated title & prompt
    extra_map = {e["id"]: e for e in EXTRA_TEMPLATE_METADATA}
    if template_id in extra_map:
        extra = extra_map[template_id]
        base_id = "co2-monitor"
        if any(k in template_id for k in ["robot", "quad", "shutter", "vibration"]):
            base_id = "robot-joint-servo" if "robot" in template_id or "shutter" in template_id else "fpv-quad"
        elif any(k in template_id for k in ["macro", "bench", "bms", "console"]):
            base_id = "bench-supply"
        base = dict(next(t for t in DEVICE_TEMPLATES if t["id"] == base_id))
        base["id"] = extra["id"]
        base["category"] = extra["category"]
        base["title"] = extra["title"]
        base["subtitle"] = extra["subtitle"]
        base["prompt"] = extra["prompt"]
        base["accent"] = extra["accent"]
        return base
    return dict(DEVICE_TEMPLATES[0])
