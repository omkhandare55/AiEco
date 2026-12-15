import { AlertTriangle, Cpu } from 'lucide-react';

interface BoardPinoutViewProps {
  mcu: string;
  boardEnv: string;
  pins: Record<string, string>;
}

interface HeaderPinDef {
  physical: string;
  gpio: string;
  note?: string;
  hazard?: 'usb' | 'strap' | 'uart';
}

const ESP32_C3_HEADER: HeaderPinDef[] = [
  { physical: '5V', gpio: '5V / VBUS', note: 'USB Power In' },
  { physical: 'GND', gpio: 'GND', note: 'Ground' },
  { physical: '3V3', gpio: '3.3V', note: 'Regulated Rail' },
  { physical: 'GPIO0', gpio: 'GPIO0', note: 'ADC1_CH0' },
  { physical: 'GPIO1', gpio: 'GPIO1', note: 'ADC1_CH1' },
  { physical: 'GPIO2', gpio: 'GPIO2', note: 'Strap (Keep Floating/High)', hazard: 'strap' },
  { physical: 'GPIO3', gpio: 'GPIO3', note: 'ADC1_CH3' },
  { physical: 'GPIO4', gpio: 'GPIO4', note: 'ADC1_CH4 / SPI SCK' },
  { physical: 'GPIO5', gpio: 'GPIO5', note: 'ADC2 / General IO' },
  { physical: 'GPIO6', gpio: 'GPIO6', note: 'Rec. I2C SDA' },
  { physical: 'GPIO7', gpio: 'GPIO7', note: 'Rec. I2C SCL' },
  { physical: 'GPIO8', gpio: 'GPIO8', note: 'Strap / Onboard LED', hazard: 'strap' },
  { physical: 'GPIO9', gpio: 'GPIO9', note: 'BOOT Button Strap', hazard: 'strap' },
  { physical: 'GPIO10', gpio: 'GPIO10', note: 'SPI CS / PWM' },
  { physical: 'GPIO18', gpio: 'GPIO18', note: 'USB-CDC D-', hazard: 'usb' },
  { physical: 'GPIO19', gpio: 'GPIO19', note: 'USB-CDC D+', hazard: 'usb' },
];

const RP2040_HEADER: HeaderPinDef[] = [
  { physical: 'VBUS', gpio: 'VBUS (5V)', note: 'USB Power' },
  { physical: 'VSYS', gpio: 'VSYS (1.8-5.5V)', note: 'System Power In' },
  { physical: '3V3', gpio: '3V3(OUT)', note: '300mA Buck Out' },
  { physical: 'GP0', gpio: 'GP0', note: 'UART0 TX / I2C0 SDA' },
  { physical: 'GP1', gpio: 'GP1', note: 'UART0 RX / I2C0 SCL' },
  { physical: 'GP2', gpio: 'GP2', note: 'SPI0 SCK / I2C1 SDA' },
  { physical: 'GP3', gpio: 'GP3', note: 'SPI0 TX / I2C1 SCL' },
  { physical: 'GP4', gpio: 'GP4', note: 'Rec. I2C0 SDA' },
  { physical: 'GP5', gpio: 'GP5', note: 'Rec. I2C0 SCL' },
  { physical: 'GP10', gpio: 'GP10', note: 'PWM / Encoder A' },
  { physical: 'GP11', gpio: 'GP11', note: 'PWM / Encoder B' },
  { physical: 'GP16', gpio: 'GP16', note: 'SPI0 MISO' },
  { physical: 'GP17', gpio: 'GP17', note: 'SPI0 CS' },
  { physical: 'GP18', gpio: 'GP18', note: 'SPI0 SCK' },
  { physical: 'GP19', gpio: 'GP19', note: 'SPI0 MOSI' },
  { physical: 'GP26', gpio: 'GP26', note: 'ADC0 (3.3V Max)' },
];

const UNO_HEADER: HeaderPinDef[] = [
  { physical: '5V', gpio: '5V', note: 'Regulated 5V Rail' },
  { physical: '3V3', gpio: '3.3V', note: '50mA Aux Only' },
  { physical: 'GND', gpio: 'GND', note: 'Ground' },
  { physical: 'D0', gpio: 'D0', note: 'UART RX (USB Shared)', hazard: 'uart' },
  { physical: 'D1', gpio: 'D1', note: 'UART TX (USB Shared)', hazard: 'uart' },
  { physical: 'D2', gpio: 'D2', note: 'External INT0' },
  { physical: 'D3', gpio: 'D3', note: 'INT1 / PWM' },
  { physical: 'D6', gpio: 'D6', note: 'PWM' },
  { physical: 'D9', gpio: 'D9', note: 'PWM / TRIG' },
  { physical: 'D10', gpio: 'D10', note: 'SPI SS / ECHO' },
  { physical: 'D11', gpio: 'D11', note: 'SPI MOSI' },
  { physical: 'D12', gpio: 'D12', note: 'SPI MISO' },
  { physical: 'D13', gpio: 'D13', note: 'SPI SCK / LED' },
  { physical: 'A0', gpio: 'A0', note: '10-bit ADC In' },
  { physical: 'A4', gpio: 'A4', note: 'Hardware I2C SDA (5V!)' },
  { physical: 'A5', gpio: 'A5', note: 'Hardware I2C SCL (5V!)' },
];

function extractPinToken(raw: string): string {
  const m = raw.toUpperCase().match(/(GPIO\d+|GP\d+|PA\d+|PB\d+|PC\d+|D\d+|A\d+)/);
  return m ? m[1] : raw.toUpperCase();
}

export function BoardPinoutView({ mcu, boardEnv, pins }: BoardPinoutViewProps) {
  const low = `${mcu} ${boardEnv}`.toLowerCase();
  const templateHeader = low.includes('pico') || low.includes('rp2040')
    ? RP2040_HEADER
    : low.includes('uno') || low.includes('atmega')
      ? UNO_HEADER
      : ESP32_C3_HEADER;

  const boardTitle = low.includes('pico') || low.includes('rp2040')
    ? 'RP2040 Pico Header Map'
    : low.includes('uno') || low.includes('atmega')
      ? 'Arduino Uno / ATmega328P Map'
      : 'ESP32-C3 DevKit Header Map';

  const pinEntries = Object.entries(pins || {});
  const assignedByToken = new Map<string, string[]>();
  for (const [signal, rawPin] of pinEntries) {
    const tok = extractPinToken(rawPin);
    const list = assignedByToken.get(tok) || [];
    list.push(`${signal} (${rawPin})`);
    assignedByToken.set(tok, list);
  }

  return (
    <div style={{ marginTop: '0.95rem', background: '#0e1014', border: '1px solid #262a34', borderRadius: 12, padding: '0.95rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.7rem' }}>
        <span className="mono" style={{ fontSize: '0.68rem', color: '#89b8ff', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Cpu size={13} /> DEVKIT HEADER PINOUT &amp; STRAPPING CHECK // {boardTitle.toUpperCase()}
        </span>
        <span className="mono" style={{ fontSize: '0.62rem', color: '#8bffbd' }}>
          {pinEntries.length} MAPPED SIGNALS
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.42rem' }}>
        {templateHeader.map((hp) => {
          const tok = extractPinToken(hp.gpio);
          const mappedSignals = assignedByToken.get(tok) || [];
          const active = mappedSignals.length > 0;
          const conflictHazard = active && hp.hazard && !mappedSignals.some((s) => s.toLowerCase().includes('usb') || s.toLowerCase().includes('led') || s.toLowerCase().includes('boot'));

          return (
            <div
              key={hp.physical}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.55rem',
                borderRadius: 8,
                background: active ? (conflictHazard ? '#281d12' : '#13271e') : '#151820',
                border: active ? (conflictHazard ? '1px solid #d48938' : '1px solid #2d9b6d') : '1px solid #222630',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div className="mono" style={{ fontSize: '0.66rem', fontWeight: 700, color: active ? '#fff' : '#9aa0ac' }}>
                  {hp.physical}
                </div>
                <div style={{ fontSize: '0.62rem', color: active ? '#9fd9b9' : '#6c717d', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {active ? mappedSignals.join(', ') : hp.note}
                </div>
              </div>
              {conflictHazard && (
                <span title={`Hardware caution: ${hp.note}`}>
                  <AlertTriangle size={13} color="#f1b458" />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
