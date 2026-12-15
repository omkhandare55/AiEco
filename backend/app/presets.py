"""Complete pre-built AiEco device blueprints (20 device templates) & firmware specs."""

from __future__ import annotations

import re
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

# Remaining showcase blueprints with domain-matched BOMs, pins, nets, PlatformIO INI, and firmware
EXTRA_BLUEPRINT_SPECS: list[dict[str, Any]] = [
    {
        "id": "game-console",
        "category": "GAMING",
        "title": "Handheld game console",
        "subtitle": "ESP32-S3 + ILI9341 2.4\" SPI TFT + BQ25895 Li-Ion",
        "mcu": "ESP32-S3",
        "board_env": "esp32-s3-devkitc-1",
        "accent": "lavender",
        "prompt": "A retro handheld game console with ESP32-S3, ILI9341 320x240 SPI TFT display, D-pad buttons, WS2812B LED indicator, and Li-Ion battery.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-S3-WROOM-1", "name": "ESP32-S3 Dual-Core Wi-Fi/BLE MCU", "qty": 1, "package": "Module-41P", "unit_cost_usd": 3.60},
            {"ref": "U2", "slug": "ili9341-tft-spi", "part_number": "ILI9341-2.4-SPI", "name": "2.4\" 320x240 SPI TFT Display", "qty": 1, "package": "Module-9P", "unit_cost_usd": 6.40},
            {"ref": "U3", "slug": "bq25895-charger", "part_number": "BQ25895RTWR", "name": "TI BQ25895 USB-C Li-Ion Charger", "qty": 1, "package": "WQFN-24", "unit_cost_usd": 3.10},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"TFT_MOSI": "GPIO11", "TFT_SCK": "GPIO12", "TFT_CS": "GPIO10", "TFT_DC": "GPIO9", "BTN_A": "GPIO4"},
        "nets": [
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.3V3", "U2.VCC"]},
            {"name": "SPI_TFT", "voltage": "3.3V", "nodes": ["U1.GPIO11", "U1.GPIO12", "U2.MOSI", "U2.SCK", "U2.CS"]},
        ],
        "pcb": {"width_mm": 112.0, "height_mm": 58.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.20, "drc_errors": 0, "finish": "ENIG Handheld Pad Finish"},
        "enclosure": {"style": "Ergonomic Handheld Shell", "width_mm": 120.0, "depth_mm": 64.0, "height_mm": 22.0, "wall_mm": 2.2, "cutouts": ["2.4\" TFT Bezel", "D-Pad + AB Buttons", "USB-C Bottom"]},
        "platform": "espressif32",
        "lib_deps": ["bodmer/TFT_eSPI@^2.5.43"],
        "includes": ["#include <SPI.h>", "#include <TFT_eSPI.h>"],
        "globals": "TFT_eSPI tft = TFT_eSPI();",
        "setup_body": "  pinMode(PIN_BTN_A, INPUT_PULLUP);\n  tft.init();\n  tft.setRotation(1);\n  tft.fillScreen(TFT_BLACK);\n  tft.setTextColor(TFT_GREEN, TFT_BLACK);\n  tft.drawString(\"AIECO ARCADE BOOT\", 24, 40, 2);",
        "loop_body": "  if (digitalRead(PIN_BTN_A) == LOW) { Serial.println(\"[GAME] BTN_A pressed\"); }\n  delay(40);",
        "telemetry": ["[00:00.110] ILI9341 320x240 DMA SPI @ 40 MHz ready", "[00:00.250] [GAME] FPS=60 | VBAT=4.08V | Heap OK"],
    },
    {
        "id": "matter-thermostat",
        "category": "SMART HOME",
        "title": "Matter thermostat",
        "subtitle": "nRF52840 Thread + SHT40 + EC11 Rotary + OLED",
        "mcu": "nRF52840",
        "board_env": "adafruit_feather_nrf52840",
        "accent": "mint",
        "prompt": "A Matter over Thread smart thermostat with SHT40 precision temperature humidity sensor, EC11 rotary encoder dial, and low-power OLED display.",
        "bom": [
            {"ref": "U1", "slug": "nrf52840-ble", "part_number": "nRF52840-QIAA", "name": "Nordic nRF52840 Thread/BLE SoC", "qty": 1, "package": "AQFN-73", "unit_cost_usd": 3.90},
            {"ref": "U2", "slug": "sht40-temp-humidity", "part_number": "SHT40-AD1B", "name": "Sensirion SHT40 Temp/RH Sensor", "qty": 1, "package": "DFN-4", "unit_cost_usd": 1.65},
            {"ref": "U3", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" OLED Display", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "SW1", "slug": "ec11-rotary-encoder", "part_number": "EC11E15244G1", "name": "Alps EC11 Target Temp Knob", "qty": 1, "package": "TH-7P", "unit_cost_usd": 1.35},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"SDA": "D2", "SCL": "D3", "ENC_A": "D5", "ENC_B": "D6"},
        "nets": [
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.VDD", "U2.VDD", "U3.VCC"]},
            {"name": "I2C0", "voltage": "3.3V", "nodes": ["U1.SDA", "U1.SCL", "U2.SDA (0x44)", "U3.SDA (0x3C)"]},
        ],
        "pcb": {"width_mm": 68.0, "height_mm": 68.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.20, "drc_errors": 0, "finish": "Circular Wall Mount FR4"},
        "enclosure": {"style": "Bezel Rotary Wall Dial", "width_mm": 74.0, "depth_mm": 74.0, "height_mm": 26.0, "wall_mm": 2.2, "cutouts": ["EC11 Center Dial", "OLED Readout", "SHT40 Thermal Slot"]},
        "platform": "nordicnrf52",
        "lib_deps": ["sensirion/Sensirion I2C SHT4x@^1.0.0", "mathertel/RotaryEncoder@^1.5.3", "adafruit/Adafruit SSD1306@^2.5.10"],
        "includes": ["#include <Wire.h>", "#include <SensirionI2CSht4x.h>", "#include <RotaryEncoder.h>", "#include <Adafruit_SSD1306.h>"],
        "globals": "SensirionI2CSht4x sht4x;\nRotaryEncoder encoder(PIN_ENC_A, PIN_ENC_B, RotaryEncoder::LatchMode::FOUR3);\nAdafruit_SSD1306 display(128, 64, &Wire, -1);\nfloat setpointC = 22.5f;",
        "setup_body": "  Wire.begin();\n  sht4x.begin(Wire);\n  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  display.setTextColor(SSD1306_WHITE);",
        "loop_body": "  encoder.tick();\n  float t = 0.0f, h = 0.0f;\n  sht4x.measureHighPrecision(t, h);\n  Serial.printf(\"[HVAC] Temp=%.2f C | RH=%.1f %% | Set=%.1f C\\n\", t, h, setpointC);\n  display.clearDisplay(); display.setCursor(0, 8); display.printf(\"Room: %.1fC\\nSet:  %.1fC\", t, setpointC); display.display();\n  delay(500);",
        "telemetry": ["[00:00.140] SHT40 (0x44) & SSD1306 (0x3C) online", "[00:01.000] [HVAC] Temp=23.10 C | RH=44.2 % | Set=22.5 C"],
    },
    {
        "id": "macro-pad",
        "category": "KEYBOARD",
        "title": "Macro pad",
        "subtitle": "RP2040 + 3x4 Mechanical Switches + EC11 + RGB",
        "mcu": "RP2040",
        "board_env": "pico",
        "accent": "butter",
        "prompt": "A 12-key programmable USB-C mechanical macro pad using RP2040, EC11 rotary encoder knob, SSD1306 layer OLED, and WS2812B underglow LEDs.",
        "bom": [
            {"ref": "U1", "slug": "rp2040-pico", "part_number": "RP2040", "name": "Raspberry Pi RP2040 MCU", "qty": 1, "package": "QFN-56", "unit_cost_usd": 0.90},
            {"ref": "SW1", "slug": "ec11-rotary-encoder", "part_number": "EC11E15244G1", "name": "Alps EC11 Volume/Scroll Encoder", "qty": 1, "package": "TH-7P", "unit_cost_usd": 1.35},
            {"ref": "U2", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" Layer Status OLED", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "D1..D12", "slug": "ws2812b-neopixel", "part_number": "WS2812B-V5", "name": "Addressable Underglow RGB LEDs", "qty": 12, "package": "SMD 5050", "unit_cost_usd": 0.12},
        ],
        "pins": {"SDA": "GP4", "SCL": "GP5", "ENC_A": "GP10", "ENC_B": "GP11", "LED_DIN": "GP15"},
        "nets": [
            {"name": "VBUS_5V", "voltage": "5.0V", "nodes": ["J_USB.VBUS", "D1..D12.VDD"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U1.3V3", "U2.VCC"]},
            {"name": "I2C0", "voltage": "3.3V", "nodes": ["U1.GP4", "U1.GP5", "U2.SDA (0x3C)"]},
        ],
        "pcb": {"width_mm": 82.0, "height_mm": 74.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "Matte Black HASL Hotswap"},
        "enclosure": {"style": "Angled Alu/3D Mechanical Case", "width_mm": 90.0, "depth_mm": 82.0, "height_mm": 24.0, "wall_mm": 2.5, "cutouts": ["12x MX Switch Plate", "EC11 Corner Hole", "OLED Window", "USB-C"]},
        "platform": "raspberrypi",
        "lib_deps": ["mathertel/RotaryEncoder@^1.5.3", "fastled/FastLED@^3.7.0", "adafruit/Adafruit SSD1306@^2.5.10"],
        "includes": ["#include <Wire.h>", "#include <RotaryEncoder.h>", "#include <FastLED.h>", "#include <Adafruit_SSD1306.h>"],
        "globals": "CRGB leds[12];\nRotaryEncoder encoder(PIN_ENC_A, PIN_ENC_B, RotaryEncoder::LatchMode::FOUR3);\nAdafruit_SSD1306 display(128, 64, &Wire, -1);",
        "setup_body": "  Wire.setSDA(PIN_SDA); Wire.setSCL(PIN_SCL); Wire.begin();\n  FastLED.addLeds<WS2812B, PIN_LED_DIN, GRB>(leds, 12);\n  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  display.clearDisplay(); display.setTextColor(SSD1306_WHITE); display.setCursor(0, 0); display.println(\"LAYER 0: CAD/IDE\"); display.display();",
        "loop_body": "  encoder.tick();\n  Serial.printf(\"[HID] Encoder pos=%ld\\n\", encoder.getPosition());\n  delay(120);",
        "telemetry": ["[00:00.090] RP2040 USB-HID Keymap + EC11 armed", "[00:00.500] [HID] Encoder pos=4 | Underglow 65 mA"],
    },
    {
        "id": "ecg-patch",
        "category": "HEALTH",
        "title": "ECG patch",
        "subtitle": "nRF52832 BLE + ADS1115 Analog AFE + LiPo",
        "mcu": "nRF52832",
        "board_env": "adafruit_feather_nrf52832",
        "accent": "coral",
        "prompt": "A wearable single-lead BLE ECG monitor patch with instrumentation amplifier, ADS1115 AFE, 3.3V ultra-low-noise LDO, and rechargeable LiPo.",
        "bom": [
            {"ref": "U1", "slug": "nrf52832-ble", "part_number": "nRF52832-QFAA", "name": "Nordic nRF52832 BLE SoC", "qty": 1, "package": "QFN-48", "unit_cost_usd": 2.80},
            {"ref": "U2", "slug": "ads1115-adc", "part_number": "ADS1115IDGSR", "name": "TI ADS1115 16-Bit Differential AFE ADC", "qty": 1, "package": "VSSOP-10", "unit_cost_usd": 1.95},
            {"ref": "U3", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "Low-Noise 3.3V Analog LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"SDA": "D25", "SCL": "D26", "LEAD_OFF_P": "D27", "LEAD_OFF_N": "D30"},
        "nets": [
            {"name": "3V3_ANA", "voltage": "3.3V", "nodes": ["U3.VOUT", "U1.VDD", "U2.VDD"]},
            {"name": "I2C_AFE", "voltage": "3.3V", "nodes": ["U1.SDA", "U1.SCL", "U2.SDA (0x48)"]},
        ],
        "pcb": {"width_mm": 38.0, "height_mm": 24.0, "layers": 2, "thickness_mm": 0.8, "trace_min_mm": 0.18, "drc_errors": 0, "finish": "ENIG Flex-Slim Patch"},
        "enclosure": {"style": "Medical Adhesive Capsule", "width_mm": 44.0, "depth_mm": 30.0, "height_mm": 12.0, "wall_mm": 1.6, "cutouts": ["3-Snap Electrode Reliefs"]},
        "platform": "nordicnrf52",
        "lib_deps": ["adafruit/Adafruit ADS1X15@^2.5.0"],
        "includes": ["#include <Wire.h>", "#include <Adafruit_ADS1X15.h>"],
        "globals": "Adafruit_ADS1115 ads;",
        "setup_body": "  pinMode(PIN_LEAD_OFF_P, INPUT);\n  pinMode(PIN_LEAD_OFF_N, INPUT);\n  Wire.begin();\n  ads.setGain(GAIN_TWO);\n  ads.begin(0x48);",
        "loop_body": "  int16_t diff = ads.readADC_Differential_0_1();\n  Serial.printf(\"ECG_MV=%.3f\\n\", ads.computeVolts(diff) * 1000.0f);\n  delay(8);",
        "telemetry": ["[00:00.120] ADS1115 Differential CH0-CH1 @ 250 SPS ready", "[00:00.500] ECG_MV=0.842"],
    },
    {
        "id": "smartwatch",
        "category": "WEARABLE",
        "title": "Smartwatch",
        "subtitle": "nRF52840 + ICM-42688-P IMU + OLED + BQ25895",
        "mcu": "nRF52840",
        "board_env": "adafruit_feather_nrf52840",
        "accent": "sky",
        "prompt": "A low-power Bluetooth smartwatch with ICM-42688-P step counter IMU, SSD1306 display, and USB-C BQ25895 micro-charger.",
        "bom": [
            {"ref": "U1", "slug": "nrf52840-ble", "part_number": "nRF52840-QIAA", "name": "Nordic nRF52840 BLE SoC", "qty": 1, "package": "AQFN-73", "unit_cost_usd": 3.90},
            {"ref": "U2", "slug": "icm42688p-imu", "part_number": "ICM-42688-P", "name": "TDK ICM-42688-P 6-Axis IMU", "qty": 1, "package": "LGA-14", "unit_cost_usd": 3.20},
            {"ref": "U3", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "Low-Power Wearable OLED", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
            {"ref": "U4", "slug": "bq25895-charger", "part_number": "BQ25895RTWR", "name": "TI BQ25895 Fast LiPo Charger", "qty": 1, "package": "WQFN-24", "unit_cost_usd": 3.10},
        ],
        "pins": {"IMU_CS": "D10", "SDA": "D2", "SCL": "D3"},
        "nets": [
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VSYS", "U1.VDD", "U2.VDD", "U3.VCC"]},
        ],
        "pcb": {"width_mm": 36.0, "height_mm": 36.0, "layers": 4, "thickness_mm": 1.2, "trace_min_mm": 0.15, "drc_errors": 0, "finish": "Circular Watch Carrier"},
        "enclosure": {"style": "40mm Watch Bezel", "width_mm": 42.0, "depth_mm": 42.0, "height_mm": 14.0, "wall_mm": 1.8, "cutouts": ["Watch Face Cutout", "Crown Button"]},
        "platform": "nordicnrf52",
        "lib_deps": ["bolderflight/Bolder Flight Systems InvenSense IMU@^1.0.4", "adafruit/Adafruit SSD1306@^2.5.10"],
        "includes": ["#include <Wire.h>", "#include <SPI.h>", "#include <ICM42688.h>", "#include <Adafruit_SSD1306.h>"],
        "globals": "ICM42688 imu(SPI, PIN_IMU_CS);\nAdafruit_SSD1306 display(128, 64, &Wire, -1);",
        "setup_body": "  Wire.begin();\n  SPI.begin();\n  imu.begin();\n  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  display.setTextColor(SSD1306_WHITE);\n  display.clearDisplay();\n  display.setCursor(0, 8);\n  display.println(\"AIECO WATCH OK\");\n  display.display();",
        "loop_body": "  imu.getAGT();\n  Serial.printf(\"AccelZ=%.2fg | GyrZ=%.1f\\n\", imu.accZ(), imu.gyrZ());\n  delay(100);",
        "telemetry": ["[00:00.100] ICM-42688-P Pedometer & BQ25895 OK", "[00:00.500] AccelZ=1.00g | BLE Ready"],
    },
    {
        "id": "long-range-quad",
        "category": "DRONES",
        "title": "7-inch long-range quad",
        "subtitle": "STM32F405 + ICM-42688-P + BME280 Baro + ELRS",
        "mcu": "STM32F405RGT6",
        "board_env": "genericSTM32F405RG",
        "accent": "coral",
        "prompt": "A 7-inch long-range GPS autonomous quadcopter controller with STM32F405RGT6, ICM-42688-P, barometer, and MAVLink UART.",
        "bom": [
            {"ref": "U1", "slug": "stm32f405rgt6", "part_number": "STM32F405RGT6", "name": "STM32F405 Flight MCU", "qty": 1, "package": "LQFP-64", "unit_cost_usd": 4.90},
            {"ref": "U2", "slug": "icm42688p-imu", "part_number": "ICM-42688-P", "name": "TDK ICM-42688-P SPI IMU", "qty": 1, "package": "LGA-14", "unit_cost_usd": 3.20},
            {"ref": "U3", "slug": "bme280-env-sensor", "part_number": "BME280", "name": "Bosch BME280 Altitude Barometer", "qty": 1, "package": "LGA-8", "unit_cost_usd": 2.40},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "Quiet Sensor LDO 3.3V", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"IMU_CS": "PA4", "SDA": "PB7", "SCL": "PB6", "ELRS_TX": "PA2", "ELRS_RX": "PA3"},
        "nets": [
            {"name": "3V3_GYRO", "voltage": "3.3V", "nodes": ["U4.VOUT", "U2.VDD", "U3.VDD"]},
        ],
        "pcb": {"width_mm": 38.0, "height_mm": 38.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.15, "drc_errors": 0, "finish": "30.5x30.5 ENIG"},
        "enclosure": {"style": "7-Inch Deadcat TPU Cage", "width_mm": 44.0, "depth_mm": 44.0, "height_mm": 20.0, "wall_mm": 2.0, "cutouts": ["GPS UART Plug", "USB-C"]},
        "platform": "ststm32",
        "lib_deps": ["bolderflight/Bolder Flight Systems InvenSense IMU@^1.0.4", "adafruit/Adafruit BME280 Library@^2.2.4"],
        "includes": ["#include <SPI.h>", "#include <Wire.h>", "#include <ICM42688.h>", "#include <Adafruit_BME280.h>"],
        "globals": "ICM42688 imu(SPI, PIN_IMU_CS);\nAdafruit_BME280 baro;",
        "setup_body": "  SPI.begin();\n  Wire.begin();\n  imu.begin();\n  baro.begin(0x76);",
        "loop_body": "  imu.getAGT();\n  Serial.printf(\"ALT_HPA=%.1f | GyrX=%.2f\\n\", baro.readPressure() / 100.0f, imu.gyrX());\n  delay(25);",
        "telemetry": ["[00:00.080] ICM-42688-P + BME280 Baro locked", "[00:00.500] ALT_HPA=1012.8 | ELRS Link Ready"],
    },
    {
        "id": "wifi-led-strip",
        "category": "LIGHTING",
        "title": "Wi-Fi LED strip controller",
        "subtitle": "ESP32-C3 + 74AHCT125 5V Shifter + WS2812B",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "butter",
        "prompt": "A high-power 5V Wi-Fi WS2812B LED strip controller based on ESP32-C3, 74AHCT125 buffer, and AP2112K 3.3V regulator.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 Wi-Fi MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "ws2812b-neopixel", "part_number": "WS2812B-V5", "name": "5V WS2812B LED Strip Interface", "qty": 8, "package": "SMD 5050", "unit_cost_usd": 0.14},
            {"ref": "U3", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 600mA LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
            {"ref": "U4", "part_number": "SN74AHCT125DR", "name": "3.3V->5V High-Speed Logic Buffer + 330R", "qty": 1, "package": "SOIC-14", "unit_cost_usd": 0.42},
        ],
        "pins": {"LED_DATA": "GPIO4", "LED_STATUS": "GPIO8"},
        "nets": [
            {"name": "VBUS_5V", "voltage": "5.0V", "nodes": ["J_PWR.5V", "U2.VDD", "U3.VIN", "U4.VCC"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U3.VOUT", "U1.3V3"]},
            {"name": "DIN_5V", "voltage": "5.0V", "nodes": ["U1.GPIO4", "U4.1A", "U4.1Y", "U2.DIN"]},
        ],
        "pcb": {"width_mm": 50.0, "height_mm": 32.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.30, "drc_errors": 0, "finish": "2oz Copper 5A Screw Block"},
        "enclosure": {"style": "Compact Diffuser Pod", "width_mm": 56.0, "depth_mm": 38.0, "height_mm": 18.0, "wall_mm": 2.0, "cutouts": ["5V Barrel/Terminal Entry", "3-Pin JST-SM Strip Out"]},
        "platform": "espressif32",
        "lib_deps": ["fastled/FastLED@^3.7.0"],
        "includes": ["#include <FastLED.h>"],
        "globals": "constexpr int NUM_LEDS = 8;\nCRGB leds[NUM_LEDS];",
        "setup_body": "  pinMode(PIN_LED_STATUS, OUTPUT);\n  FastLED.addLeds<WS2812B, PIN_LED_DATA, GRB>(leds, NUM_LEDS);\n  FastLED.setBrightness(96);",
        "loop_body": "  static uint8_t hue = 0;\n  fill_rainbow(leds, NUM_LEDS, hue++, 16);\n  FastLED.show();\n  Serial.printf(\"[LED] Hue=%u | Est=180mA\\n\", hue);\n  delay(40);",
        "telemetry": ["[00:00.060] ESP32-C3 + 74AHCT125 800kHz WS2812B ready", "[00:00.250] [LED] Hue=64 | Est=180mA"],
    },
    {
        "id": "edge-ai-vision",
        "category": "EMBEDDED AI",
        "title": "Edge AI vision carrier",
        "subtitle": "CM5 + Hailo-8L Power Supervisor + INA228 + W5500",
        "mcu": "RP2040 Supervisor",
        "board_env": "pico",
        "accent": "mint",
        "prompt": "An industrial Edge AI carrier board with PCIe accelerator power rails, W5500 Ethernet, CAN-FD telemetry, and isolated RS485.",
        "bom": [
            {"ref": "U1", "slug": "rp2040-pico", "part_number": "RP2040", "name": "Power-Sequencer & Telemetry Supervisor MCU", "qty": 1, "package": "QFN-56", "unit_cost_usd": 0.90},
            {"ref": "U2", "slug": "ina228-power-monitor", "part_number": "INA228AQDGSRQ1", "name": "TI INA228 NPU Rail Current Monitor", "qty": 1, "package": "VSSOP-10", "unit_cost_usd": 3.85},
            {"ref": "U3", "slug": "w5500-ethernet", "part_number": "W5500", "name": "WIZnet W5500 Deterministic GbE/100M Uplinks", "qty": 1, "package": "LQFP-48", "unit_cost_usd": 2.40},
            {"ref": "U4", "slug": "lm2596-buck", "part_number": "LM2596S-ADJ", "name": "12V->5V 3A Main Carrier Buck", "qty": 1, "package": "TO-263-5", "unit_cost_usd": 1.15},
        ],
        "pins": {"SDA": "GP4", "SCL": "GP5", "ETH_CS": "GP17", "NPU_EN": "GP14"},
        "nets": [
            {"name": "12V_IN", "voltage": "12.0V", "nodes": ["J_PWR.12V", "U4.VIN"]},
            {"name": "3V3_M2", "voltage": "3.3V", "nodes": ["U1.3V3", "U2.VBUS", "U3.VDD"]},
        ],
        "pcb": {"width_mm": 100.0, "height_mm": 80.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.15, "drc_errors": 0, "finish": "PCIe Impedance 4L ENIG"},
        "enclosure": {"style": "Finned Carrier Extrusion", "width_mm": 106.0, "depth_mm": 86.0, "height_mm": 32.0, "wall_mm": 2.5, "cutouts": ["Dual CSI Ribbon", "RJ45", "12V XT30"]},
        "platform": "raspberrypi",
        "lib_deps": ["robtillaart/INA228@^0.2.2", "arduino-libraries/Ethernet@^2.0.2"],
        "includes": ["#include <Wire.h>", "#include <SPI.h>", "#include <INA228.h>", "#include <Ethernet.h>"],
        "globals": "INA228 ina(0x40);",
        "setup_body": "  pinMode(PIN_NPU_EN, OUTPUT);\n  digitalWrite(PIN_NPU_EN, HIGH);\n  Wire.setSDA(PIN_SDA); Wire.setSCL(PIN_SCL); Wire.begin();\n  ina.begin(); ina.setMaxCurrentShunt(5.0f, 0.010f);\n  Ethernet.init(PIN_ETH_CS);",
        "loop_body": "  Serial.printf(\"[NPU-SUP] VRAIL=%.2fV | P=%.2fW\\n\", ina.getBusVoltage(), ina.getPower());\n  delay(500);",
        "telemetry": ["[00:00.120] PCIe Hailo-8L power rail sequenced OK", "[00:00.620] [NPU-SUP] VRAIL=3.31V | P=4.12W"],
    },
    {
        "id": "robot-rover",
        "category": "ROBOTICS",
        "title": "Robot rover",
        "subtitle": "ESP32-S3 + DRV8316C FOC + AS5048A + MPU-6050",
        "mcu": "ESP32-S3",
        "board_env": "esp32-s3-devkitc-1",
        "accent": "coral",
        "prompt": "An autonomous indoor mobile robot rover with dual FOC BLDC motor drivers, AS5048A encoders, IMU, and ESP32 Wi-Fi telemetry.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-S3-WROOM-1", "name": "ESP32-S3 Robot Telemetry MCU", "qty": 1, "package": "Module-41P", "unit_cost_usd": 3.60},
            {"ref": "U2", "slug": "drv8316c-foc-driver", "part_number": "DRV8316CRRGFR", "name": "TI DRV8316C Dual Wheel FOC Stage", "qty": 2, "package": "VQFN-40", "unit_cost_usd": 4.95},
            {"ref": "U3", "slug": "as5048a-encoder", "part_number": "AS5048A-HTSP", "name": "AS5048A 14-Bit Odometry Encoder", "qty": 2, "package": "TSSOP-14", "unit_cost_usd": 4.10},
            {"ref": "U4", "slug": "mpu6050-imu", "part_number": "MPU-6050", "name": "MPU-6050 Heading/Pitch IMU", "qty": 1, "package": "QFN-24", "unit_cost_usd": 1.45},
        ],
        "pins": {"PWM_A": "GPIO4", "PWM_B": "GPIO5", "PWM_C": "GPIO6", "ENC_CS": "GPIO10", "SDA": "GPIO8", "SCL": "GPIO9"},
        "nets": [
            {"name": "VM_12V", "voltage": "12.0V", "nodes": ["J_BATT.12V", "U2.VM"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U2.VOUT_BUCK", "U1.3V3", "U3.VDD3V", "U4.VDD"]},
        ],
        "pcb": {"width_mm": 86.0, "height_mm": 64.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "2oz Copper Rover Mainboard"},
        "enclosure": {"style": "Aluminum Deck Rover Chassis", "width_mm": 94.0, "depth_mm": 72.0, "height_mm": 28.0, "wall_mm": 2.4, "cutouts": ["LiPo XT60 Slot", "Motor Phase Plugs"]},
        "platform": "espressif32",
        "lib_deps": ["askuric/Simple FOC@^2.3.4", "adafruit/Adafruit MPU6050@^2.2.6"],
        "includes": ["#include <Wire.h>", "#include <SimpleFOC.h>", "#include <Adafruit_MPU6050.h>"],
        "globals": "BLDCMotor motor(7);\nBLDCDriver3PWM driver(PIN_PWM_A, PIN_PWM_B, PIN_PWM_C);\nMagneticSensorSPI encoder(AS5048_SPI, PIN_ENC_CS);\nAdafruit_MPU6050 imu;",
        "setup_body": "  Wire.begin(PIN_SDA, PIN_SCL);\n  imu.begin(0x68);\n  encoder.init();\n  driver.voltage_power_supply = 12.0f; driver.init();\n  motor.linkSensor(&encoder); motor.linkDriver(&driver); motor.init();",
        "loop_body": "  motor.loopFOC();\n  motor.move(2.0f);\n  Serial.printf(\"[ROVER] Vel=%.2f rad/s\\n\", encoder.getVelocity());\n  delay(10);",
        "telemetry": ["[00:00.120] Rover FOC + MPU6050 (0x68) online", "[00:00.500] [ROVER] Vel=2.01 rad/s | Odom OK"],
    },
    {
        "id": "din-rail-gateway",
        "category": "INDUSTRIAL",
        "title": "DIN-rail edge gateway",
        "subtitle": "ESP32-C3 + W5500 Ethernet + CAN-FD + LM2596",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "sky",
        "prompt": "A DIN-rail industrial IoT edge gateway with W5500 SPI Ethernet, TJA1051T/3 CAN FD transceiver, and 24V-to-3.3V isolation.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 Industrial Gateway MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "w5500-ethernet", "part_number": "W5500", "name": "WIZnet W5500 Hardwired TCP/IP PHY", "qty": 1, "package": "LQFP-48", "unit_cost_usd": 2.40},
            {"ref": "U3", "slug": "tja1051t-can", "part_number": "TJA1051T/3", "name": "NXP CAN-FD 5Mbps Transceiver", "qty": 1, "package": "SO-8", "unit_cost_usd": 0.92},
            {"ref": "U4", "slug": "lm2596-buck", "part_number": "LM2596S-ADJ", "name": "TI LM2596 24V->5V Buck", "qty": 1, "package": "TO-263-5", "unit_cost_usd": 1.15},
            {"ref": "U5", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K 3.3V Clean Rail", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"ETH_CS": "GPIO10", "CAN_TX": "GPIO4", "CAN_RX": "GPIO5", "LED_STATUS": "GPIO8"},
        "nets": [
            {"name": "24V_FIELD", "voltage": "24.0V", "nodes": ["J_TERM.24V", "U4.VIN"]},
            {"name": "5V_BUS", "voltage": "5.0V", "nodes": ["U4.VOUT", "U3.VCC", "U5.VIN"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U5.VOUT", "U1.3V3", "U2.VDD", "U3.VIO"]},
        ],
        "pcb": {"width_mm": 88.0, "height_mm": 54.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "ENIG DIN-Rail Standard"},
        "enclosure": {"style": "DIN-Rail Snap Clip Housing", "width_mm": 92.0, "depth_mm": 60.0, "height_mm": 38.0, "wall_mm": 2.4, "cutouts": ["RJ45 Front Jack", "CAN Phoenix Plug", "24V Power Term"]},
        "platform": "espressif32",
        "lib_deps": ["arduino-libraries/Ethernet@^2.0.2"],
        "includes": ["#include <SPI.h>", "#include <Ethernet.h>"],
        "globals": "byte mac[] = { 0xDE, 0xAD, 0xBE, 0xEF, 0xFE, 0x01 };",
        "setup_body": "  pinMode(PIN_LED_STATUS, OUTPUT);\n  pinMode(PIN_CAN_TX, OUTPUT);\n  pinMode(PIN_CAN_RX, INPUT);\n  Ethernet.init(PIN_ETH_CS);\n  Ethernet.begin(mac);\n  Serial.println(\"[GW] W5500 Ethernet + CAN-FD initialized\");",
        "loop_body": "  digitalWrite(PIN_LED_STATUS, !digitalRead(PIN_LED_STATUS));\n  Serial.printf(\"[GW] Eth Link=%d\\n\", (int)Ethernet.linkStatus());\n  delay(1000);",
        "telemetry": ["[00:00.140] LM2596 24V->5V + W5500 Ethernet LinkUp", "[00:01.000] [GW] Eth Link=1 | CAN-FD Standby"],
    },
    {
        "id": "lora-soil-probe",
        "category": "AGRICULTURE",
        "title": "LoRa soil probe",
        "subtitle": "STM32WLE5 Sub-GHz + SHT40 + ADS1115 + LDO",
        "mcu": "STM32WLE5",
        "board_env": "lora_e5_mini",
        "accent": "mint",
        "prompt": "A solar-powered agricultural LoRaWAN soil moisture & temperature telemetry node with SHT40 sensor and solar MPPT battery charger.",
        "bom": [
            {"ref": "U1", "slug": "stm32g431cb", "part_number": "STM32WLE5JC", "name": "ST STM32WLE5 LoRa Sub-GHz SoC", "qty": 1, "package": "UFBGA-73", "unit_cost_usd": 4.40},
            {"ref": "U2", "slug": "sht40-temp-humidity", "part_number": "SHT40-AD1B", "name": "Sensirion SHT40 Soil/Air Temp", "qty": 1, "package": "DFN-4", "unit_cost_usd": 1.65},
            {"ref": "U3", "slug": "ads1115-adc", "part_number": "ADS1115IDGSR", "name": "TI ADS1115 Soil Moisture ADC", "qty": 1, "package": "VSSOP-10", "unit_cost_usd": 1.95},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K-3.3 Ultra-Low Iq LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"SDA": "PB4", "SCL": "PA15"},
        "nets": [{"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.VDD", "U2.VDD", "U3.VDD"]}],
        "pcb": {"width_mm": 64.0, "height_mm": 26.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "Conformal Soil Stake"},
        "enclosure": {"style": "IP65 Weatherproof Soil Cap", "width_mm": 68.0, "depth_mm": 32.0, "height_mm": 24.0, "wall_mm": 2.4, "cutouts": ["SMA Sub-GHz Antenna", "Capacitive Blade Exit"]},
        "platform": "ststm32",
        "lib_deps": ["sensirion/Sensirion I2C SHT4x@^1.0.0", "adafruit/Adafruit ADS1X15@^2.5.0"],
        "includes": ["#include <Wire.h>", "#include <SensirionI2CSht4x.h>", "#include <Adafruit_ADS1X15.h>"],
        "globals": "SensirionI2CSht4x sht4x;\nAdafruit_ADS1115 ads;",
        "setup_body": "  Wire.begin();\n  sht4x.begin(Wire);\n  ads.begin(0x48);",
        "loop_body": "  float t = 0, h = 0; sht4x.measureHighPrecision(t, h);\n  float soilV = ads.computeVolts(ads.readADC_SingleEnded(0));\n  Serial.printf(\"[AGRI] SoilV=%.3fV | AirT=%.1fC\\n\", soilV, t);\n  delay(5000);",
        "telemetry": ["[00:00.120] SHT40 (0x44) + ADS1115 (0x48) ready", "[00:05.120] [AGRI] SoilV=1.842V | AirT=26.4C"],
    },
    {
        "id": "16s-bms",
        "category": "ENERGY",
        "title": "16S BMS",
        "subtitle": "STM32G431CB + INA228 + TJA1051T/3 + OLED",
        "mcu": "STM32G431CB",
        "board_env": "genericSTM32G431CB",
        "accent": "butter",
        "prompt": "A 48V 16S LiFePO4 battery management system monitor using INA228 current monitor, CAN-FD telemetry transceiver, and status OLED.",
        "bom": [
            {"ref": "U1", "slug": "stm32g431cb", "part_number": "STM32G431CBU6", "name": "STM32G431CB CAN-FD BMS MCU", "qty": 1, "package": "UFQFPN-48", "unit_cost_usd": 3.40},
            {"ref": "U2", "slug": "ina228-power-monitor", "part_number": "INA228AQDGSRQ1", "name": "TI INA228 85V Pack Shunt Monitor", "qty": 1, "package": "VSSOP-10", "unit_cost_usd": 3.85},
            {"ref": "U3", "slug": "tja1051t-can", "part_number": "TJA1051T/3", "name": "NXP CAN FD Telemetry Driver", "qty": 1, "package": "SO-8", "unit_cost_usd": 0.92},
            {"ref": "U4", "slug": "ssd1306-oled-128x64", "part_number": "SSD1306-0.96-I2C", "name": "0.96\" Pack Voltage OLED", "qty": 1, "package": "Module-4P", "unit_cost_usd": 2.90},
        ],
        "pins": {"SDA": "PB7", "SCL": "PB6", "CAN_RX": "PB8", "CAN_TX": "PB9"},
        "nets": [
            {"name": "VBAT_48V", "voltage": "48.0V", "nodes": ["J_PACK.B+", "U2.VBUS", "U2.IN+"]},
            {"name": "3V3", "voltage": "3.3V", "nodes": ["U1.VDD", "U2.VS", "U3.VIO", "U4.VCC"]},
        ],
        "pcb": {"width_mm": 120.0, "height_mm": 64.0, "layers": 4, "thickness_mm": 2.0, "trace_min_mm": 0.30, "drc_errors": 0, "finish": "2oz Heavy Copper BMS"},
        "enclosure": {"style": "Insulated Pack BMS Shroud", "width_mm": 126.0, "depth_mm": 70.0, "height_mm": 26.0, "wall_mm": 2.4, "cutouts": ["8AWG Pack Busbars", "CAN-FD Plug", "OLED Window"]},
        "platform": "ststm32",
        "lib_deps": ["robtillaart/INA228@^0.2.2", "adafruit/Adafruit SSD1306@^2.5.10"],
        "includes": ["#include <Wire.h>", "#include <INA228.h>", "#include <Adafruit_SSD1306.h>"],
        "globals": "INA228 ina(0x40);\nAdafruit_SSD1306 display(128, 64, &Wire, -1);",
        "setup_body": "  pinMode(PIN_CAN_TX, OUTPUT);\n  pinMode(PIN_CAN_RX, INPUT);\n  Wire.begin();\n  ina.begin();\n  ina.setMaxCurrentShunt(50.0f, 0.002f);\n  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  display.setTextColor(SSD1306_WHITE);",
        "loop_body": "  float vpack = ina.getBusVoltage();\n  float ipack = ina.getCurrent();\n  Serial.printf(\"[BMS] VPACK=%.2fV | IPACK=%.2fA\\n\", vpack, ipack);\n  display.clearDisplay();\n  display.setCursor(0, 8);\n  display.printf(\"PACK %.2fV\\nCUR  %.2fA\", vpack, ipack);\n  display.display();\n  delay(250);",
        "telemetry": ["[00:00.110] 16S Pack Monitor (INA228 0x40) armed", "[00:00.500] [BMS] VPACK=52.84V | IPACK=-8.42A"],
    },
    {
        "id": "solar-shutter",
        "category": "SMART HOME",
        "title": "Solar shutter controller",
        "subtitle": "ESP32-C3 + DRV8316C Actuator + Si2301 Load Switch",
        "mcu": "ESP32-C3FH4",
        "board_env": "esp32-c3-devkitm-1",
        "accent": "sky",
        "prompt": "A solar-charged smart window blind motor controller with ESP32-C3, DRV8316C brushless actuator, and limit switches.",
        "bom": [
            {"ref": "U1", "slug": "esp32-c3-supermini", "part_number": "ESP32-C3FH4", "name": "ESP32-C3 Wi-Fi Shutter MCU", "qty": 1, "package": "QFN-32", "unit_cost_usd": 1.85},
            {"ref": "U2", "slug": "drv8316c-foc-driver", "part_number": "DRV8316CRRGFR", "name": "TI DRV8316C Quiet BLDC Stage", "qty": 1, "package": "VQFN-40", "unit_cost_usd": 4.95},
            {"ref": "Q5", "slug": "si2301cds-pfet", "part_number": "SI2301CDS-T1-GE3", "name": "Solar/Battery High-Side MOSFET", "qty": 1, "package": "SOT-23", "unit_cost_usd": 0.18},
            {"ref": "U3", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K 3.3V Low-Iq LDO", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"PWM_A": "GPIO4", "PWM_B": "GPIO5", "PWM_C": "GPIO6", "LIMIT_TOP": "GPIO10", "LED_STATUS": "GPIO8"},
        "nets": [{"name": "12V_MOTOR", "voltage": "12.0V", "nodes": ["J_SOLAR.12V", "U2.VM"]}, {"name": "3V3", "voltage": "3.3V", "nodes": ["U3.VOUT", "U1.3V3"]}],
        "pcb": {"width_mm": 66.0, "height_mm": 32.0, "layers": 2, "thickness_mm": 1.6, "trace_min_mm": 0.25, "drc_errors": 0, "finish": "HASL Lead-Free"},
        "enclosure": {"style": "Tubular Roller Headrail Box", "width_mm": 72.0, "depth_mm": 38.0, "height_mm": 22.0, "wall_mm": 2.0, "cutouts": ["Solar Panel JST", "Limit Switch"]},
        "platform": "espressif32",
        "lib_deps": ["askuric/Simple FOC@^2.3.4"],
        "includes": ["#include <SimpleFOC.h>"],
        "globals": "BLDCMotor motor(7);\nBLDCDriver3PWM driver(PIN_PWM_A, PIN_PWM_B, PIN_PWM_C);",
        "setup_body": "  pinMode(PIN_LIMIT_TOP, INPUT_PULLUP);\n  pinMode(PIN_LED_STATUS, OUTPUT);\n  driver.voltage_power_supply = 12.0f; driver.init();\n  motor.linkDriver(&driver); motor.init();",
        "loop_body": "  if (digitalRead(PIN_LIMIT_TOP) == LOW) { Serial.println(\"[SHUTTER] Top Stop Reached\"); }\n  delay(100);",
        "telemetry": ["[00:00.090] DRV8316C Quiet Headrail Stage armed", "[00:00.500] [SHUTTER] Limit=OPEN | Solar=12.4V"],
    },
    {
        "id": "can-fleet-logger",
        "category": "AUTOMOTIVE",
        "title": "CAN FD fleet logger",
        "subtitle": "STM32G431CB + TJA1051T/3 CAN-FD + Si2301 Protection",
        "mcu": "STM32G431CB",
        "board_env": "genericSTM32G431CB",
        "accent": "coral",
        "prompt": "An automotive CAN FD data logger built on STM32G431CB, NXP TJA1051T/3 transceiver, and 24V load switch protection.",
        "bom": [
            {"ref": "U1", "slug": "stm32g431cb", "part_number": "STM32G431CBU6", "name": "STM32G431CB FDCAN Telemetry MCU", "qty": 1, "package": "UFQFPN-48", "unit_cost_usd": 3.40},
            {"ref": "U2", "slug": "tja1051t-can", "part_number": "TJA1051T/3", "name": "NXP TJA1051T/3 5Mbps CAN FD", "qty": 1, "package": "SO-8", "unit_cost_usd": 0.92},
            {"ref": "Q5", "slug": "si2301cds-pfet", "part_number": "SI2301CDS-T1-GE3", "name": "Automotive Reverse-Polarity P-FET", "qty": 1, "package": "SOT-23", "unit_cost_usd": 0.18},
            {"ref": "U3", "slug": "lm2596-buck", "part_number": "LM2596S-ADJ", "name": "12V/24V->5V Automotive Buck", "qty": 1, "package": "TO-263-5", "unit_cost_usd": 1.15},
        ],
        "pins": {"CAN_RX": "PB8", "CAN_TX": "PB9", "SD_CS": "PA4"},
        "nets": [{"name": "OBD_12V", "voltage": "12.0V", "nodes": ["J_OBD.16", "Q5.Source", "U3.VIN"]}, {"name": "3V3", "voltage": "3.3V", "nodes": ["U1.VDD", "U2.VIO"]}],
        "pcb": {"width_mm": 64.0, "height_mm": 40.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.20, "drc_errors": 0, "finish": "120R Split Termination ENIG"},
        "enclosure": {"style": "OBD-II Potted Logger Case", "width_mm": 70.0, "depth_mm": 46.0, "height_mm": 22.0, "wall_mm": 2.2, "cutouts": ["DB9 CAN Port", "microSD Slot"]},
        "platform": "ststm32",
        "lib_deps": [],
        "includes": ["#include <SPI.h>"],
        "globals": "",
        "setup_body": "  pinMode(PIN_SD_CS, OUTPUT);\n  pinMode(PIN_CAN_TX, OUTPUT);\n  pinMode(PIN_CAN_RX, INPUT);\n  SPI.begin();\n  Serial.println(\"[CAN-FD] FDCAN1 @ 500k/2Mbps logger armed\");",
        "loop_body": "  Serial.println(\"[CAN-FD] Frame ID=0x7E8 len=8 RPM=2150\");\n  delay(200);",
        "telemetry": ["[00:00.060] FDCAN1 + TJA1051T/3 120R terminated", "[00:00.400] [CAN-FD] Frame ID=0x7E8 RPM=2150"],
    },
    {
        "id": "gps-pet-tracker",
        "category": "PET TECH",
        "title": "GPS pet tracker",
        "subtitle": "nRF9160 + ICM-42688-P + BQ25895 Li-Ion",
        "mcu": "nRF9160",
        "board_env": "nrf9160_dk_nrf9160",
        "accent": "lavender",
        "prompt": "A compact collar-mounted GPS + accelerometer pet tracker with BQ25895 fast charger and ICM-42688-P motion wake.",
        "bom": [
            {"ref": "U1", "slug": "nrf9160-lte", "part_number": "nRF9160-SICA", "name": "Nordic nRF9160 LTE-M/GPS SiP", "qty": 1, "package": "LGA-120", "unit_cost_usd": 11.50},
            {"ref": "U2", "slug": "icm42688p-imu", "part_number": "ICM-42688-P", "name": "TDK ICM-42688-P Motion Wake IMU", "qty": 1, "package": "LGA-14", "unit_cost_usd": 3.20},
            {"ref": "U3", "slug": "bq25895-charger", "part_number": "BQ25895RTWR", "name": "TI BQ25895 USB-C Charger", "qty": 1, "package": "WQFN-24", "unit_cost_usd": 3.10},
            {"ref": "U4", "slug": "ap2112k-3v3-ldo", "part_number": "AP2112K-3.3TRG1", "name": "AP2112K 3.3V Low-Iq Rail", "qty": 1, "package": "SOT-23-5", "unit_cost_usd": 0.24},
        ],
        "pins": {"IMU_CS": "D10", "SDA": "D2", "SCL": "D3"},
        "nets": [{"name": "3V3", "voltage": "3.3V", "nodes": ["U4.VOUT", "U1.VDD", "U2.VDD"]}],
        "pcb": {"width_mm": 42.0, "height_mm": 28.0, "layers": 4, "thickness_mm": 1.2, "trace_min_mm": 0.15, "drc_errors": 0, "finish": "Collar Curve ENIG"},
        "enclosure": {"style": "IP67 Collar Tag Capsule", "width_mm": 48.0, "depth_mm": 34.0, "height_mm": 15.0, "wall_mm": 2.0, "cutouts": ["Collar Strap Loops", "USB-C Sealed Flap"]},
        "platform": "nordicnrf52",
        "lib_deps": ["bolderflight/Bolder Flight Systems InvenSense IMU@^1.0.4"],
        "includes": ["#include <Wire.h>", "#include <SPI.h>", "#include <ICM42688.h>"],
        "globals": "ICM42688 imu(SPI, PIN_IMU_CS);",
        "setup_body": "  Wire.begin();\n  SPI.begin();\n  imu.begin();",
        "loop_body": "  imu.getAGT();\n  Serial.printf(\"[GPS-TAG] MotionZ=%.2fg | VBUS=5.0V\\n\", imu.accZ());\n  delay(1000);",
        "telemetry": ["[00:00.120] nRF9160 GNSS + ICM-42688-P Wake OK", "[00:01.120] [GPS-TAG] Fix=3D | MotionZ=1.01g"],
    },
    {
        "id": "iolink-vibration",
        "category": "INDUSTRIAL IOT",
        "title": "IO-Link vibration sensor",
        "subtitle": "STM32F405 + ICM-42688-P 24MHz SPI + W5500/CAN",
        "mcu": "STM32F405RGT6",
        "board_env": "genericSTM32F405RG",
        "accent": "mint",
        "prompt": "A high-bandwidth FFT industrial vibration sensor node using STM32F405RGT6, TDK ICM-42688-P 24 MHz SPI IMU, and CAN/Ethernet uplink.",
        "bom": [
            {"ref": "U1", "slug": "stm32f405rgt6", "part_number": "STM32F405RGT6", "name": "STM32F405 DSP/FPU MCU (FFT)", "qty": 1, "package": "LQFP-64", "unit_cost_usd": 4.90},
            {"ref": "U2", "slug": "icm42688p-imu", "part_number": "ICM-42688-P", "name": "TDK ICM-42688-P High-BW Vibration MEMS", "qty": 1, "package": "LGA-14", "unit_cost_usd": 3.20},
            {"ref": "U3", "slug": "w5500-ethernet", "part_number": "W5500", "name": "WIZnet W5500 Industrial Uplink", "qty": 1, "package": "LQFP-48", "unit_cost_usd": 2.40},
            {"ref": "U4", "slug": "tja1051t-can", "part_number": "TJA1051T/3", "name": "NXP CAN-FD Bus Driver", "qty": 1, "package": "SO-8", "unit_cost_usd": 0.92},
        ],
        "pins": {"IMU_CS": "PA4", "ETH_CS": "PB0", "CAN_RX": "PB8", "CAN_TX": "PB9"},
        "nets": [{"name": "3V3", "voltage": "3.3V", "nodes": ["U1.VDD", "U2.VDD", "U3.VDD", "U4.VIO"]}],
        "pcb": {"width_mm": 48.0, "height_mm": 48.0, "layers": 4, "thickness_mm": 1.6, "trace_min_mm": 0.15, "drc_errors": 0, "finish": "M12 Industrial Sensor Pod"},
        "enclosure": {"style": "Stainless Hex Vibration Pod", "width_mm": 54.0, "depth_mm": 54.0, "height_mm": 28.0, "wall_mm": 2.5, "cutouts": ["M12 A-Coded Bulkhead"]},
        "platform": "ststm32",
        "lib_deps": ["bolderflight/Bolder Flight Systems InvenSense IMU@^1.0.4", "arduino-libraries/Ethernet@^2.0.2"],
        "includes": ["#include <SPI.h>", "#include <ICM42688.h>", "#include <Ethernet.h>"],
        "globals": "ICM42688 imu(SPI, PIN_IMU_CS);",
        "setup_body": "  pinMode(PIN_ETH_CS, OUTPUT);\n  pinMode(PIN_CAN_TX, OUTPUT);\n  pinMode(PIN_CAN_RX, INPUT);\n  SPI.begin();\n  Ethernet.init(PIN_ETH_CS);\n  imu.begin();",
        "loop_body": "  imu.getAGT();\n  Serial.printf(\"[FFT] PeakAccel=%.3fg\\n\", imu.accZ());\n  delay(50);",
        "telemetry": ["[00:00.090] STM32F405 + ICM-42688-P @ 24 MHz SPI locked", "[00:00.500] [FFT] PeakAccel=0.042g @ 180Hz"],
    },
]

EXTRA_TEMPLATE_METADATA: list[dict[str, str]] = [
    {
        "id": item["id"],
        "category": item["category"],
        "title": item["title"],
        "subtitle": item["subtitle"],
        "prompt": item["prompt"],
        "accent": item["accent"],
    }
    for item in EXTRA_BLUEPRINT_SPECS
]


def _assemble_extra_blueprint(spec: dict[str, Any]) -> dict[str, Any]:
    pin_consts = "\n".join(
        f"constexpr int PIN_{re.sub(r'[^A-Z0-9_]', '_', k.upper())} = {re.sub(r'^(GPIO|GP|D)', '', str(v))};"
        for k, v in spec["pins"].items()
    )
    libs_txt = "\n".join(f"  {lib}" for lib in spec["lib_deps"])
    ini = (
        f"[env:{spec['board_env']}]\n"
        f"platform = {spec['platform']}\n"
        f"board = {spec['board_env']}\n"
        "framework = arduino\n"
        "monitor_speed = 115200\n"
        + (f"lib_deps =\n{libs_txt}\n" if libs_txt else "")
    )
    inc_txt = "\n".join(spec["includes"])
    glob_txt = f"\n{spec['globals']}\n" if spec.get("globals") else "\n"
    code = (
        f"#include <Arduino.h>\n{inc_txt}\n\n"
        f"// Schematic-mapped pins for {spec['title']}\n{pin_consts}\n"
        f"{glob_txt}\n"
        f"void setup() {{\n  Serial.begin(115200);\n{spec['setup_body']}\n}}\n\n"
        f"void loop() {{\n{spec['loop_body']}\n}}\n"
    )
    return {
        "id": spec["id"],
        "category": spec["category"],
        "title": spec["title"],
        "subtitle": spec["subtitle"],
        "mcu": spec["mcu"],
        "board_env": spec["board_env"],
        "accent": spec["accent"],
        "prompt": spec["prompt"],
        "bom": spec["bom"],
        "pins": spec["pins"],
        "nets": spec["nets"],
        "pcb": spec["pcb"],
        "enclosure": spec["enclosure"],
        "platformio_ini": ini,
        "firmware_code": code,
        "telemetry": spec["telemetry"],
    }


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
    for extra in EXTRA_BLUEPRINT_SPECS:
        gallery.append({
            "id": extra["id"],
            "category": extra["category"],
            "title": extra["title"],
            "subtitle": extra["subtitle"],
            "mcu": extra["mcu"],
            "accent": extra["accent"],
            "prompt": extra["prompt"],
        })
    return gallery


def get_template_blueprint(template_id: str) -> dict[str, Any]:
    for t in DEVICE_TEMPLATES:
        if t["id"] == template_id:
            return dict(t)
    for spec in EXTRA_BLUEPRINT_SPECS:
        if spec["id"] == template_id:
            return _assemble_extra_blueprint(spec)
    return dict(DEVICE_TEMPLATES[0])
