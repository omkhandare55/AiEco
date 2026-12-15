"""Electronics Datasheet & Pinout RAG Store for grounded SLM firmware & circuit generation."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field
from typing import Any


COMPONENT_CATEGORIES: list[dict[str, str]] = [
    {"id": "microcontrollers", "name": "Microcontrollers", "description": "Wi-Fi/BLE SoCs, dual-core MCUs, and motor-control processors with exact GPIO/bus maps."},
    {"id": "sensors", "name": "Sensors", "description": "CO₂, temperature/humidity, 6-axis IMUs, power monitors, ToF, and magnetic encoders."},
    {"id": "displays", "name": "Displays", "description": "I2C OLEDs and high-speed SPI IPS TFT panels with verified driver libraries."},
    {"id": "actuators-motors", "name": "Actuators & Motors", "description": "Integrated 3-phase FOC motor drivers and silent stepper drivers."},
    {"id": "power", "name": "Power", "description": "USB-PD buck-boost converters, Li-Ion chargers, LDOs, and load MOSFETs."},
    {"id": "communication", "name": "Communication", "description": "Hardwired Ethernet, CAN-FD transceivers, and RS-485 bus interfaces."},
    {"id": "leds-addressable", "name": "LEDs & Addressable", "description": "Single-wire RGB LEDs and buffered high-current status rings."},
    {"id": "input", "name": "Input", "description": "Quadrature encoders, tactile switches, and debounced user controls."},
    {"id": "passives-discretes", "name": "Passives & Discretes", "description": "I2C pull-up networks, MLCC decoupling caps, and shunt resistors."},
]


@dataclass
class ComponentRecord:
    """Verified hardware component datasheet & firmware grounding record."""

    slug: str
    part_number: str
    name: str
    manufacturer: str
    category: str
    accent: str
    short_summary: str
    interface: str
    i2c_address: str | None
    voltage_range: str
    supply_v: float
    logic_v: float
    current_typ_ma: float
    current_peak_ma: float
    theta_ja_c_per_w: float
    max_junction_c: float
    package: str
    library_name: str
    library_include: str
    pinout: list[dict[str, str]]
    wiring: dict[str, list[dict[str, str]]]
    code_snippets: dict[str, str]
    rules_do: list[str]
    rules_dont: list[str]
    specs: list[dict[str, str]]
    common_mistakes: list[dict[str, str]]
    faqs: list[dict[str, str]]
    related_slugs: list[str] = field(default_factory=list)
    keywords: list[str] = field(default_factory=list)
    datasheet_url: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            "slug": self.slug,
            "part_number": self.part_number,
            "name": self.name,
            "manufacturer": self.manufacturer,
            "category": self.category,
            "accent": self.accent,
            "short_summary": self.short_summary,
            "interface": self.interface,
            "i2c_address": self.i2c_address,
            "voltage_range": self.voltage_range,
            "supply_v": self.supply_v,
            "logic_v": self.logic_v,
            "current_typ_ma": self.current_typ_ma,
            "current_peak_ma": self.current_peak_ma,
            "theta_ja_c_per_w": self.theta_ja_c_per_w,
            "max_junction_c": self.max_junction_c,
            "package": self.package,
            "library_name": self.library_name,
            "library_include": self.library_include,
            "pinout": self.pinout,
            "wiring": self.wiring,
            "code_snippets": self.code_snippets,
            "rules_do": self.rules_do,
            "rules_dont": self.rules_dont,
            "specs": self.specs,
            "common_mistakes": self.common_mistakes,
            "faqs": self.faqs,
            "related_slugs": self.related_slugs,
            "datasheet_url": self.datasheet_url,
        }

    def to_rag_chunk(self) -> str:
        """Compact grounded prompt snippet injected into NVIDIA NIM SLM context."""
        pins = "; ".join(f"{p['pin']} ({p['function']}, {p['type']})" for p in self.pinout[:6])
        dos = " | ".join(self.rules_do[:3])
        donts = " | ".join(self.rules_dont[:2])
        return (
            f"[{self.part_number}] {self.name} ({self.category})\n"
            f"  Interface: {self.interface}"
            + (f" | I2C Addr: {self.i2c_address}" if self.i2c_address else "")
            + f" | Supply: {self.voltage_range} (Logic {self.logic_v}V) | I_typ={self.current_typ_ma}mA, I_peak={self.current_peak_ma}mA\n"
            f"  PlatformIO Lib: \"{self.library_name}\" | Header: {self.library_include}\n"
            f"  Pins: {pins}\n"
            f"  DO: {dos}\n"
            f"  DON'T: {donts}"
        )


COMPONENTS: list[ComponentRecord] = [
    ComponentRecord(
        slug="esp32-c3-supermini",
        part_number="ESP32-C3FH4",
        name="ESP32-C3 Wi-Fi & BLE 5 MCU",
        manufacturer="Espressif Systems",
        category="microcontrollers",
        accent="coral",
        short_summary="Single-core 160 MHz RISC-V MCU with integrated 2.4 GHz Wi-Fi, BLE 5.0, USB-Serial/JTAG on GPIO18/GPIO19, and flexible I2C/SPI GPIO matrix.",
        interface="USB-CDC / I2C / SPI / UART",
        i2c_address=None,
        voltage_range="3.0V – 3.6V (5V USB via LDO)",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=42.0,
        current_peak_ma=335.0,
        theta_ja_c_per_w=42.0,
        max_junction_c=105.0,
        package="QFN-32 (5x5mm) / Module",
        library_name="espressif32 (Arduino Framework)",
        library_include="#include <Arduino.h>",
        pinout=[
            {"pin": "GPIO8", "function": "I2C SDA (recommended)", "type": "GPIO / I2C"},
            {"pin": "GPIO9", "function": "I2C SCL / Boot strapping (pull-up required)", "type": "GPIO / Boot"},
            {"pin": "GPIO6", "function": "SPI MOSI / Alt SDA", "type": "GPIO / SPI"},
            {"pin": "GPIO7", "function": "SPI SS / Alt SCL", "type": "GPIO / SPI"},
            {"pin": "GPIO18/19", "function": "Native USB D- / D+ (Serial/JTAG)", "type": "USB"},
            {"pin": "GPIO2", "function": "ADC1_CH2 / Strapping pin", "type": "ADC / Strapping"},
            {"pin": "3V3", "function": "3.3V Regulated Power Rail", "type": "Power"},
            {"pin": "GND", "function": "Common Ground Reference", "type": "Ground"},
        ],
        wiring={
            "Arduino Uno": [
                {"signal": "Note", "target": "Standalone MCU — pair directly with sensors over 3.3V buses"},
            ],
            "ESP32 DevKit V1": [
                {"signal": "SDA / SCL", "target": "GPIO8 / GPIO9 with 4.7k pull-up resistors to 3V3"},
                {"signal": "USB CDC", "target": "GPIO18 (D-) and GPIO19 (D+) directly to USB-C receptacle (22R series optional)"},
            ],
            "Raspberry Pi Pico": [
                {"signal": "UART Link", "target": "GPIO21 (TX) -> GP1 (RX), GPIO20 (RX) -> GP0 (TX), common GND"},
            ],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <Arduino.h>
#include <Wire.h>

constexpr int PIN_SDA = 8;
constexpr int PIN_SCL = 9;

void setup() {
  Serial.begin(115200);
  Wire.begin(PIN_SDA, PIN_SCL);
  Wire.setClock(100000);
  Serial.println("[ESP32-C3] I2C Bus Ready");
}

void loop() {
  delay(1000);
}""",
            "Arduino Uno": """// Use ESP32-C3 directly in PlatformIO with board = esp32-c3-devkitm-1""",
            "Raspberry Pi Pico": """// Use ESP32-C3 directly in PlatformIO with board = esp32-c3-devkitm-1""",
        },
        rules_do=[
            "Add 10 uF + 100 nF ceramic decoupling close to VDD3P3 pins to absorb 335 mA Wi-Fi TX bursts.",
            "Keep GPIO9 pulled high at boot for normal SPI flash execution mode (pull low only during UART/USB bootloader entry).",
            "Always specify Wire.begin(SDA, SCL) explicitly on ESP32-C3.",
        ],
        rules_dont=[
            "Never drive ESP32-C3 GPIO pins with 5V signals; pins are 3.3V only.",
            "Never leave EN/CHIP_PU floating; use a 10 kOhm pull-up to 3V3 and 1 uF cap to GND.",
        ],
        specs=[
            {"label": "CPU Core", "value": "32-bit RISC-V @ 160 MHz", "cite": "Espressif ESP32-C3 Datasheet v1.9"},
            {"label": "SRAM / Flash", "value": "400 KB SRAM / 4 MB embedded", "cite": "Sec. 1.2 Features"},
            {"label": "RF TX Peak Current", "value": "335 mA @ 802.11b +20 dBm", "cite": "Sec. 4.6 Current Consumption"},
            {"label": "Logic Level", "value": "3.3 V LVCMOS (non-5V tolerant)", "cite": "Absolute Max Ratings"},
        ],
        common_mistakes=[
            {"title": "Missing USB CDC flag in PlatformIO", "detail": "On ESP32-C3 native USB, Serial prints disappear unless -DARDUINO_USB_CDC_ON_BOOT=1 is enabled in build_flags."},
            {"title": "Under-rated LDO brownout on Wi-Fi init", "detail": "Using a 150 mA LDO causes Brownout Detector resets during RF calibration; size LDO >= 500 mA."},
        ],
        faqs=[
            {"q": "Which pins should I use for I2C on ESP32-C3?", "a": "GPIO8 (SDA) and GPIO9 (SCL) or GPIO6/GPIO7 work cleanly; initialize explicitly via Wire.begin(sda, scl)."},
            {"q": "Does ESP32-C3 need an external CP2102 USB bridge?", "a": "No. Native USB-Serial/JTAG on GPIO18/GPIO19 allows direct USB-C flashing and logging."},
        ],
        related_slugs=["scd41-co2-sensor", "sht40-temp-humidity", "ssd1306-oled-128x64", "ap2112k-3v3-ldo"],
        keywords=["esp32", "esp32-c3", "wifi", "ble", "risc-v", "monitor", "co2", "iot", "mcu"],
        datasheet_url="https://www.espressif.com/documentation/esp32-c3_datasheet_en.pdf",
    ),
    ComponentRecord(
        slug="scd41-co2-sensor",
        part_number="SCD41-D-R2",
        name="Sensirion SCD41 CO₂ Sensor",
        manufacturer="Sensirion",
        category="sensors",
        accent="mint",
        short_summary="True photoacoustic NDIR CO₂ sensor (400–5000 ppm) with integrated SHT4x-class temperature & humidity compensation over I2C address 0x62.",
        interface="I2C (up to 400 kHz, clock stretching unused)",
        i2c_address="0x62",
        voltage_range="2.4V – 5.5V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=18.0,
        current_peak_ma=205.0,
        theta_ja_c_per_w=65.0,
        max_junction_c=70.0,
        package="DFN-20 (10.1 x 10.1 x 6.5 mm)",
        library_name="sensirion/Sensirion I2C SCD4x@^0.4.0",
        library_include="#include <SensirionI2CScd4x.h>",
        pinout=[
            {"pin": "VDD / VDDH", "function": "2.4V–5.5V Sensor & IR Emitter Supply", "type": "Power"},
            {"pin": "GND", "function": "Common Ground Reference", "type": "Ground"},
            {"pin": "SDA", "function": "I2C Bidirectional Data (0x62)", "type": "I2C Data"},
            {"pin": "SCL", "function": "I2C Clock Input (pull-up required)", "type": "I2C Clock"},
        ],
        wiring={
            "Arduino Uno": [
                {"signal": "VDD", "target": "5V or 3.3V (add 10 uF bulk cap right at VDDH)"},
                {"signal": "GND", "target": "GND"},
                {"signal": "SDA", "target": "A4 (SDA) with 4.7k pull-up"},
                {"signal": "SCL", "target": "A5 (SCL) with 4.7k pull-up"},
            ],
            "ESP32 DevKit V1": [
                {"signal": "VDD", "target": "3V3 (ensure LDO supplies >= 250 mA peak)"},
                {"signal": "GND", "target": "GND"},
                {"signal": "SDA", "target": "GPIO21 (or GPIO6/GPIO8 on C3)"},
                {"signal": "SCL", "target": "GPIO22 (or GPIO7/GPIO9 on C3)"},
            ],
            "Raspberry Pi Pico": [
                {"signal": "VDD", "target": "3V3(OUT)"},
                {"signal": "GND", "target": "GND"},
                {"signal": "SDA", "target": "GP4 (I2C0 SDA)"},
                {"signal": "SCL", "target": "GP5 (I2C0 SCL)"},
            ],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <Arduino.h>
#include <Wire.h>
#include <SensirionI2CScd4x.h>

SensirionI2CScd4x scd4x;

void setup() {
  Serial.begin(115200);
  Wire.begin(6, 7);
  scd4x.begin(Wire);
  scd4x.stopPeriodicMeasurement();
  delay(500);
  uint16_t err = scd4x.startPeriodicMeasurement();
  if (err) Serial.printf("SCD41 start error: %u\\n", err);
}

void loop() {
  uint16_t co2 = 0;
  float temp = 0.0f, hum = 0.0f;
  bool ready = false;
  if (scd4x.getDataReadyFlag(ready) == 0 && ready) {
    if (scd4x.readMeasurement(co2, temp, hum) == 0 && co2 > 0) {
      Serial.printf("CO2: %u ppm | Temp: %.2f C | RH: %.1f %%\\n", co2, temp, hum);
    }
  }
  delay(500);
}""",
            "Arduino Uno": """#include <Wire.h>
#include <SensirionI2CScd4x.h>
SensirionI2CScd4x scd4x;
void setup() {
  Serial.begin(115200);
  Wire.begin();
  scd4x.begin(Wire);
  scd4x.stopPeriodicMeasurement();
  scd4x.startPeriodicMeasurement();
}
void loop() {
  uint16_t co2; float t, h; bool ready = false;
  if (!scd4x.getDataReadyFlag(ready) && ready && !scd4x.readMeasurement(co2, t, h)) {
    Serial.println(co2);
  }
  delay(5000);
}""",
            "Raspberry Pi Pico": """#include <Wire.h>
#include <SensirionI2CScd4x.h>
SensirionI2CScd4x scd4x;
void setup() {
  Serial.begin(115200);
  Wire.setSDA(4); Wire.setSCL(5); Wire.begin();
  scd4x.begin(Wire);
  scd4x.startPeriodicMeasurement();
}
void loop() {
  uint16_t co2; float t, h;
  if (scd4x.readMeasurement(co2, t, h) == 0) Serial.println(co2);
  delay(5000);
}""",
        },
        rules_do=[
            "Place 100 nF + 10 uF ceramic decoupling right next to VDD/VDDH to handle 205 mA IR LED pulses every 5 seconds.",
            "Call stopPeriodicMeasurement() and wait 500 ms before issuing startPeriodicMeasurement() or serial reads.",
            "Keep SCD41 thermally isolated from MCU/charger heat sources or set temperature offset via setTemperatureOffset().",
        ],
        rules_dont=[
            "Never query measurements more frequently than 5 seconds in standard periodic mode without checking getDataReadyFlag().",
            "Never route high-current traces under the SCD41 acoustic membrane or cover the top dust filter.",
        ],
        specs=[
            {"label": "Measurement Range", "value": "400 – 5000 ppm (SCD41)", "cite": "Sensirion SCD4x Datasheet v1.4"},
            {"label": "Accuracy", "value": "±(40 ppm + 5% MV) (400–5000 ppm)", "cite": "Table 1 Specifications"},
            {"label": "Peak Pulse Current", "value": "205 mA @ 3.3V (IR LED pulse)", "cite": "Electrical Spec"},
            {"label": "I2C Address", "value": "0x62 (fixed)", "cite": "Sec. 3 I2C Communication"},
        ],
        common_mistakes=[
            {"title": "Forgotten stopPeriodicMeasurement() on soft reset", "detail": "Most commands return NACK if periodic mode is still running after MCU reboot; stop and delay 500 ms in setup()."},
            {"title": "Self-heating skewed temperature readings", "detail": "Mounting SCD41 next to a linear LDO or ESP32 RF shield elevates internal temp by 3–6°C."},
        ],
        faqs=[
            {"q": "Is 0x62 configurable on SCD41?", "a": "No, SCD41 has a fixed 7-bit I2C address 0x62."},
            {"q": "Why does reading fail immediately after power-on?", "a": "SCD41 takes 5 seconds per periodic sample interval; poll getDataReadyFlag() before calling readMeasurement()."},
        ],
        related_slugs=["sht40-temp-humidity", "ssd1306-oled-128x64", "esp32-c3-supermini"],
        keywords=["scd41", "co2", "carbon dioxide", "air quality", "sensirion", "i2c", "0x62"],
        datasheet_url="https://sensirion.com/products/catalog/SCD41/",
    ),
    ComponentRecord(
        slug="sht40-temp-humidity",
        part_number="SHT40-AD1B",
        name="Sensirion SHT40 Temp & Humidity Sensor",
        manufacturer="Sensirion",
        category="sensors",
        accent="sky",
        short_summary="High-accuracy digital temperature (±0.2°C) and relative humidity (±1.8% RH) sensor on I2C 0x44 with sub-microamp sleep current.",
        interface="I2C (up to 1 MHz)",
        i2c_address="0x44",
        voltage_range="1.08V – 3.6V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=0.45,
        current_peak_ma=5.0,
        theta_ja_c_per_w=110.0,
        max_junction_c=125.0,
        package="DFN-4 (1.5 x 1.5 mm)",
        library_name="sensirion/Sensirion I2C SHT4x@^1.0.0",
        library_include="#include <SensirionI2CSht4x.h>",
        pinout=[
            {"pin": "VDD", "function": "1.08V–3.6V Regulated Supply (NOT 5V tolerant)", "type": "Power"},
            {"pin": "GND", "function": "Ground Reference", "type": "Ground"},
            {"pin": "SDA", "function": "I2C Data (0x44)", "type": "I2C Data"},
            {"pin": "SCL", "function": "I2C Clock", "type": "I2C Clock"},
        ],
        wiring={
            "Arduino Uno": [
                {"signal": "VDD", "target": "3.3V ONLY (needs 5V->3.3V level shifter for Uno SDA/SCL)"},
                {"signal": "SDA / SCL", "target": "A4 / A5 via bidirectional BSS138 level shifter"},
            ],
            "ESP32 DevKit V1": [
                {"signal": "VDD", "target": "3V3"},
                {"signal": "SDA / SCL", "target": "GPIO6 / GPIO7 (shared I2C bus with 4.7k pull-ups)"},
            ],
            "Raspberry Pi Pico": [
                {"signal": "VDD", "target": "3V3(OUT)"},
                {"signal": "SDA / SCL", "target": "GP4 / GP5"},
            ],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <SensirionI2CSht4x.h>
SensirionI2CSht4x sht4x;
void setup() {
  Wire.begin(6, 7);
  sht4x.begin(Wire);
}
void loop() {
  float t = 0, rh = 0;
  sht4x.measureHighPrecision(t, rh);
  delay(1000);
}""",
            "Arduino Uno": """// Connect via 3.3V logic level shifter to Wire""",
            "Raspberry Pi Pico": """#include <SensirionI2CSht4x.h>""",
        },
        rules_do=[
            "Place thermal relief cutouts around SHT40 on the PCB to block conductive heat from voltage regulators.",
            "Pair 4.7 kOhm I2C pull-ups cleanly to 3.3V when sharing the bus with SCD41 (0x62) and SSD1306 (0x3C).",
        ],
        rules_dont=[
            "Never power bare SHT40 from 5V — absolute max VDD is 3.6V.",
        ],
        specs=[
            {"label": "RH / Temp Accuracy", "value": "±1.8% RH / ±0.2°C", "cite": "Sensirion SHT4x Datasheet"},
            {"label": "Supply Voltage", "value": "1.08V – 3.6V", "cite": "Abs Max Ratings"},
            {"label": "I2C Address", "value": "0x44 (AD1B variant)", "cite": "Ordering Code"},
        ],
        common_mistakes=[
            {"title": "Direct 5V wiring", "detail": "Connecting bare SHT40 VDD to 5V permanently damages the silicon sensor."},
        ],
        faqs=[
            {"q": "Can SHT40 share the same I2C bus with SCD41?", "a": "Yes! SHT40 uses 0x44 and SCD41 uses 0x62 with zero address collision."},
        ],
        related_slugs=["scd41-co2-sensor", "esp32-c3-supermini", "ssd1306-oled-128x64"],
        keywords=["sht40", "temperature", "humidity", "sensirion", "i2c", "0x44"],
        datasheet_url="https://sensirion.com/products/catalog/SHT40/",
    ),
    ComponentRecord(
        slug="ssd1306-oled-128x64",
        part_number="SSD1306-0.96-I2C",
        name="0.96\" SSD1306 OLED Display (128×64)",
        manufacturer="Solomon Systech / Generic",
        category="displays",
        accent="butter",
        short_summary="Crisp monochrome 128×64 OLED display with integrated charge pump, I2C address 0x3C, and ultra-fast 400 kHz framebuffer refresh.",
        interface="I2C (400 kHz)",
        i2c_address="0x3C",
        voltage_range="3.3V – 5.0V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=14.0,
        current_peak_ma=28.0,
        theta_ja_c_per_w=75.0,
        max_junction_c=85.0,
        package="0.96\" PCB Module (4-pin I2C)",
        library_name="adafruit/Adafruit SSD1306@^2.5.10",
        library_include="#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>",
        pinout=[
            {"pin": "VCC", "function": "3.3V–5V Power Input", "type": "Power"},
            {"pin": "GND", "function": "Ground", "type": "Ground"},
            {"pin": "SCL", "function": "I2C Clock", "type": "I2C Clock"},
            {"pin": "SDA", "function": "I2C Data (0x3C)", "type": "I2C Data"},
        ],
        wiring={
            "Arduino Uno": [
                {"signal": "VCC / GND", "target": "5V / GND"},
                {"signal": "SDA / SCL", "target": "A4 / A5"},
            ],
            "ESP32 DevKit V1": [
                {"signal": "VCC / GND", "target": "3V3 / GND"},
                {"signal": "SDA / SCL", "target": "GPIO6 / GPIO7"},
            ],
            "Raspberry Pi Pico": [
                {"signal": "VCC / GND", "target": "3V3 / GND"},
                {"signal": "SDA / SCL", "target": "GP4 / GP5"},
            ],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 oled(128, 64, &Wire, -1);
void setup() {
  Wire.begin(6, 7);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setCursor(0, 0);
  oled.println("CO2: 418 ppm");
  oled.display();
}
void loop() {}""",
            "Arduino Uno": """// Standard oled.begin(SSD1306_SWITCHCAPVCC, 0x3C)""",
            "Raspberry Pi Pico": """// Wire.setSDA(4); Wire.setSCL(5); Wire.begin();""",
        },
        rules_do=[
            "Always pass SSD1306_SWITCHCAPVCC unless you supply an external 7.5V panel voltage.",
            "Call oled.display() after drawing; Adafruit_SSD1306 buffers pixels in MCU RAM.",
        ],
        rules_dont=[
            "Never instantiate two SSD1306 objects at 0x3C without an I2C mux.",
        ],
        specs=[
            {"label": "Resolution", "value": "128 × 64 pixels monochrome", "cite": "SSD1306 Rev 1.1"},
            {"label": "I2C Address", "value": "0x3C (or 0x3D via SA0 resistor)", "cite": "Module PCB"},
            {"label": "Framebuffer RAM", "value": "1,024 bytes", "cite": "Adafruit_SSD1306"},
        ],
        common_mistakes=[
            {"title": "Forgetting display.display()", "detail": "Graphics primitives draw into RAM only; screen stays blank until display() flushes over I2C."},
        ],
        faqs=[
            {"q": "Why does my screen show static noise?", "a": "Height parameter mismatch (64 vs 32) or wrong I2C address (0x3C vs 0x3D)."},
        ],
        related_slugs=["esp32-c3-supermini", "scd41-co2-sensor", "sht40-temp-humidity"],
        keywords=["oled", "ssd1306", "display", "screen", "128x64", "0x3c"],
        datasheet_url="https://cdn-shop.adafruit.com/datasheets/UG-2864HSWEG01.pdf",
    ),
    ComponentRecord(
        slug="rp2040-pico",
        part_number="RP2040",
        name="Raspberry Pi RP2040 Dual Cortex-M0+",
        manufacturer="Raspberry Pi",
        category="microcontrollers",
        accent="mint",
        short_summary="Dual-core ARM Cortex-M0+ MCU at 133 MHz with 264 KB SRAM, 8 programmable PIO state machines, USB 1.1 PHY, and 2x I2C/SPI/UART.",
        interface="USB / PIO / I2C / SPI / PWM",
        i2c_address=None,
        voltage_range="1.8V – 3.3V I/O (Pico VSYS 1.8–5.5V)",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=28.0,
        current_peak_ma=95.0,
        theta_ja_c_per_w=48.0,
        max_junction_c=105.0,
        package="QFN-56 (7x7mm) / Pico DIP-40",
        library_name="earlephilhower/arduino-pico",
        library_include="#include <Arduino.h>",
        pinout=[
            {"pin": "GP4 / GP5", "function": "I2C0 SDA / SCL (default)", "type": "I2C"},
            {"pin": "GP16-19", "function": "SPI0 RX/CSn/SCK/TX", "type": "SPI"},
            {"pin": "GP26-28", "function": "12-bit ADC0-ADC2", "type": "ADC"},
            {"pin": "3V3", "function": "Buck-Boost 3.3V Rail", "type": "Power"},
        ],
        wiring={
            "Raspberry Pi Pico": [
                {"signal": "I2C0", "target": "Wire.setSDA(4); Wire.setSCL(5); Wire.begin();"},
                {"signal": "SPI0", "target": "MISO=GP16, CS=GP17, SCK=GP18, MOSI=GP19"},
            ],
            "ESP32 DevKit V1": [{"signal": "Note", "target": "Both are 3.3V logic compatible"}],
            "Arduino Uno": [{"signal": "Note", "target": "RP2040 GPIO is strictly 3.3V"}],
        },
        code_snippets={
            "Raspberry Pi Pico": """#include <Arduino.h>
#include <Wire.h>
void setup() {
  Serial.begin(115200);
  Wire.setSDA(4);
  Wire.setSCL(5);
  Wire.begin();
}
void loop() { delay(500); }""",
            "ESP32 DevKit V1": """// PlatformIO board = pico""",
            "Arduino Uno": """// PlatformIO board = pico""",
        },
        rules_do=[
            "Use external QSPI flash (W25Q16/W25Q128) and a 12 MHz crystal with 27R USB D+/D- series termination.",
            "Keep analog signals under 3.3V; ADC inputs do not have 5V tolerance.",
        ],
        rules_dont=[
            "Never omit RUN pull-up or flash CS pull-up on custom RP2040 PCBs.",
        ],
        specs=[
            {"label": "Architecture", "value": "Dual ARM Cortex-M0+ @ 133 MHz", "cite": "RP2040 Datasheet Sec. 1"},
            {"label": "PIO State Machines", "value": "8 independent PIO cores", "cite": "Sec. 3 PIO"},
            {"label": "SRAM", "value": "264 KB multi-bank", "cite": "Sec. 2.6"},
        ],
        common_mistakes=[
            {"title": "ADC reference noise", "detail": "Filter ADC_VREF (3.3V) with an RC filter or LM4040 3.0V shunt reference for precision bench supplies."},
        ],
        faqs=[
            {"q": "Why use RP2040 for a USB-C bench power supply?", "a": "PIO state machines, deterministic PWM, native USB-CDC SCPI/web UI, and dual-core loop separation."},
        ],
        related_slugs=["tps55289-buck-boost", "ina228-power-monitor", "ec11-rotary-encoder"],
        keywords=["rp2040", "pico", "bench supply", "usb-c", "macro pad", "keyboard", "pio"],
        datasheet_url="https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf",
    ),
    ComponentRecord(
        slug="tps55289-buck-boost",
        part_number="TPS55289QWRYQRQ1",
        name="TI TPS55289 36V 8A I2C Buck-Boost",
        manufacturer="Texas Instruments",
        category="power",
        accent="butter",
        short_summary="Synchronous 4-switch buck-boost converter programmable from 0.8V to 22V in 20 mV steps over I2C (0x74), ideal for USB-PD programmable bench supplies.",
        interface="I2C (0x74 / 0x75)",
        i2c_address="0x74",
        voltage_range="3.0V – 36V Input",
        supply_v=5.0,
        logic_v=3.3,
        current_typ_ma=2.2,
        current_peak_ma=8000.0,
        theta_ja_c_per_w=34.0,
        max_junction_c=150.0,
        package="VQFN-HR-18 (3.5 x 3.5 mm)",
        library_name="Wire.h (Custom Register Map 0x00-0x07)",
        library_include="#include <Wire.h>",
        pinout=[
            {"pin": "VIN", "function": "3V–36V Power Input", "type": "Power"},
            {"pin": "VOUT", "function": "Programmable Output 0.8V–22V", "type": "Power"},
            {"pin": "SDA / SCL", "function": "I2C Control Bus (0x74)", "type": "I2C"},
            {"pin": "VCC", "function": "Internal 5V LDO Gate Drive", "type": "Power"},
        ],
        wiring={
            "Raspberry Pi Pico": [
                {"signal": "SDA / SCL", "target": "GP4 / GP5 (pull-up to 3.3V)"},
                {"signal": "ISP / ISN", "target": "Across 10 mOhm shunt for programmable CC current limit"},
            ],
            "ESP32 DevKit V1": [{"signal": "SDA / SCL", "target": "GPIO21 / GPIO22"}],
            "Arduino Uno": [{"signal": "SDA / SCL", "target": "A4 / A5 via 3.3V level shifter"}],
        },
        code_snippets={
            "Raspberry Pi Pico": """#include <Wire.h>
constexpr uint8_t TPS55289_ADDR = 0x74;
void setOutputVoltageMv(uint16_t mv) {
  uint16_t code = (mv - 800) / 10; // internal VREF step
  Wire.beginTransmission(TPS55289_ADDR);
  Wire.write(0x00); // VREF_L
  Wire.write(code & 0xFF);
  Wire.write((code >> 8) & 0x07);
  Wire.endTransmission();
}""",
            "ESP32 DevKit V1": """// Identical I2C register write at 0x74""",
            "Arduino Uno": """// Identical I2C register write at 0x74""",
        },
        rules_do=[
            "Keep high-di/dt SW1/SW2 buck-boost loop tightly routed on top layer with solid PGND copper pour.",
            "Program soft output enable bit (OE) only after setting valid VREF registers and OCP limit.",
        ],
        rules_dont=[
            "Never exceed 40V absolute max on VIN or SW nodes (use 4.7R + 1nF snubber if ringing > 36V).",
        ],
        specs=[
            {"label": "Output Voltage", "value": "0.8V – 22V (I2C programmable)", "cite": "TI TPS55289 Datasheet"},
            {"label": "Switch Current Limit", "value": "Up to 8 A average inductor current", "cite": "Sec. 7.3"},
            {"label": "Efficiency", "value": "> 96% typical @ 20V / 3A", "cite": "Efficiency Curves"},
        ],
        common_mistakes=[
            {"title": "Forgetting MODE register OE bit", "detail": "VOUT remains disabled until bit 7 of register 0x06 (MODE) is written HIGH."},
        ],
        faqs=[
            {"q": "What is the I2C address of TPS55289?", "a": "0x74 default (or 0x75 when MODE pin strapped)."},
        ],
        related_slugs=["rp2040-pico", "ina228-power-monitor", "si2301cds-pfet"],
        keywords=["tps55289", "buck-boost", "bench supply", "power supply", "usb-pd", "dc-dc"],
        datasheet_url="https://www.ti.com/product/TPS55289",
    ),
    ComponentRecord(
        slug="ina228-power-monitor",
        part_number="INA228AQDGSRQ1",
        name="TI INA228 85V 20-Bit I2C Power Monitor",
        manufacturer="Texas Instruments",
        category="sensors",
        accent="mint",
        short_summary="Ultra-precise 20-bit delta-sigma current, bus voltage (up to 85V), power, energy, and charge monitor with 1 uV/bit shunt resolution.",
        interface="I2C (0x40 – 0x4F)",
        i2c_address="0x40",
        voltage_range="2.7V – 5.5V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=0.64,
        current_peak_ma=1.0,
        theta_ja_c_per_w=92.0,
        max_junction_c=150.0,
        package="VSSOP-10",
        library_name="robtillaart/INA228@^0.2.2",
        library_include="#include <INA228.h>",
        pinout=[
            {"pin": "IN+ / IN-", "function": "Kelvin Differential Shunt Sense", "type": "Analog Sense"},
            {"pin": "VBUS", "function": "0–85V Bus Voltage Sense", "type": "Analog Sense"},
            {"pin": "SDA / SCL", "function": "I2C Interface (0x40)", "type": "I2C"},
        ],
        wiring={
            "Raspberry Pi Pico": [{"signal": "SDA / SCL", "target": "GP4 / GP5 (3.3V)"}],
            "ESP32 DevKit V1": [{"signal": "SDA / SCL", "target": "GPIO6 / GPIO7 (3.3V)"}],
            "Arduino Uno": [{"signal": "SDA / SCL", "target": "A4 / A5 (5V compatible VS)"}],
        },
        code_snippets={
            "Raspberry Pi Pico": """#include <INA228.h>
INA228 ina(0x40);
void setup() {
  Wire.setSDA(4); Wire.setSCL(5); Wire.begin();
  ina.begin();
  ina.setMaxCurrentShunt(10.0, 0.010); // 10A max, 10 mOhm shunt
}""",
            "ESP32 DevKit V1": """#include <INA228.h>""",
            "Arduino Uno": """#include <INA228.h>""",
        },
        rules_do=["Route IN+ and IN- as differential Kelvin sense traces directly from inner shunt pads."],
        rules_dont=["Never put high current load traces through IN+/IN- vias."],
        specs=[
            {"label": "ADC Resolution", "value": "20-bit Delta-Sigma", "cite": "TI INA228 Datasheet"},
            {"label": "Common-Mode Bus", "value": "-0.3V to +85V", "cite": "Abs Max Ratings"},
        ],
        common_mistakes=[
            {"title": "Wrong SHUNT_CAL constant", "detail": "Leaving calibration register at default 0x1000 causes getCurrent() to read 0."},
        ],
        faqs=[{"q": "Why INA228 instead of INA219?", "a": "20-bit resolution captures uA sleep current and multi-amp peaks without changing ranges."}],
        related_slugs=["tps55289-buck-boost", "rp2040-pico"],
        keywords=["ina228", "current", "voltage", "power monitor", "bench supply", "bms"],
        datasheet_url="https://www.ti.com/product/INA228",
    ),
    ComponentRecord(
        slug="stm32f405rgt6",
        part_number="STM32F405RGT6",
        name="STM32F405RGT6 Flight & Control MCU",
        manufacturer="STMicroelectronics",
        category="microcontrollers",
        accent="coral",
        short_summary="ARM Cortex-M4F 168 MHz MCU with single-precision FPU, DSP instructions, 1 MB Flash, 3x SPI up to 42 MHz, and hardware PID/DShot DMA timers.",
        interface="SPI / I2C / UART / CAN / USB-FS",
        i2c_address=None,
        voltage_range="1.8V – 3.6V (3.3V nominal)",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=48.0,
        current_peak_ma=110.0,
        theta_ja_c_per_w=46.0,
        max_junction_c=105.0,
        package="LQFP-64 (10 x 10 mm)",
        library_name="ststm32 (Arduino / HAL)",
        library_include="#include <Arduino.h>\n#include <SPI.h>",
        pinout=[
            {"pin": "PA5/6/7", "function": "SPI1 SCK/MISO/MOSI (High-Speed IMU)", "type": "SPI"},
            {"pin": "PA11/12", "function": "USB OTG FS DM/DP", "type": "USB"},
            {"pin": "PB6/7", "function": "I2C1 SCL/SDA / DShot Timer4", "type": "I2C / Timer"},
            {"pin": "BOOT0", "function": "Boot mode select (10k pull-down)", "type": "Boot"},
        ],
        wiring={
            "Arduino Uno": [{"signal": "Note", "target": "Dedicated STM32 flight controller MCU"}],
            "ESP32 DevKit V1": [{"signal": "UART Link", "target": "USART3 TX/RX (PB10/PB11) for ExpressLRS / MAVLink"}],
            "Raspberry Pi Pico": [{"signal": "SPI", "target": "Dedicated SPI1 DMA to ICM-42688-P IMU"}],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <Arduino.h>
#include <SPI.h>
// Target STM32F405RGT6 flight controller loop at 3.2 kHz
void setup() {
  Serial.begin(115200);
  SPI.begin();
}
void loop() {}""",
            "Arduino Uno": """// Use env:genericSTM32F405RG in PlatformIO""",
            "Raspberry Pi Pico": """// Use env:genericSTM32F405RG in PlatformIO""",
        },
        rules_do=[
            "Place 2.2 uF low-ESR ceramic capacitors on VCAP_1 (pin 31) and VCAP_2 (pin 47) — mandatory for internal 1.2V core regulator.",
            "Pull BOOT0 down with a 10 kOhm resistor; connect a tactile button to 3.3V for USB DFU recovery.",
        ],
        rules_dont=[
            "Never omit the VCAP capacitors or the core regulator oscillates and fails to start.",
        ],
        specs=[
            {"label": "Core / FPU", "value": "Cortex-M4F @ 168 MHz (210 DMIPS)", "cite": "STM32F405 Datasheet"},
            {"label": "Flash / SRAM", "value": "1 MB Flash / 192 KB SRAM", "cite": "Memory Map"},
        ],
        common_mistakes=[
            {"title": "Missing VCAP_1 / VCAP_2 2.2uF caps", "detail": "First-time custom STM32F405 boards fail to boot or enumerate SWD without both 2.2uF core bypass caps."},
        ],
        faqs=[{"q": "Why STM32F405 for 5-inch FPV quads?", "a": "Native Betaflight/ArduPilot target support, hardware FPU for 8 kHz gyro PID, and abundant DMA channels for bidirectional DShot."}],
        related_slugs=["icm42688p-imu", "drv8316c-foc-driver", "ap2112k-3v3-ldo"],
        keywords=["stm32f405", "drone", "quad", "fpv", "flight controller", "betaflight", "imu"],
        datasheet_url="https://www.st.com/en/microcontrollers-microprocessors/stm32f405rg.html",
    ),
    ComponentRecord(
        slug="icm42688p-imu",
        part_number="ICM-42688-P",
        name="TDK InvenSense ICM-42688-P 6-Axis IMU",
        manufacturer="TDK InvenSense",
        category="sensors",
        accent="coral",
        short_summary="Precision 6-axis MEMS gyro + accelerometer with 24 MHz SPI interface, low-noise 2.8 mdps/sqrt(Hz), and external clock sync input.",
        interface="SPI (up to 24 MHz) / I2C (0x68)",
        i2c_address="0x68",
        voltage_range="1.71V – 3.6V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=0.88,
        current_peak_ma=1.5,
        theta_ja_c_per_w=70.0,
        max_junction_c=85.0,
        package="LGA-14 (2.5 x 3.0 mm)",
        library_name="bolderflight/Bolder Flight Systems InvenSense IMU@^1.0.4",
        library_include="#include <ICM42688.h>",
        pinout=[
            {"pin": "VDD / VDDIO", "function": "1.8V–3.3V Core & Digital IO", "type": "Power"},
            {"pin": "SCLK / SDI / SDO / CS", "function": "24 MHz 4-Wire SPI", "type": "SPI"},
            {"pin": "INT1", "function": "Data-Ready Hardware Interrupt", "type": "Interrupt"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SPI", "target": "SCK=18, MISO=19, MOSI=23, CS=5"}],
            "Raspberry Pi Pico": [{"signal": "SPI0", "target": "SCK=GP18, MISO=GP16, MOSI=GP19, CS=GP17"}],
            "Arduino Uno": [{"signal": "Note", "target": "Use 3.3V logic translation on CS/SCK/MOSI"}],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <ICM42688.h>
ICM42688 imu(SPI, 5);
void setup() {
  Serial.begin(115200);
  if (imu.begin() < 0) Serial.println("IMU fail");
}""",
            "Raspberry Pi Pico": """#include <ICM42688.h>""",
            "Arduino Uno": """#include <ICM42688.h>""",
        },
        rules_do=["Power ICM-42688-P from a quiet dedicated LDO with 100 nF + 2.2 uF bypass caps right at pin 8/5."],
        rules_dont=["Never share the gyro LDO directly with high-noise ESC BEC switching rails."],
        specs=[
            {"label": "Gyro Noise Density", "value": "2.8 mdps/sqrt(Hz)", "cite": "TDK ICM-42688-P Rev 1.6"},
            {"label": "Max SPI Clock", "value": "24 MHz", "cite": "Sec. 4.4"},
        ],
        common_mistakes=[{"title": "Slow I2C polling during 4kHz PID", "detail": "Always use 4-wire SPI >= 8 MHz and hardware INT1 DRDY for flight loops."}],
        faqs=[{"q": "Should CS be pulled up?", "a": "Yes, a 10 kOhm pull-up to VDDIO prevents floating bus glitches during MCU reset."}],
        related_slugs=["stm32f405rgt6", "ap2112k-3v3-ldo"],
        keywords=["icm42688", "imu", "gyro", "accelerometer", "drone", "fpv", "robotics"],
        datasheet_url="https://product.tdk.com/en/search/sensor/mortion-inertial/imu/info?part_no=ICM-42688-P",
    ),
    ComponentRecord(
        slug="drv8316c-foc-driver",
        part_number="DRV8316CRRGFR",
        name="TI DRV8316C 40V 8A FOC BLDC Driver",
        manufacturer="Texas Instruments",
        category="actuators-motors",
        accent="coral",
        short_summary="Integrated 3-phase 40V MOSFET gate+stage driver with 8A peak phase current, 3x integrated current-sense amplifiers, 3.3V buck, and SPI diagnostics.",
        interface="3x/6x PWM + SPI Diagnostics",
        i2c_address=None,
        voltage_range="4.5V – 35V VM",
        supply_v=24.0,
        logic_v=3.3,
        current_typ_ma=8.5,
        current_peak_ma=4000.0,
        theta_ja_c_per_w=32.0,
        max_junction_c=150.0,
        package="VQFN-40 (5 x 7 mm)",
        library_name="askuric/Simple FOC@^2.3.4",
        library_include="#include <SimpleFOC.h>",
        pinout=[
            {"pin": "VM", "function": "4.5V–35V Motor Bus Supply", "type": "Power"},
            {"pin": "OUTA/B/C", "function": "3-Phase Half-Bridge Motor Outputs", "type": "Power Out"},
            {"pin": "INHA/B/C", "function": "3-Phase PWM Inputs (3.3V)", "type": "PWM"},
            {"pin": "SOA/B/C", "function": "Inline Current Sense Outputs", "type": "Analog"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "3-PWM + CSA", "target": "INHA=GPIO25, INHB=GPIO26, INHC=GPIO27, ADC CSA"}],
            "Raspberry Pi Pico": [{"signal": "3-PWM", "target": "GP10/GP11/GP12"}],
            "Arduino Uno": [{"signal": "3-PWM", "target": "Pins 9/10/11 via 3.3V logic interface"}],
        },
        code_snippets={
            "ESP32 DevKit V1": """#include <SimpleFOC.h>
BLDCMotor motor = BLDCMotor(7);
BLDCDriver3PWM driver = BLDCDriver3PWM(25, 26, 27, 14);
void setup() {
  driver.voltage_power_supply = 24;
  driver.init();
  motor.linkDriver(&driver);
  motor.init();
}""",
            "Raspberry Pi Pico": """#include <SimpleFOC.h>""",
            "Arduino Uno": """#include <SimpleFOC.h>""",
        },
        rules_do=[
            "Place 100 uF electrolytic + 10 uF X7R ceramic bulk caps directly across VM and PGND.",
            "Stitch the bottom thermal pad with >= 9 thermal vias to inner/bottom copper plane.",
        ],
        rules_dont=["Never disconnect a spinning phase under full inductive load without TVS bus clamping."],
        specs=[
            {"label": "Integrated RDS(on)", "value": "95 mOhm HS+LS total", "cite": "TI DRV8316C Datasheet"},
            {"label": "Peak Phase Current", "value": "8 A", "cite": "Sec. 6.3"},
        ],
        common_mistakes=[{"title": "Unlocked SPI write protection", "detail": "Write unlock bits before updating DRV8316 OCP/gain registers over SPI."}],
        faqs=[{"q": "Does DRV8316C need external MOSFETs?", "a": "No, all six power MOSFETs and current sense shunts are integrated on-die."}],
        related_slugs=["stm32g431cb", "as5048a-encoder"],
        keywords=["drv8316", "foc", "bldc", "servo", "motor", "robot joint", "actuator"],
        datasheet_url="https://www.ti.com/product/DRV8316C",
    ),
    ComponentRecord(
        slug="stm32g431cb",
        part_number="STM32G431CBU6",
        name="STM32G431CB Mixed-Signal Motor MCU",
        manufacturer="STMicroelectronics",
        category="microcontrollers",
        accent="mint",
        short_summary="170 MHz Cortex-M4F with dedicated hardware CORDIC trigonometry, FMAC filter math, dual 12-bit 4 MSPS ADCs, and CAN-FD.",
        interface="CAN-FD / SPI / I2C / Complementary 3-Phase TIM1",
        i2c_address=None,
        voltage_range="1.71V – 3.6V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=36.0,
        current_peak_ma=90.0,
        theta_ja_c_per_w=44.0,
        max_junction_c=105.0,
        package="UFQFPN-48 (7 x 7 mm)",
        library_name="askuric/Simple FOC@^2.3.4",
        library_include="#include <SimpleFOC.h>",
        pinout=[
            {"pin": "PA8/PA9/PA10", "function": "TIM1_CH1/2/3 Complementary FOC PWM", "type": "PWM"},
            {"pin": "PB8/PB9", "function": "FDCAN1 RX/TX", "type": "CAN-FD"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "CAN-FD", "target": "TJA1051T transceiver at 1 Mbps"}],
            "Raspberry Pi Pico": [{"signal": "SPI", "target": "Direct SPI encoder + DRV8316C"}],
            "Arduino Uno": [{"signal": "Note", "target": "Dedicated motor control MCU"}],
        },
        code_snippets={"ESP32 DevKit V1": """// PlatformIO env:genericSTM32G431CB""", "Raspberry Pi Pico": """// STM32G431CB""", "Arduino Uno": """// STM32G431CB"""},
        rules_do=["Use hardware CORDIC + DMA-triggered ADC phase sampling synchronized to TIM1 center-aligned PWM."],
        rules_dont=["Do not leave VREF+ floating; decouple with 1 uF + 100 nF."],
        specs=[{"label": "Hardware Math", "value": "CORDIC + FMAC co-processors", "cite": "ST RM0440"}],
        common_mistakes=[{"title": "Unconfigured dead-time on 6PWM", "detail": "Use BDTR dead-time register >= 200 ns if driving discrete half-bridges."}],
        faqs=[{"q": "Why STM32G431 over F103 for robotics?", "a": "170 MHz clock, 12-bit interleaved 4 MSPS ADCs, CORDIC sin/cos, and built-in CAN-FD."}],
        related_slugs=["drv8316c-foc-driver", "as5048a-encoder", "tja1051t-can"],
        keywords=["stm32g431", "foc", "can", "robot", "servo", "motor"],
        datasheet_url="https://www.st.com/en/microcontrollers-microprocessors/stm32g431cb.html",
    ),
    ComponentRecord(
        slug="ap2112k-3v3-ldo",
        part_number="AP2112K-3.3TRG1",
        name="AP2112K-3.3 600 mA Low-Noise LDO",
        manufacturer="Diodes Incorporated",
        category="power",
        accent="sky",
        short_summary="Ultra-low-dropout (250 mV @ 600 mA) 3.3V LDO regulator in SOT-23-5 with enable pin and short-circuit foldback.",
        interface="Analog Power",
        i2c_address=None,
        voltage_range="2.5V – 6.0V Input -> 3.3V Output",
        supply_v=5.0,
        logic_v=3.3,
        current_typ_ma=0.055,
        current_peak_ma=600.0,
        theta_ja_c_per_w=190.0,
        max_junction_c=125.0,
        package="SOT-23-5",
        library_name="N/A (Hardware Power IC)",
        library_include="// Hardware LDO: 5V -> 3.3V @ 600 mA max",
        pinout=[
            {"pin": "1 VIN", "function": "2.5V–6.0V Input", "type": "Power"},
            {"pin": "2 GND", "function": "Ground", "type": "Ground"},
            {"pin": "3 EN", "function": "Active High Enable (pull to VIN via 10k)", "type": "Control"},
            {"pin": "5 VOUT", "function": "3.3V ±1.5% Regulated Output", "type": "Power"},
        ],
        wiring={
            "Arduino Uno": [{"signal": "VOUT", "target": "1 uF X7R input & output MLCC caps"}],
            "ESP32 DevKit V1": [{"signal": "VOUT", "target": "3.3V rail with 10 uF bulk + 100 nF per IC"}],
            "Raspberry Pi Pico": [{"signal": "VOUT", "target": "Standalone 3.3V supply"}],
        },
        code_snippets={"ESP32 DevKit V1": """// Hardware regulator — control EN pin with GPIO if gating sensors in deep sleep.""", "Arduino Uno": """// Hardware LDO""", "Raspberry Pi Pico": """// Hardware LDO"""},
        rules_do=[
            "Check junction temp: Tj = Tamb + (Vin - 3.3V) * I_load * 190°C/W. Keep dissipation < 0.45W in SOT-23-5.",
            "Place 1 uF MLCC close to VIN and VOUT pins.",
        ],
        rules_dont=["Never regulate >6V down to 3.3V directly with AP2112K (absolute max Vin is 6.5V)."],
        specs=[
            {"label": "Max Output Current", "value": "600 mA continuous", "cite": "Diodes AP2112 Datasheet"},
            {"label": "Junction-to-Ambient RθJA", "value": "190 °C/W (SOT-23-5, standard FR4)", "cite": "Thermal Information"},
        ],
        common_mistakes=[{"title": "Thermal throttling on high VIN", "detail": "Dropping 5V to 3.3V at 400 mA dissipates 0.68W (~154°C junction!), triggering thermal shutdown. Add copper pour or use buck."}],
        faqs=[{"q": "Can AP2112K-3.3 handle ESP32-C3 Wi-Fi bursts?", "a": "Yes (600 mA rating exceeds 335 mA TX peak), provided 10 uF+ output capacitance prevents droop."}],
        related_slugs=["esp32-c3-supermini", "scd41-co2-sensor", "bq25895-charger"],
        keywords=["ldo", "3.3v", "ap2112k", "regulator", "power"],
        datasheet_url="https://www.diodes.com/assets/Datasheets/AP2112.pdf",
    ),
    ComponentRecord(
        slug="bq25895-charger",
        part_number="BQ25895RTWR",
        name="TI BQ25895 5A USB-C Li-Ion Charger",
        manufacturer="Texas Instruments",
        category="power",
        accent="mint",
        short_summary="Switch-mode single-cell 1S Li-Ion/LiPo battery charger with I2C telemetry (0x6A), dynamic NVDC power-path, and USB OTG boost.",
        interface="I2C (0x6A)",
        i2c_address="0x6A",
        voltage_range="3.9V – 14V VBUS",
        supply_v=5.0,
        logic_v=3.3,
        current_typ_ma=1.8,
        current_peak_ma=5000.0,
        theta_ja_c_per_w=38.0,
        max_junction_c=150.0,
        package="WQFN-24 (4 x 4 mm)",
        library_name="Wire.h (BQ2589x I2C Driver)",
        library_include="#include <Wire.h>",
        pinout=[
            {"pin": "VBUS", "function": "USB-C Input (add 5.1k CC1/CC2 pull-downs)", "type": "Power"},
            {"pin": "VSYS", "function": "System Load Output (3.5V–4.35V)", "type": "Power"},
            {"pin": "BAT", "function": "1S Li-Ion Cell Connection", "type": "Battery"},
            {"pin": "SDA / SCL", "function": "I2C Telemetry (0x6A)", "type": "I2C"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SDA / SCL", "target": "GPIO6 / GPIO7 (3.3V pull-up)"}],
            "Raspberry Pi Pico": [{"signal": "SDA / SCL", "target": "GP4 / GP5"}],
            "Arduino Uno": [{"signal": "SDA / SCL", "target": "A4 / A5 via level shifter"}],
        },
        code_snippets={"ESP32 DevKit V1": """// Poll REG0E VBAT & REG11 VBUS via I2C address 0x6A""", "Raspberry Pi Pico": """// Poll 0x6A""", "Arduino Uno": """// Poll 0x6A"""},
        rules_do=[
            "Always put two separate 5.1 kOhm resistors from USB-C CC1 and CC2 pins to GND so USB-C PD chargers supply 5V VBUS.",
            "Reset or disable the 40-second I2C watchdog timer if charging unattended without periodic host writes.",
        ],
        rules_dont=["Never omit the 5.1 kOhm CC pull-downs on a USB-C sink connector; C-to-C cables will output 0V!"],
        specs=[
            {"label": "Max Charge Current", "value": "5.0 A synchronous switch-mode", "cite": "TI BQ25895 Datasheet"},
            {"label": "I2C Address", "value": "0x6A", "cite": "Sec. 8.5"},
        ],
        common_mistakes=[{"title": "Missing 5.1k CC1/CC2 resistors", "detail": "USB-C works with A-to-C cables only, while real USB-C-to-C power supplies stay dead at 0V."}],
        faqs=[{"q": "Does BQ25895 isolate the battery while powering the system?", "a": "Yes, NVDC power-path passes VSYS directly from VBUS while independently charging BAT."}],
        related_slugs=["esp32-c3-supermini", "ap2112k-3v3-ldo", "si2301cds-pfet"],
        keywords=["bq25895", "charger", "li-ion", "lipo", "battery", "usb-c"],
        datasheet_url="https://www.ti.com/product/BQ25895",
    ),
    ComponentRecord(
        slug="ili9341-tft-spi",
        part_number="ILI9341-2.4-SPI",
        name="2.4\" ILI9341 SPI IPS/TFT Display",
        manufacturer="Ilitek / BuyDisplay",
        category="displays",
        accent="coral",
        short_summary="Full-color 320×240 RGB565 SPI TFT display supporting DMA transfers up to 40 MHz for retro handhelds and telemetry UIs.",
        interface="SPI (up to 40 MHz)",
        i2c_address=None,
        voltage_range="3.3V Logic (VCC 3.3V or 5V on board)",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=55.0,
        current_peak_ma=85.0,
        theta_ja_c_per_w=60.0,
        max_junction_c=85.0,
        package="2.4\" TFT Module (9-pin SPI header)",
        library_name="bodmer/TFT_eSPI@^2.5.43",
        library_include="#include <TFT_eSPI.h>",
        pinout=[
            {"pin": "SCK / MOSI / CS", "function": "High-Speed SPI Display Bus", "type": "SPI"},
            {"pin": "DC / RST / BL", "function": "Data/Cmd Select, Reset, Backlight PWM", "type": "Control"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SPI", "target": "MOSI=GPIO11, SCLK=GPIO12, CS=GPIO10, DC=GPIO9, RST=GPIO8"}],
            "Raspberry Pi Pico": [{"signal": "SPI0", "target": "MOSI=GP19, SCLK=GP18, CS=GP17, DC=GP20, RST=GP21"}],
            "Arduino Uno": [{"signal": "Level shift", "target": "Use 5V->3.3V resistor dividers or 74HC4050"}],
        },
        code_snippets={"ESP32 DevKit V1": """#include <TFT_eSPI.h>
TFT_eSPI tft;
void setup() { tft.init(); tft.setRotation(1); tft.fillScreen(TFT_BLACK); }
void loop() {}""", "Raspberry Pi Pico": """#include <TFT_eSPI.h>""", "Arduino Uno": """#include <Adafruit_ILI9341.h>"""},
        rules_do=["Control backlight LED via an N-MOSFET + 10–22 Ohm series resistor using PWM instead of sourcing >40 mA from a GPIO."],
        rules_dont=["Never connect backlight directly to a 3.3V MCU pin; it draws 40–65 mA."],
        specs=[{"label": "Resolution", "value": "320 × 240 RGB565", "cite": "ILI9341 Spec"}],
        common_mistakes=[{"title": "Unconfigured User_Setup.h in TFT_eSPI", "detail": "In PlatformIO, pass -DUSER_SETUP_LOADED=1 and pin flags in build_flags instead of editing library files."}],
        faqs=[{"q": "Which MCU pairs best with ILI9341 for gaming?", "a": "ESP32-S3 with octal PSRAM and DMA SPI hits 60 FPS easily."}],
        related_slugs=["esp32-c3-supermini", "ws2812b-neopixel"],
        keywords=["ili9341", "tft", "display", "console", "game", "esp32-s3", "spi"],
        datasheet_url="https://cdn-shop.adafruit.com/datasheets/ILI9341.pdf",
    ),
    ComponentRecord(
        slug="w5500-ethernet",
        part_number="W5500",
        name="WIZnet W5500 Hardware TCP/IP Ethernet",
        manufacturer="WIZnet",
        category="communication",
        accent="sky",
        short_summary="Hardwired TCP/IP, UDP, ICMP, IPv4 MAC+PHY IC with 8 independent sockets and 33.3 MHz SPI interface for deterministic DIN-rail industrial gateways.",
        interface="SPI (33 MHz)",
        i2c_address=None,
        voltage_range="3.3V (5V tolerant I/O)",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=132.0,
        current_peak_ma=180.0,
        theta_ja_c_per_w=46.0,
        max_junction_c=85.0,
        package="LQFP-48 (7 x 7 mm)",
        library_name="arduino-libraries/Ethernet@^2.0.2",
        library_include="#include <SPI.h>\n#include <Ethernet.h>",
        pinout=[
            {"pin": "SCLK / MOSI / MISO / SCSn", "function": "SPI Ethernet Control", "type": "SPI"},
            {"pin": "TXP/N & RXP/N", "function": "10/100BASE-TX Differential MagJack", "type": "Ethernet MDI"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SPI", "target": "CS=GPIO5, SCK=18, MOSI=23, MISO=19"}],
            "Raspberry Pi Pico": [{"signal": "SPI0", "target": "CS=GP17, SCK=GP18, MOSI=GP19, MISO=GP16"}],
            "Arduino Uno": [{"signal": "SPI", "target": "D10-D13"}],
        },
        code_snippets={"ESP32 DevKit V1": """#include <SPI.h>\n#include <Ethernet.h>\nvoid setup() { Ethernet.init(5); }""", "Raspberry Pi Pico": """#include <Ethernet.h>""", "Arduino Uno": """#include <Ethernet.h>"""},
        rules_do=["Route TX+/TX- and RX+/RX- as 100-Ohm differential pairs to integrated MagJack RJ45 with 49.9-Ohm termination."],
        rules_dont=["Do not pour ground copper directly underneath RJ45 isolation transformer windings."],
        specs=[{"label": "Supply Current", "value": "132 mA @ 100BASE-TX active", "cite": "WIZnet W5500 Datasheet"}],
        common_mistakes=[{"title": "Missing 1.2V VBG/AVDD decoupling", "detail": "W5500 integrates an internal 1.2V LDO that requires clean 10 nF + 1 uF ceramic caps."}],
        faqs=[{"q": "Why hardware W5500 over software lwIP?", "a": "Deterministic sub-millisecond socket handling with minimal MCU RAM overhead."}],
        related_slugs=["tja1051t-can", "ap2112k-3v3-ldo"],
        keywords=["w5500", "ethernet", "gateway", "din-rail", "industrial", "modbus", "tcp"],
        datasheet_url="https://docs.wiznet.io/Product/iC/W5500/datasheet",
    ),
    ComponentRecord(
        slug="tja1051t-can",
        part_number="TJA1051T/3",
        name="NXP TJA1051T/3 High-Speed CAN FD",
        manufacturer="NXP Semiconductors",
        category="communication",
        accent="mint",
        short_summary="ISO 11898-2 high-speed CAN FD transceiver supporting up to 5 Mbps with split VIO (3.3V logic) and 5V bus drive.",
        interface="CAN FD Differential Bus",
        i2c_address=None,
        voltage_range="VCC 4.5V–5.5V, VIO 2.8V–5.5V",
        supply_v=5.0,
        logic_v=3.3,
        current_typ_ma=45.0,
        current_peak_ma=70.0,
        theta_ja_c_per_w=120.0,
        max_junction_c=150.0,
        package="SO-8",
        library_name="ACAN_ESP32 / STM32 FDCAN",
        library_include="#include <Arduino.h>",
        pinout=[
            {"pin": "TXD / RXD", "function": "3.3V MCU CAN Controller Pins", "type": "Digital"},
            {"pin": "VIO", "function": "3.3V Logic Level Supply", "type": "Power"},
            {"pin": "VCC", "function": "5.0V CAN Bus Transceiver Supply", "type": "Power"},
            {"pin": "CANH / CANL", "function": "Differential CAN Bus (120R term)", "type": "CAN Bus"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "TWAI", "target": "TXD=GPIO4, RXD=GPIO5, VIO=3V3, VCC=5V"}],
            "Raspberry Pi Pico": [{"signal": "PIO-CAN", "target": "VIO=3V3, VCC=5V"}],
            "Arduino Uno": [{"signal": "External MCP2515", "target": "VIO=5V, VCC=5V"}],
        },
        code_snippets={"ESP32 DevKit V1": """// Configure CAN FD 500kbps/2Mbps with 120 Ohm termination jumper""", "Raspberry Pi Pico": """// CAN FD""", "Arduino Uno": """// CAN FD"""},
        rules_do=["Always use TJA1051T/3 (with VIO pin) when interfacing to 3.3V STM32/ESP32 MCUs, and fit selectable 120-Ohm bus termination."],
        rules_dont=["Never connect 5V-only TJA1050 RXD straight into 3.3V STM32 pins without a divider."],
        specs=[{"label": "Max Data Rate", "value": "5 Mbps CAN FD", "cite": "NXP TJA1051 Datasheet"}],
        common_mistakes=[{"title": "Missing common ground or 120R terminator", "detail": "Leaving bus unterminated reflects edges above 250 kbps."}],
        faqs=[{"q": "Does TJA1051T/3 need both 5V and 3.3V?", "a": "Yes: 5V drives differential CANH/CANL levels while VIO=3.3V keeps RXD safe for 3.3V MCUs."}],
        related_slugs=["stm32g431cb", "w5500-ethernet"],
        keywords=["can", "can fd", "tja1051", "automotive", "fleet", "gateway", "robotics"],
        datasheet_url="https://www.nxp.com/docs/en/data-sheet/TJA1051.pdf",
    ),
    ComponentRecord(
        slug="as5048a-encoder",
        part_number="AS5048A-HTSP",
        name="ams AS5048A 14-Bit Magnetic Encoder",
        manufacturer="ams OSRAM",
        category="sensors",
        accent="butter",
        short_summary="Contactless 14-bit (0.0219°/count) diametric magnet rotor angle sensor over 10 MHz SPI for closed-loop FOC robotics.",
        interface="SPI (10 MHz) + PWM",
        i2c_address=None,
        voltage_range="3.0V – 3.6V or 5V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=15.0,
        current_peak_ma=18.0,
        theta_ja_c_per_w=85.0,
        max_junction_c=150.0,
        package="TSSOP-14",
        library_name="askuric/Simple FOC@^2.3.4",
        library_include="#include <SimpleFOC.h>",
        pinout=[
            {"pin": "CSn / CLK / MISO / MOSI", "function": "10 MHz SPI Mode 1 Angle Read", "type": "SPI"},
            {"pin": "VDD3V", "function": "Internal LDO Output (add 10uF in 5V mode or tie to 3.3V)", "type": "Power"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SPI", "target": "CS=GPIO5, SCK=18, MOSI=23, MISO=19"}],
            "Raspberry Pi Pico": [{"signal": "SPI0", "target": "CS=GP17, SCK=GP18, MISO=GP16, MOSI=GP19"}],
            "Arduino Uno": [{"signal": "SPI", "target": "D10-D13"}],
        },
        code_snippets={"ESP32 DevKit V1": """MagneticSensorSPI sensor = MagneticSensorSPI(AS5048_SPI, 5);""", "Raspberry Pi Pico": """MagneticSensorSPI sensor = MagneticSensorSPI(AS5048_SPI, 17);""", "Arduino Uno": """MagneticSensorSPI sensor = MagneticSensorSPI(AS5048_SPI, 10);"""},
        rules_do=["Center a N35SH/N52 diametrically magnetized 6x2.5mm magnet 0.5–2.0 mm over the IC center."],
        rules_dont=["Never use axially magnetized magnets; Hall array reads radial flux changes from diametric rotation."],
        specs=[{"label": "Resolution", "value": "14-bit (16,384 CPR)", "cite": "ams AS5048A Datasheet"}],
        common_mistakes=[{"title": "Axial magnet substituted", "detail": "Axial magnets read constant noise because the XY field doesn't rotate with shaft."}],
        faqs=[{"q": "3.3V vs 5V wiring?", "a": "At 3.3V supply, tie both VDD5V and VDD3V together directly to 3.3V."}],
        related_slugs=["drv8316c-foc-driver", "stm32g431cb"],
        keywords=["as5048a", "encoder", "magnetic", "foc", "robotics", "servo"],
        datasheet_url="https://www.infineon.com/dgdl/Infineon-AS5048A_AS5048B-DataSheet-v01_11-English.pdf?fileId=8ac78c8c887440b801887ab425b03cd8",
    ),
    ComponentRecord(
        slug="ws2812b-neopixel",
        part_number="WS2812B-V5",
        name="WS2812B Addressable RGB LED",
        manufacturer="Worldsemi",
        category="leds-addressable",
        accent="coral",
        short_summary="Integrated 5050 RGB LED + constant-current driver controlled by a single 800 kHz NZR data wire.",
        interface="Single-Wire 800 kHz",
        i2c_address=None,
        voltage_range="3.7V – 5.3V",
        supply_v=5.0,
        logic_v=5.0,
        current_typ_ma=20.0,
        current_peak_ma=60.0,
        theta_ja_c_per_w=75.0,
        max_junction_c=85.0,
        package="SMD 5050",
        library_name="fastled/FastLED@^3.7.0",
        library_include="#include <FastLED.h>",
        pinout=[
            {"pin": "VDD / VSS", "function": "5V Power & Ground", "type": "Power"},
            {"pin": "DIN / DOUT", "function": "Cascade Data In/Out (300–500R series)", "type": "Digital"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "DIN", "target": "74AHCT125 level shifter 3.3V -> 5V + 330R series"}],
            "Raspberry Pi Pico": [{"signal": "DIN", "target": "74AHCT125 3.3V -> 5V"}],
            "Arduino Uno": [{"signal": "DIN", "target": "Pin 6 via 330R + 1000uF bulk cap on 5V"}],
        },
        code_snippets={"ESP32 DevKit V1": """#include <FastLED.h>\nCRGB leds[16];\nvoid setup() { FastLED.addLeds<WS2812B, 4, GRB>(leds, 16); }""", "Raspberry Pi Pico": """#include <FastLED.h>""", "Arduino Uno": """#include <FastLED.h>"""},
        rules_do=["Use a high-speed 74AHCT125/74HCT1G125 shifter (NOT slow I2C BSS138!) when driving 5V WS2812B from a 3.3V MCU."],
        rules_dont=["Never power >6 LEDs at full white from an MCU USB trace or onboard 500 mA LDO."],
        specs=[{"label": "Max Current per LED", "value": "60 mA (full white 255,255,255)", "cite": "Worldsemi WS2812B V5"}],
        common_mistakes=[{"title": "Slow BSS138 FET shifter on 800 kHz data", "detail": "BSS138 rise times smear 800 kHz pulses causing random green/white flickering; use 74AHCT125."}],
        faqs=[{"q": "Can ESP32 drive WS2812B without a shifter?", "a": "Marginally at short wire lengths if VDD <= 4.7V, but a 74AHCT1G125 buffer guarantees VIH > 0.7*VDD compliance."}],
        related_slugs=["esp32-c3-supermini", "si2301cds-pfet"],
        keywords=["ws2812b", "neopixel", "led", "rgb", "strip", "lighting"],
        datasheet_url="https://cdn-shop.adafruit.com/datasheets/WS2812B.pdf",
    ),
    ComponentRecord(
        slug="si2301cds-pfet",
        part_number="SI2301CDS-T1-GE3",
        name="Vishay Si2301CDS P-Channel Load MOSFET",
        manufacturer="Vishay Siliconix",
        category="passives-discretes",
        accent="sky",
        short_summary="Low-gate-threshold (-0.45V to -1.0V) P-channel SOT-23 MOSFET for high-side load switching, battery ideal-diode muxing, and reverse polarity protection.",
        interface="Analog Power Switch",
        i2c_address=None,
        voltage_range="-20V VDS max, -3.1A",
        supply_v=5.0,
        logic_v=3.3,
        current_typ_ma=0.0,
        current_peak_ma=3100.0,
        theta_ja_c_per_w=166.0,
        max_junction_c=150.0,
        package="SOT-23-3",
        library_name="N/A (Discrete Transistor)",
        library_include="// Discrete P-Ch MOSFET Q-switch",
        pinout=[
            {"pin": "1 Gate", "function": "Gate Control (pull low to turn ON)", "type": "Control"},
            {"pin": "2 Source", "function": "Higher Voltage Rail Input", "type": "Power"},
            {"pin": "3 Drain", "function": "Switched Output Load", "type": "Power"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "Gate", "target": "Drive via 100R series + 10k pull-up to Source"}],
            "Raspberry Pi Pico": [{"signal": "Gate", "target": "Drive via NPN/NMOS level switch if Source > 3.3V"}],
            "Arduino Uno": [{"signal": "Gate", "target": "Low to enable high-side load"}],
        },
        code_snippets={"ESP32 DevKit V1": """// Active-low gate or active-high pre-driver transistor""", "Raspberry Pi Pico": """// High-side power switch""", "Arduino Uno": """// High-side switch"""},
        rules_do=["Limit VGS within ±8V max; add 10k pull-up between Gate and Source for clean turn-off."],
        rules_dont=["Never reverse Drain and Source unless specifically wired in back-to-back reverse-blocking topology."],
        specs=[{"label": "RDS(on)", "value": "130 mOhm @ VGS=-4.5V", "cite": "Vishay Si2301CDS Datasheet"}],
        common_mistakes=[{"title": "Body diode conducting when OFF", "detail": "In reverse polarity protection, Drain connects to input and Source faces load so body diode blocks reversed battery."}],
        faqs=[{"q": "What does Q5 run at under 1.2A load?", "a": "P = 1.2^2 * 0.13 = 0.187W -> ΔT ≈ 31°C -> ~57°C junction at 25°C ambient (well below 150°C max!)."}],
        related_slugs=["bq25895-charger", "ap2112k-3v3-ldo"],
        keywords=["mosfet", "si2301", "pfet", "q5", "power switch", "reverse polarity"],
        datasheet_url="https://www.vishay.com/ppg?68741",
    ),
    ComponentRecord(
        slug="ec11-rotary-encoder",
        part_number="EC11E15244G1",
        name="Alps EC11 Rotary Encoder + Push Switch",
        manufacturer="Alps Alpine",
        category="input",
        accent="butter",
        short_summary="Mechanical 30-detent 15-PPR quadrature rotary encoder with integrated momentary SPST push-button for menus, bench supplies, and macro pads.",
        interface="Quadrature A/B + Active-Low Switch",
        i2c_address=None,
        voltage_range="3.3V – 5.0V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=0.1,
        current_peak_ma=5.0,
        theta_ja_c_per_w=150.0,
        max_junction_c=85.0,
        package="Through-Hole 5+2 Pin",
        library_name="mathertel/RotaryEncoder@^1.5.3",
        library_include="#include <RotaryEncoder.h>",
        pinout=[
            {"pin": "A / B / COM", "function": "Quadrature Phase Channels (10k pull-up + 10nF RC filter)", "type": "Input"},
            {"pin": "SW1 / SW2", "function": "Momentary Center Push-Button", "type": "Input"},
        ],
        wiring={
            "Raspberry Pi Pico": [{"signal": "A/B/SW", "target": "GP10 / GP11 / GP12 (INPUT_PULLUP)"}],
            "ESP32 DevKit V1": [{"signal": "A/B/SW", "target": "GPIO4 / GPIO5 / GPIO10"}],
            "Arduino Uno": [{"signal": "A/B/SW", "target": "D2 (INT0) / D3 (INT1) / D4"}],
        },
        code_snippets={"Raspberry Pi Pico": """#include <RotaryEncoder.h>\nRotaryEncoder encoder(10, 11, RotaryEncoder::LatchMode::FOUR3);""", "ESP32 DevKit V1": """#include <RotaryEncoder.h>""", "Arduino Uno": """#include <RotaryEncoder.h>"""},
        rules_do=["Add 10 kOhm pull-ups and 10 nF filter capacitors on A/B pins to eliminate contact bounce."],
        rules_dont=["Never block inside ISRs with Serial.print() during quadrature transitions."],
        specs=[{"label": "Pulses / Detents", "value": "15 PPR / 30 detents", "cite": "Alps EC11 Series"}],
        common_mistakes=[{"title": "Skipped detents without LatchMode", "detail": "Match LatchMode (FOUR3 vs TWO03) to your EC11 variant."}],
        faqs=[{"q": "Hardware debounce or software?", "a": "10 kOhm + 10 nF RC (tau = 0.1 ms) + state-table decoder eliminates both false counts and CPU overhead."}],
        related_slugs=["rp2040-pico", "ssd1306-oled-128x64"],
        keywords=["ec11", "rotary encoder", "knob", "macro pad", "bench supply", "input"],
        datasheet_url="https://tech.alpsalpine.com/e/products/detail/EC11M1575403/",
    ),
    ComponentRecord(
        slug="atmega328p-uno",
        part_number="ATmega328P-PU",
        name="Microchip ATmega328P (Arduino Uno R3)",
        manufacturer="Microchip Technology",
        category="microcontrollers",
        accent="sky",
        short_summary="Classic 8-bit 16 MHz AVR microcontroller (5V logic, 20 mA safe pin drive, 10-bit 6-ch ADC, I2C on A4/A5) for introductory EE labs and 5V actuators.",
        interface="5V UART / I2C (A4 SDA, A5 SCL) / SPI (D10-D13)",
        i2c_address=None,
        voltage_range="1.8V – 5.5V (5.0V on Uno R3)",
        supply_v=5.0,
        logic_v=5.0,
        current_typ_ma=12.0,
        current_peak_ma=40.0,
        theta_ja_c_per_w=70.0,
        max_junction_c=105.0,
        package="PDIP-28 / TQFP-32",
        library_name="atmelavr (Arduino Core)",
        library_include="#include <Arduino.h>",
        pinout=[
            {"pin": "A4 / A5", "function": "Hardware I2C SDA / SCL (5V logic!)", "type": "I2C"},
            {"pin": "D10..D13", "function": "SPI SS / MOSI / MISO / SCK", "type": "SPI"},
            {"pin": "D0 / D1", "function": "Hardware UART RX / TX (shared with USB bridge)", "type": "UART"},
        ],
        wiring={
            "Arduino Uno": [
                {"signal": "5V I2C", "target": "Use BSS138 level shifter before connecting 3.3V-only ICs (SHT40, BME280)"},
            ],
            "ESP32 DevKit V1": [{"signal": "UART Link", "target": "Voltage-divide Uno TX (5V -> 3.3V) before ESP32 RX"}],
            "Raspberry Pi Pico": [{"signal": "UART/I2C", "target": "Bidirectional 5V<->3.3V shifter required"}],
        },
        code_snippets={
            "Arduino Uno": "#include <Arduino.h>\n#include <Wire.h>\nvoid setup() {\n  Serial.begin(115200);\n  Wire.begin();\n}\nvoid loop() { delay(1000); }",
            "ESP32 DevKit V1": "// Bridge over logic-shifted UART or I2C",
            "Raspberry Pi Pico": "// Bridge over logic-shifted UART or I2C",
        },
        rules_do=[
            "Use a 3.3V/5V level shifter on A4/A5 whenever interfacing bare 3.3V sensors like SHT40, BME280, or MPU-6050.",
        ],
        rules_dont=[
            "Never source > 20 mA continuous or > 40 mA absolute max from an ATmega328P GPIO pin.",
        ],
        specs=[
            {"label": "Flash / SRAM", "value": "32 KB Flash / 2 KB SRAM / 1 KB EEPROM", "cite": "Microchip ATmega328P DS40002061B"},
            {"label": "GPIO Max Current", "value": "40 mA abs max (20 mA recommended)", "cite": "Electrical Characteristics"},
        ],
        common_mistakes=[
            {"title": "Direct 5V Uno I2C to 3.3V Sensor", "detail": "Uno Wire.begin() enables internal pull-ups to 5V, stressing or damaging 3.6V-max sensors."},
        ],
        faqs=[
            {"q": "Which pins are hardware I2C on Arduino Uno?", "a": "A4 (SDA) and A5 (SCL)."},
        ],
        related_slugs=["ads1115-adc", "hc-sr04-ultrasonic", "ne555-timer"],
        keywords=["atmega328p", "arduino", "uno", "avr", "5v", "lab"],
        datasheet_url="https://ww1.microchip.com/downloads/aemDocuments/documents/MCU08/ProductDocuments/DataSheets/ATmega328P-Datasheet-DS40002061B.pdf",
    ),
    ComponentRecord(
        slug="bme280-env-sensor",
        part_number="BME280",
        name="Bosch BME280 Pressure, Temp & Humidity Sensor",
        manufacturer="Bosch Sensortec",
        category="sensors",
        accent="mint",
        short_summary="Compact barometric pressure (300–1100 hPa), relative humidity, and temperature sensor with I2C addresses 0x76 (SDO=GND) or 0x77 (SDO=VDD).",
        interface="I2C (0x76 / 0x77) or SPI",
        i2c_address="0x76",
        voltage_range="1.71V – 3.6V (bare IC)",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=0.0036,
        current_peak_ma=1.0,
        theta_ja_c_per_w=85.0,
        max_junction_c=85.0,
        package="LGA-8 (2.5 x 2.5 mm)",
        library_name="adafruit/Adafruit BME280 Library@^2.2.4",
        library_include="#include <Adafruit_BME280.h>",
        pinout=[
            {"pin": "VDD / VDDIO", "function": "1.71V–3.6V Supply", "type": "Power"},
            {"pin": "SDI / SCK", "function": "I2C SDA / SCL", "type": "I2C"},
            {"pin": "SDO", "function": "Address Select (GND=0x76, VDD=0x77)", "type": "Config"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SDA / SCL", "target": "GPIO6 / GPIO7 (3.3V)"}],
            "Raspberry Pi Pico": [{"signal": "SDA / SCL", "target": "GP4 / GP5 (3.3V)"}],
            "Arduino Uno": [{"signal": "SDA / SCL", "target": "A4 / A5 via 3.3V shifter (check breakout LDO)"}],
        },
        code_snippets={
            "ESP32 DevKit V1": "#include <Wire.h>\n#include <Adafruit_BME280.h>\nAdafruit_BME280 bme;\nvoid setup() {\n  Wire.begin(6, 7);\n  bme.begin(0x76);\n}",
            "Raspberry Pi Pico": "#include <Adafruit_BME280.h>",
            "Arduino Uno": "#include <Adafruit_BME280.h>",
        },
        rules_do=["Tie SDO explicitly to GND (0x76) or VDDIO (0x77); never leave SDO floating in I2C mode."],
        rules_dont=["Do not connect a bare 3.3V BME280 IC directly to 5V VBUS (abs max 3.6V)."],
        specs=[
            {"label": "Supply Current", "value": "3.6 uA @ 1 Hz H+P+T measurement", "cite": "Bosch BME280 DS002"},
            {"label": "I2C Address", "value": "0x76 (SDO=GND) or 0x77 (SDO=VDD)", "cite": "Sec. 6.2"},
        ],
        common_mistakes=[{"title": "Wrong I2C address 0x76 vs 0x77", "detail": "Adafruit breakouts default SDO high (0x77), while generic purple breakouts pull SDO low (0x76)."}],
        faqs=[{"q": "How do I distinguish BME280 from BMP280?", "a": "Read chip-ID register 0xD0: BME280 returns 0x60; BMP280 (no humidity) returns 0x58."}],
        related_slugs=["esp32-c3-supermini", "sht40-temp-humidity", "ssd1306-oled-128x64"],
        keywords=["bme280", "bmp280", "pressure", "barometer", "humidity", "weather", "0x76"],
        datasheet_url="https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme280-ds002.pdf",
    ),
    ComponentRecord(
        slug="mpu6050-imu",
        part_number="MPU-6050",
        name="TDK InvenSense MPU-6050 6-Axis IMU",
        manufacturer="TDK InvenSense",
        category="sensors",
        accent="coral",
        short_summary="Popular 3-axis gyroscope + 3-axis accelerometer MEMS sensor with Digital Motion Processor and I2C interface (0x68/0x69).",
        interface="I2C (up to 400 kHz, 0x68 / 0x69)",
        i2c_address="0x68",
        voltage_range="2.375V – 3.46V (IC) / 3–5V GY-521 module",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=3.9,
        current_peak_ma=5.0,
        theta_ja_c_per_w=75.0,
        max_junction_c=85.0,
        package="QFN-24 (4 x 4 mm) / GY-521 Breakout",
        library_name="adafruit/Adafruit MPU6050@^2.2.6",
        library_include="#include <Adafruit_MPU6050.h>",
        pinout=[
            {"pin": "VDD / GND", "function": "3.3V IC Supply (5V supported only on GY-521 with LDO)", "type": "Power"},
            {"pin": "SDA / SCL", "function": "I2C Bus (0x68 when AD0=GND)", "type": "I2C"},
            {"pin": "AD0", "function": "LSB Address Pin (LOW=0x68, HIGH=0x69)", "type": "Config"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SDA / SCL", "target": "GPIO6 / GPIO7 (3.3V)"}],
            "Raspberry Pi Pico": [{"signal": "SDA / SCL", "target": "GP4 / GP5 (3.3V)"}],
            "Arduino Uno": [{"signal": "SDA / SCL", "target": "A4 / A5 (check module pull-ups)"}],
        },
        code_snippets={
            "ESP32 DevKit V1": "#include <Adafruit_MPU6050.h>\nAdafruit_MPU6050 mpu;\nvoid setup() {\n  Wire.begin(6, 7);\n  mpu.begin(0x68);\n}",
            "Raspberry Pi Pico": "#include <Adafruit_MPU6050.h>",
            "Arduino Uno": "#include <Adafruit_MPU6050.h>",
        },
        rules_do=["Wake MPU-6050 from default sleep mode (write 0x00 to PWR_MGMT_1 register 0x6B) or use Adafruit_MPU6050.begin()."],
        rules_dont=["Do not leave AD0 floating; tie to GND or VDD for stable I2C address."],
        specs=[
            {"label": "Operating Current", "value": "3.9 mA (Gyro + Accel active)", "cite": "TDK MPU-6050 Spec"},
            {"label": "I2C Address", "value": "0x68 (AD0=0) / 0x69 (AD0=1)", "cite": "Sec. 9.2"},
        ],
        common_mistakes=[{"title": "All-zero readings after boot", "detail": "MPU-6050 boots in SLEEP mode by default until PWR_MGMT_1 bit 6 is cleared."}],
        faqs=[{"q": "MPU-6050 vs ICM-42688-P?", "a": "MPU-6050 is easy/cheap for I2C balancing robots; ICM-42688-P supports 24 MHz SPI and lower gyro noise for FPV racing."}],
        related_slugs=["esp32-c3-supermini", "atmega328p-uno", "icm42688p-imu"],
        keywords=["mpu6050", "mpu-6050", "gy-521", "gyro", "accelerometer", "imu", "0x68"],
        datasheet_url="https://product.tdk.com/en/search/sensor/mortion-inertial/imu/info?part_no=MPU-6050",
    ),
    ComponentRecord(
        slug="ads1115-adc",
        part_number="ADS1115IDGSR",
        name="TI ADS1115 16-Bit 4-Channel I2C ADC",
        manufacturer="Texas Instruments",
        category="sensors",
        accent="butter",
        short_summary="Ultra-compact 16-bit delta-sigma ADC with programmable gain amplifier (±0.256V to ±6.144V) and 4 single-ended or 2 differential inputs over I2C.",
        interface="I2C (0x48 – 0x4B via ADDR pin)",
        i2c_address="0x48",
        voltage_range="2.0V – 5.5V",
        supply_v=3.3,
        logic_v=3.3,
        current_typ_ma=0.15,
        current_peak_ma=0.3,
        theta_ja_c_per_w=172.0,
        max_junction_c=150.0,
        package="VSSOP-10 / Breakout",
        library_name="adafruit/Adafruit ADS1X15@^2.5.0",
        library_include="#include <Adafruit_ADS1X15.h>",
        pinout=[
            {"pin": "VDD / GND", "function": "2.0V–5.5V Supply", "type": "Power"},
            {"pin": "SDA / SCL", "function": "I2C Interface", "type": "I2C"},
            {"pin": "ADDR", "function": "GND=0x48, VDD=0x49, SDA=0x4A, SCL=0x4B", "type": "Config"},
            {"pin": "A0..A3", "function": "16-Bit Analog Inputs (must stay within GND..VDD+0.3V)", "type": "Analog"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "SDA / SCL", "target": "GPIO6 / GPIO7 (power ADS1115 at 3.3V!)"}],
            "Raspberry Pi Pico": [{"signal": "SDA / SCL", "target": "GP4 / GP5 (VDD=3.3V)"}],
            "Arduino Uno": [{"signal": "SDA / SCL", "target": "A4 / A5 (VDD=5V)"}],
        },
        code_snippets={
            "ESP32 DevKit V1": "#include <Adafruit_ADS1X15.h>\nAdafruit_ADS1115 ads;\nvoid setup() {\n  Wire.begin(6, 7);\n  ads.begin(0x48);\n}",
            "Raspberry Pi Pico": "#include <Adafruit_ADS1X15.h>",
            "Arduino Uno": "#include <Adafruit_ADS1X15.h>",
        },
        rules_do=["Keep all analog input voltages A0..A3 strictly <= VDD + 0.3V even when PGA full-scale is ±6.144V."],
        rules_dont=["Never apply a 5V sensor output to ADS1115 if ADS1115 VDD is 3.3V; add a resistive divider."],
        specs=[
            {"label": "Continuous Current", "value": "150 uA typical", "cite": "TI ADS1115 Datasheet"},
            {"label": "Resolution / Rate", "value": "16-bit / 8 to 860 SPS", "cite": "Sec. 7.3"},
        ],
        common_mistakes=[{"title": "Assuming GAIN_TWOTHIRDS allows 6.14V pin input", "detail": "Gain range is mathematical scaling only; physical pin input voltage must never exceed VDD + 0.3V."}],
        faqs=[{"q": "Why use ADS1115 instead of ESP32 internal ADC?", "a": "ESP32 internal SAR ADC is non-linear near rails and noisy; ADS1115 gives true 16-bit differential accuracy."}],
        related_slugs=["esp32-c3-supermini", "atmega328p-uno", "ina228-power-monitor"],
        keywords=["ads1115", "adc", "16-bit", "analog", "voltage sense", "0x48"],
        datasheet_url="https://www.ti.com/product/ADS1115",
    ),
    ComponentRecord(
        slug="lm2596-buck",
        part_number="LM2596S-ADJ",
        name="TI LM2596 40V 3A Step-Down Buck Converter",
        manufacturer="Texas Instruments",
        category="power",
        accent="mint",
        short_summary="150 kHz monolithic step-down switching voltage regulator converting 4.5V–40V DC inputs efficiently down to 5V or 3.3V at up to 3A (2A passive).",
        interface="Analog Switching Regulator",
        i2c_address=None,
        voltage_range="4.5V – 40V IN / 1.23V – 37V OUT",
        supply_v=12.0,
        logic_v=5.0,
        current_typ_ma=5.0,
        current_peak_ma=3000.0,
        theta_ja_c_per_w=30.0,
        max_junction_c=150.0,
        package="TO-263-5 (DDPAK) / Buck Module",
        library_name="N/A (Power Stage)",
        library_include="// LM2596 DC-DC Buck Stage",
        pinout=[
            {"pin": "1 VIN", "function": "4.5V–40V Unregulated DC Input", "type": "Power"},
            {"pin": "2 OUT", "function": "150 kHz Switch Node (to Inductor + Schottky SS34)", "type": "Switch"},
            {"pin": "4 FB", "function": "1.23V Reference Feedback Divider", "type": "Analog"},
        ],
        wiring={
            "Arduino Uno": [{"signal": "5V OUT", "target": "Set buck to 5.00V cleanly BEFORE connecting MCU"}],
            "ESP32 DevKit V1": [{"signal": "5V IN / 3V3", "target": "Feed 5V pin (or 3.3V fixed module to 3V3 rail)"}],
            "Raspberry Pi Pico": [{"signal": "VSYS", "target": "1.8V–5.5V into VSYS pin"}],
        },
        code_snippets={
            "Arduino Uno": "// Passive DC-DC rail; measure VOUT with multimeter before attaching load!",
            "ESP32 DevKit V1": "// Passive DC-DC rail; measure VOUT before attaching MCU",
            "Raspberry Pi Pico": "// Passive DC-DC rail",
        },
        rules_do=["Pair with a fast Schottky catch diode (e.g. 1N5824 / SS34) and low-ESR input/output electrolytics."],
        rules_dont=["Never connect an MCU before adjusting an LM2596-ADJ trimpot — factory modules often ship adjusted to 10V+!"],
        specs=[
            {"label": "Max Output Current", "value": "3.0 A switch (~2 A continuous without heatsink)", "cite": "TI LM2596 Datasheet"},
            {"label": "Max Input Voltage", "value": "40 V", "cite": "Abs Max Ratings"},
        ],
        common_mistakes=[{"title": "Linear regulator vs LM2596 from 12V battery", "detail": "A 7805/AMS1117 dropping 12V->3.3V at 500 mA burns 4.35W heat; LM2596 switches at ~80-88% efficiency."}],
        faqs=[{"q": "LM2596 or AP2112K LDO for 12V -> 3.3V?", "a": "Always step 12V down to 5V with a buck (LM2596/TPS55289) first, then optionally regulate a clean 3.3V rail with an LDO."}],
        related_slugs=["ap2112k-3v3-ldo", "ams1117-3v3-ldo", "tps55289-buck-boost"],
        keywords=["lm2596", "buck", "step-down", "12v", "regulator", "power"],
        datasheet_url="https://www.ti.com/product/LM2596",
    ),
    ComponentRecord(
        slug="ams1117-3v3-ldo",
        part_number="AMS1117-3.3",
        name="AMS1117-3.3 1A Linear Voltage Regulator",
        manufacturer="Advanced Monolithic Systems",
        category="power",
        accent="butter",
        short_summary="SOT-223 1A low-dropout linear regulator (~1.1V–1.3V dropout voltage; requires >= 4.6V VIN for solid 3.3V out; max 15V VIN).",
        interface="Linear 3-Terminal LDO",
        i2c_address=None,
        voltage_range="4.6V – 15V VIN -> 3.3V OUT",
        supply_v=5.0,
        logic_v=3.3,
        current_typ_ma=5.0,
        current_peak_ma=1000.0,
        theta_ja_c_per_w=90.0,
        max_junction_c=125.0,
        package="SOT-223",
        library_name="N/A (Power IC)",
        library_include="// AMS1117-3.3 LDO (22uF tantalum/MLCC output cap)",
        pinout=[
            {"pin": "1 GND", "function": "Ground Reference", "type": "Ground"},
            {"pin": "2 VOUT (+TAB)", "function": "3.3V Regulated Output (TAB IS VOUT, NOT GND!)", "type": "Power"},
            {"pin": "3 VIN", "function": "4.6V–15V Input", "type": "Power"},
        ],
        wiring={
            "ESP32 DevKit V1": [{"signal": "3V3", "target": "5V USB -> AMS1117-3.3 -> 3V3 + 22uF cap"}],
            "Raspberry Pi Pico": [{"signal": "VBUS", "target": "External 3.3V rail"}],
            "Arduino Uno": [{"signal": "5V", "target": "5V -> 3.3V auxiliary sensor rail"}],
        },
        code_snippets={"ESP32 DevKit V1": "// Linear LDO power rail", "Raspberry Pi Pico": "// Power rail", "Arduino Uno": "// Power rail"},
        rules_do=["Solder a 22 uF capacitor closely on VOUT->GND to guarantee loop stability and prevent oscillation."],
        rules_dont=["Remember SOT-223 thermal tab is VOUT (3.3V), NOT GND — never ground the heatsink tab!"],
        specs=[
            {"label": "Dropout Voltage", "value": "1.1V typ / 1.3V max @ 800 mA (NOT suitable for 3.7V Li-Ion!)", "cite": "AMS1117 Datasheet"},
            {"label": "Quiescent Current", "value": "5–10 mA (avoid for battery sleep projects)", "cite": "Electrical Characteristics"},
        ],
        common_mistakes=[{"title": "Running AMS1117-3.3 off a 3.7V LiPo", "detail": "1.2V dropout drops output to ~2.5V as LiPo drains; use AP2112K (0.25V dropout) for Li-Ion."}],
        faqs=[{"q": "Why does AMS1117 fail on 1S Li-Ion?", "a": "Because 3.3V + 1.2V dropout = 4.5V minimum VIN."}],
        related_slugs=["ap2112k-3v3-ldo", "lm2596-buck", "esp32-c3-supermini"],
        keywords=["ams1117", "ldo", "3.3v", "sot-223", "regulator"],
        datasheet_url="https://www.digikey.com/htmldatasheets/production/1435213/0/0/1/ams1117.pdf",
    ),
    ComponentRecord(
        slug="ne555-timer",
        part_number="NE555P",
        name="TI NE555 Precision Analog Timer IC",
        manufacturer="Texas Instruments",
        category="passives-discretes",
        accent="coral",
        short_summary="Industry-standard astable/monostable analog timer (4.5V–16V supply, 200 mA push-pull output, f ≈ 1.44 / ((RA + 2*RB) * C)).",
        interface="Analog / PWM / Oscillator",
        i2c_address=None,
        voltage_range="4.5V – 16V (abs max 18V)",
        supply_v=5.0,
        logic_v=5.0,
        current_typ_ma=6.0,
        current_peak_ma=200.0,
        theta_ja_c_per_w=67.0,
        max_junction_c=150.0,
        package="DIP-8 / SOIC-8",
        library_name="N/A (Analog IC)",
        library_include="// NE555 Analog Timer (astable T = 0.693*(RA+2*RB)*C)",
        pinout=[
            {"pin": "1 GND / 8 VCC", "function": "Ground & 4.5V–16V Supply", "type": "Power"},
            {"pin": "2 TRIG / 6 THRES", "function": "1/3 VCC & 2/3 VCC Comparator Inputs", "type": "Analog"},
            {"pin": "3 OUT", "function": "200 mA Totem-Pole Output", "type": "Output"},
            {"pin": "5 CONT", "function": "Control Voltage (bypass with 10 nF cap to GND)", "type": "Analog"},
        ],
        wiring={
            "Arduino Uno": [{"signal": "Pin 3 OUT", "target": "Attach 10 nF on Pin 5 CONT + 100 nF decoupling on Pin 8"}],
            "ESP32 DevKit V1": [{"signal": "3V3 Alert", "target": "Divide 5V Pin 3 OUT down with 10k/18k before 3.3V GPIO"}],
            "Raspberry Pi Pico": [{"signal": "3V3 Alert", "target": "Divide 5V Pin 3 OUT down or use CMOS TLC555 @ 3.3V"}],
        },
        code_snippets={"Arduino Uno": "// Measure NE555 frequency via pulseIn() or interrupt on Pin 2"},
        rules_do=["Put 100 nF ceramic decoupling right across Pins 8 & 1 to absorb NE555 output-stage shoot-through spikes (~300 mA transient)."],
        rules_dont=["Never run bipolar NE555 below 4.5V — use CMOS TLC555/LMC555 for 3.3V circuits."],
        specs=[
            {"label": "Supply Range", "value": "4.5V – 16V (18V abs max)", "cite": "TI NE555 Datasheet"},
            {"label": "Output Sink/Source", "value": "±200 mA max", "cite": "Electrical Characteristics"},
        ],
        common_mistakes=[{"title": "Missing decoupling cap on bipolar NE555", "detail": "Bipolar output transition pulls brief crowbar current spikes that can glitch nearby logic if unbypassed."}],
        faqs=[{"q": "How to calculate NE555 astable frequency?", "a": "f = 1.44 / ((R_A + 2 * R_B) * C). Add a 1N4148 across R_B for 50% or lower duty cycle."}],
        related_slugs=["atmega328p-uno", "lm2596-buck", "si2301cds-pfet"],
        keywords=["ne555", "555", "timer", "oscillator", "pwm", "astable", "monostable"],
        datasheet_url="https://www.ti.com/lit/ds/symlink/ne555.pdf",
    ),
    ComponentRecord(
        slug="hc-sr04-ultrasonic",
        part_number="HC-SR04",
        name="HC-SR04 Ultrasonic Ranging Module (2–400 cm)",
        manufacturer="Generic / ElecFreaks",
        category="sensors",
        accent="sky",
        short_summary="40 kHz dual-transducer ultrasonic distance sensor with 10 us TRIG pulse input and 5V ECHO pulse-width output (distance = echo_us / 58.0 cm).",
        interface="Digital TRIG / 5V ECHO Pulse",
        i2c_address=None,
        voltage_range="5.0V DC (check HC-SR04P for 3.3V)",
        supply_v=5.0,
        logic_v=5.0,
        current_typ_ma=2.0,
        current_peak_ma=15.0,
        theta_ja_c_per_w=85.0,
        max_junction_c=85.0,
        package="4-Pin 2.54mm Module",
        library_name="Arduino Core (pulseIn)",
        library_include="#include <Arduino.h>",
        pinout=[
            {"pin": "VCC / GND", "function": "5.0V DC Supply & Ground", "type": "Power"},
            {"pin": "TRIG", "function": "10 us HIGH trigger input", "type": "Input"},
            {"pin": "ECHO", "function": "5.0V HIGH pulse output (WIDTH proportional to distance!)", "type": "Output"},
        ],
        wiring={
            "Arduino Uno": [{"signal": "TRIG / ECHO", "target": "Direct to D9 / D10 (both 5V)"}],
            "ESP32 DevKit V1": [{"signal": "ECHO Protection", "target": "REQUIRED: Voltage divider (1k top + 2k bottom to GND) on ECHO -> GPIO!"}],
            "Raspberry Pi Pico": [{"signal": "ECHO Protection", "target": "REQUIRED: Voltage divider 5V -> 3.3V on ECHO -> GP!"}],
        },
        code_snippets={
            "Arduino Uno": "digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10); digitalWrite(TRIG_PIN, LOW);\nlong us = pulseIn(ECHO_PIN, HIGH, 30000);\nfloat cm = us * 0.0343f / 2.0f;",
            "ESP32 DevKit V1": "// Divide ECHO 5V->3.3V with 1k/2k resistor divider before GPIO input!",
            "Raspberry Pi Pico": "// Divide ECHO 5V->3.3V with 1k/2k resistor divider before GP input!",
        },
        rules_do=["Always divide the 5V ECHO output to <= 3.3V (e.g., 1 kOhm series + 2 kOhm to GND) when wiring to ESP32 or RP2040."],
        rules_dont=["Never ping faster than every 60 ms or ultrasonic echoes from the prior burst cause false readings."],
        specs=[
            {"label": "Working Current", "value": "15 mA active / < 2 mA quiescent", "cite": "HC-SR04 Spec"},
            {"label": "Range / Resolution", "value": "2 cm – 400 cm / ~3 mm", "cite": "Spec Sheet"},
        ],
        common_mistakes=[{"title": "Direct 5V ECHO into 3.3V ESP32 GPIO", "detail": "Classic HC-SR04 drives ECHO to 5V, exceeding ESP32/RP2040 3.6V absolute max GPIO rating."}],
        faqs=[{"q": "Why does Physics Analysis warn when pairing HC-SR04 with ESP32?", "a": "Because classic HC-SR04 ECHO is 5V logic; AiEco flags 5V-to-3.3V logic mismatches automatically."}],
        related_slugs=["atmega328p-uno", "esp32-c3-supermini", "ads1115-adc"],
        keywords=["hc-sr04", "ultrasonic", "distance", "sonar", "ranging", "5v"],
        datasheet_url="https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf",
    ),
]


COMPONENT_BY_SLUG: dict[str, ComponentRecord] = {c.slug: c for c in COMPONENTS}


def list_components(category: str | None = None, query: str | None = None) -> list[dict[str, Any]]:
    items = COMPONENTS
    if category:
        items = [c for c in items if c.category == category]
    if query:
        q = query.lower().strip()
        items = [
            c for c in items
            if q in c.slug.lower()
            or q in c.part_number.lower()
            or q in c.name.lower()
            or q in c.short_summary.lower()
            or any(q in kw for kw in c.keywords)
        ]
    return [c.to_dict() for c in items]


def get_component(slug: str) -> dict[str, Any] | None:
    rec = COMPONENT_BY_SLUG.get(slug)
    return rec.to_dict() if rec else None


def retrieve_relevant_components(prompt: str, top_k: int = 5) -> list[ComponentRecord]:
    """BM25-inspired keyword + electronics entity retriever over curated datasheets."""
    tokens = set(re.findall(r"[a-z0-9]+", prompt.lower()))
    if not tokens:
        return COMPONENTS[:top_k]

    scored: list[tuple[float, ComponentRecord]] = []
    for comp in COMPONENTS:
        score = 0.0
        lower_slug = comp.slug.lower()
        lower_pn = comp.part_number.lower()
        lower_name = comp.name.lower()
        lower_sum = comp.short_summary.lower()

        if comp.part_number.lower() in prompt.lower() or comp.slug.lower().replace("-", " ") in prompt.lower():
            score += 12.0
        for kw in comp.keywords:
            if kw in prompt.lower():
                score += 4.5
        for tok in tokens:
            if len(tok) < 2:
                continue
            if tok in lower_pn:
                score += 4.0
            if tok in lower_slug or tok in lower_name:
                score += 2.5
            if tok in lower_sum:
                score += 1.0
        # Slight tie-break boost for common building blocks when CO2/ESP/power/motor appear
        if score > 0:
            scored.append((score, comp))

    scored.sort(key=lambda pair: pair[0], reverse=True)
    selected = [c for _, c in scored[:top_k]]
    if not selected:
        return COMPONENTS[:top_k]
    return selected
