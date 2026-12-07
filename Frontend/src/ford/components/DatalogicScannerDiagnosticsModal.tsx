import React, { useState, useEffect } from 'react';
import { useDatalogicScanner } from '../context/DatalogicScannerContext';
import { useLanguage } from '../context/LanguageContext';
import { generateQRDataUrl } from '../utils/qrUtils';
import {
  X,
  Scan,
  Usb,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  Settings2,
  HelpCircle,
  FileText,
  Volume2,
  VolumeX,
  Sparkles,
  ExternalLink,
  RefreshCw,
  QrCode
} from 'lucide-react';

interface TestBarcodeItem {
  id: string;
  title: string;
  type: 'FG_SERIAL' | 'MOTHER_BOX' | 'FORD_AIAG' | 'GS1';
  symbology: string;
  rawPayload: string;
  cleanCode: string;
  description: string;
  qrDataUrl?: string;
}

export const DatalogicScannerDiagnosticsModal: React.FC = () => {
  const {
    settings,
    updateSettings,
    lastScan,
    scanHistory,
    isWebSerialSupported,
    isWebSerialConnected,
    connectWebSerial,
    disconnectWebSerial,
    simulateScan,
    simulateHardwareKeyWedge,
    isDiagnosticsOpen,
    setIsDiagnosticsOpen
  } = useDatalogicScanner();

  const { isGerman } = useLanguage();
  const [activeTab, setActiveTab] = useState<'bench' | 'history' | 'settings' | 'barcodes'>('bench');
  const [testBarcodes, setTestBarcodes] = useState<TestBarcodeItem[]>([
    {
      id: 'test-1',
      title: 'Brake Caliper FG Unit (Data Matrix / Direct Part Mark)',
      type: 'FG_SERIAL',
      symbology: 'DATA_MATRIX (ECC200)',
      rawPayload: 'FG-BRK-20260901-001',
      cleanCode: 'FG-BRK-20260901-001',
      description: 'Single component 2D code for Station 1 Packaging buffer'
    },
    {
      id: 'test-2',
      title: 'Datalogic AIM-Prefixed FG Unit',
      type: 'FG_SERIAL',
      symbology: 'DATA_MATRIX with AIM ID',
      rawPayload: ']d1FG-BRK-20260901-002',
      cleanCode: 'FG-BRK-20260901-002',
      description: 'Scanner emits ]d1 ISO identifier before serial'
    },
    {
      id: 'test-3',
      title: 'Mother Box Aggregate QR Code',
      type: 'MOTHER_BOX',
      symbology: 'QR_CODE (Model 2)',
      rawPayload: 'BOX-20260901-BRK-001',
      cleanCode: 'BOX-20260901-BRK-001',
      description: 'Box-level aggregation label for Station 2 Dispatch & Station 3 Sister Concern'
    },
    {
      id: 'test-4',
      title: 'Ford AIAG B-10 Automotive Data Matrix',
      type: 'FORD_AIAG',
      symbology: 'DATA_MATRIX (ISO 15434)',
      rawPayload: '[)>*06*PBRK-2026-X1*SFG-BRK-20260901-003*Q1*',
      cleanCode: 'FG-BRK-20260901-003',
      description: 'Ford standard composite trailer containing Part No (P) and Serial (S)'
    },
    {
      id: 'test-5',
      title: 'GS1 Application Identifier DataMatrix',
      type: 'GS1',
      symbology: 'GS1_DATAMATRIX',
      rawPayload: '(21)FG-ENG-20260901-004',
      cleanCode: 'FG-ENG-20260901-004',
      description: 'Global standard serial with AI (21)'
    }
  ]);

  const [serialConnecting, setSerialConnecting] = useState(false);
  const [serialError, setSerialError] = useState<string | null>(null);

  // Generate real QR images for on-screen test scanning
  useEffect(() => {
    let isMounted = true;
    const generateAll = async () => {
      const updated = await Promise.all(
        testBarcodes.map(async (item) => {
          const url = await generateQRDataUrl(item.rawPayload, { width: 180, margin: 1 });
          return { ...item, qrDataUrl: url };
        })
      );
      if (isMounted) {
        setTestBarcodes(updated);
      }
    };

    generateAll();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSerialToggle = async () => {
    setSerialError(null);
    if (isWebSerialConnected) {
      await disconnectWebSerial();
    } else {
      setSerialConnecting(true);
      try {
        await connectWebSerial();
      } catch (err: any) {
        setSerialError(err?.message || 'Failed to connect serial port');
      } finally {
        setSerialConnecting(false);
      }
    }
  };

  if (!isDiagnosticsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white font-bold">
              <Scan className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Datalogic Gryphon™ 4500 Handheld 2D Imager
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-semibold">
                  GD4500 Corded
                </span>
              </div>
              <p className="text-xs text-slate-400">
                End-to-End Automotive 2D Barcode & QR Code Integration Hub
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDiagnosticsOpen(false)}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Hardware Status Ribbon */}
        <div className="px-6 py-2.5 bg-slate-800 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold text-slate-200">USB Keyboard Wedge:</span>
              <span className="text-emerald-400 font-mono">Active (Burst &lt; {settings.interCharThresholdMs}ms)</span>
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <Usb className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-semibold text-slate-200">USB-COM Serial:</span>
              {isWebSerialConnected ? (
                <span className="text-emerald-400 font-mono font-semibold">Connected</span>
              ) : (
                <span className="text-slate-400 font-mono">Standby</span>
              )}
            </div>

            <div className="hidden md:flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-slate-200">Green Spot™:</span>
              <span className="text-amber-300">Enabled</span>
            </div>
          </div>

          {isWebSerialSupported && (
            <button
              type="button"
              onClick={handleSerialToggle}
              disabled={serialConnecting}
              className={`px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                isWebSerialConnected
                  ? 'bg-rose-900/60 hover:bg-rose-900 text-rose-200 border border-rose-700'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
              }`}
            >
              <Usb className="w-3.5 h-3.5" />
              <span>
                {serialConnecting
                  ? 'Connecting...'
                  : isWebSerialConnected
                  ? 'Disconnect Serial'
                  : 'Connect USB-COM Port'}
              </span>
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200 px-6 bg-slate-50 text-xs font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('bench')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'bench'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>On-Screen Barcode Test Bench</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'history'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Scan Telemetry Log ({scanHistory.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('barcodes')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'barcodes'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>Gryphon 4500 Setup Guide</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`py-3 px-4 border-b-2 font-semibold transition-colors flex items-center gap-2 ${
              activeTab === 'settings'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings2 className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {serialError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{serialError}</span>
            </div>
          )}

          {/* TAB 1: Test Bench */}
          {activeTab === 'bench' && (
            <div className="space-y-6">
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>Ready for Physical Datalogic Gryphon GD4500 Scanning</span>
                    </h3>
                    <p className="text-xs text-emerald-800 mt-1 leading-relaxed">
                      Point your corded <strong>Datalogic Gryphon GD4500</strong> imager directly at any of the 2D codes below and pull the trigger.
                      The scanner will illuminate with its red aimer, decode the symbol, project the green spot, and feed the data instantly into the Ford Traceability engine.
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] font-mono text-emerald-700 block">
                      Audio Beep: {settings.audioFeedback ? 'ON' : 'OFF'}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 block">
                      AIM ID Strip: {settings.stripAimId ? 'ON' : 'OFF'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Grid of Scannable Barcodes */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {testBarcodes.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs hover:border-blue-400 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold">
                          {item.type}
                        </span>
                        <span className="text-[10px] text-blue-600 font-mono">
                          {item.symbology}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 mb-1">{item.title}</h4>
                      <p className="text-[11px] text-slate-500 mb-3">{item.description}</p>
                    </div>

                    <div className="flex flex-col items-center justify-center p-3 bg-slate-50 border border-slate-100 rounded-lg mb-3">
                      {item.qrDataUrl ? (
                        <img
                          src={item.qrDataUrl}
                          alt={item.title}
                          className="w-32 h-32 object-contain bg-white p-1 rounded border border-slate-200 shadow-2xs"
                        />
                      ) : (
                        <div className="w-32 h-32 flex items-center justify-center text-xs text-slate-400">
                          Generating...
                        </div>
                      )}
                      <span className="mt-2 text-[10px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200 max-w-full truncate">
                        {item.cleanCode}
                      </span>
                    </div>

                    {/* Simulation trigger buttons */}
                    <div className="grid grid-cols-2 gap-2 mt-auto">
                      <button
                        type="button"
                        onClick={() => simulateScan(item.rawPayload)}
                        className="py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                        title="Simulate direct decoded scan event"
                      >
                        <Play className="w-3 h-3" />
                        <span>Direct Scan</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => simulateHardwareKeyWedge(item.rawPayload)}
                        className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors"
                        title="Simulate 10ms hardware keystroke burst from scanner microcontroller"
                      >
                        <Cpu className="w-3 h-3" />
                        <span>Keystroke Burst</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Last Scan Feedback Display */}
              {lastScan && (
                <div className="p-4 bg-slate-900 text-white rounded-xl shadow-lg border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Last Decoded Barcode Event</span>
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {new Date(lastScan.timestamp).toLocaleTimeString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] block">Decoded Code</span>
                      <span className="font-mono font-bold text-white text-sm">{lastScan.cleanCode}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">Symbology</span>
                      <span className="font-mono text-emerald-300">{lastScan.symbology}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">Classification</span>
                      <span className="font-mono text-blue-300">{lastScan.codeType}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] block">Interface / Latency</span>
                      <span className="font-mono text-amber-300">
                        {lastScan.source}
                        {lastScan.interKeyLatencyAvg ? ` (${lastScan.interKeyLatencyAvg.toFixed(1)}ms)` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Scan Telemetry History */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Real-Time Scan History Buffer
                </h3>
                <span className="text-xs text-slate-500">
                  Total captures: {scanHistory.length}
                </span>
              </div>

              {scanHistory.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs">
                  No scans recorded in current session. Point your Gryphon GD4500 and scan a code.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Time</th>
                        <th className="py-2.5 px-3">Clean Code</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Symbology</th>
                        <th className="py-2.5 px-3">Interface</th>
                        <th className="py-2.5 px-3">Raw Input</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {scanHistory.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-slate-500">
                            {new Date(item.timestamp).toLocaleTimeString()}
                          </td>
                          <td className="py-2 px-3 font-bold text-slate-900">
                            {item.cleanCode}
                          </td>
                          <td className="py-2 px-3">
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                              {item.codeType}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-emerald-700">
                            {item.symbology}
                          </td>
                          <td className="py-2 px-3 text-amber-700">
                            {item.source}
                          </td>
                          <td className="py-2 px-3 text-slate-400 truncate max-w-[200px]" title={item.rawCode}>
                            {item.rawCode}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Datalogic Gryphon 4500 Hardware Setup Guide */}
          {activeTab === 'barcodes' && (
            <div className="space-y-6 text-xs text-slate-700">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Datalogic Gryphon GD4500 Quick Programming Reference
                </h3>
                <p className="leading-relaxed">
                  The GD4500 corded imager works out of the box in <strong>USB Keyboard Wedge</strong> mode with zero drivers needed.
                  To ensure optimal performance in automotive traceability, the scanner should be configured with standard Enter suffix.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border border-slate-200 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <Usb className="w-4 h-4 text-blue-600" />
                    <span>Mode 1: USB Keyboard Wedge (Recommended)</span>
                  </h4>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    1. Plug the Datalogic Gryphon GD4500 USB cable into your workstation.<br />
                    2. Scan the <em>Restore USB Keyboard Default</em> barcode from the Datalogic Quick Reference Guide.<br />
                    3. Scan the <em>Enter Suffix (CR/LF)</em> barcode.<br />
                    4. The web app automatically listens for rapid keystroke bursts without requiring focus.
                  </p>
                </div>

                <div className="p-4 border border-slate-200 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-900 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-emerald-600" />
                    <span>Mode 2: USB-COM (Virtual COM Port)</span>
                  </h4>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    1. Scan the <em>USB-COM Mode</em> programming barcode on the scanner.<br />
                    2. Click the <strong>Connect USB-COM Port</strong> button in this modal.<br />
                    3. Select the Datalogic device from the browser popup.<br />
                    4. Scans will stream continuously even when the browser is completely in the background.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-amber-900 text-[11px]">
                <p className="font-bold">Automotive Symbologies Configured:</p>
                <ul className="list-disc list-inside space-y-1 text-amber-800">
                  <li><strong>Data Matrix (ECC 200)</strong>: Direct Part Marking (DPM) and laser etched serial tags on brake discs, engines, gears.</li>
                  <li><strong>QR Code (Model 2)</strong>: Aggregated Mother Box label tags containing full component pedigree.</li>
                  <li><strong>Ford AIAG B-10 Syntax</strong>: ISO/IEC 15434 data trailers with P/S/Q identifiers.</li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 4: Scanner Engine Settings */}
          {activeTab === 'settings' && (
            <div className="space-y-4 max-w-xl">
              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Hardware Wedge Listener</h4>
                  <p className="text-[11px] text-slate-500">Capture background keystroke bursts from GD4500 USB</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) => updateSettings({ enabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Strip AIM Symbology Identifiers</h4>
                  <p className="text-[11px] text-slate-500">Remove ]d1, ]Q1, ]C0 prefixes from decoded payloads</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.stripAimId}
                  onChange={(e) => updateSettings({ stripAimId: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Parse Automotive Structured Data</h4>
                  <p className="text-[11px] text-slate-500">Extract pure serials from Ford AIAG, GS1, and JSON formats</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.parseStructuredData}
                  onChange={(e) => updateSettings({ parseStructuredData: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Audio Feedback (Good Read Tone)</h4>
                  <p className="text-[11px] text-slate-500">Play authentic Datalogic 1800Hz-2400Hz frequency chime</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.audioFeedback}
                  onChange={(e) => updateSettings({ audioFeedback: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </div>

              <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Datalogic Green Spot™ Animation</h4>
                  <p className="text-[11px] text-slate-500">Visual feedback simulating the physical green spot</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.greenSpotVisual}
                  onChange={(e) => updateSettings({ greenSpotVisual: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
              </div>

              <div className="p-3 border border-slate-200 rounded-lg space-y-1.5">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold text-slate-900">Hardware Burst Threshold (ms)</h4>
                  <span className="text-xs font-mono font-bold text-blue-600">{settings.interCharThresholdMs} ms</span>
                </div>
                <p className="text-[11px] text-slate-500">Max delay between characters to separate scanner from human typing</p>
                <input
                  type="range"
                  min="20"
                  max="80"
                  value={settings.interCharThresholdMs}
                  onChange={(e) => updateSettings({ interCharThresholdMs: parseInt(e.target.value, 10) })}
                  className="w-full"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Datalogic Gryphon 4500 Series Integration v1.0 • Ford Automotive Traceability</span>
          </div>
          <button
            type="button"
            onClick={() => setIsDiagnosticsOpen(false)}
            className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold transition-colors"
          >
            Close Diagnostics
          </button>
        </div>
      </div>
    </div>
  );
};

