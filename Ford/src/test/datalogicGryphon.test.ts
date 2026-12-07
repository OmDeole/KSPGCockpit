import { parseDatalogicBarcode } from '../services/datalogicParser';
import { DatalogicGryphonScannerService } from '../services/datalogicScannerService';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`TEST FAILED: ${message}`);
  }
  console.log(`✓ ${message}`);
}

console.log('--- RUNNING DATALOGIC GRYPHON 4500 SCANNER INTEGRATION TESTS ---');

// Test 1: Plain Finished Good Serial Number (Direct Part Mark)
const test1 = parseDatalogicBarcode('FG-BRK-20260901-001\r');
assert(test1.cleanCode === 'FG-BRK-20260901-001', 'Plain FG serial should be trimmed and cleaned of CR');
assert(test1.codeType === 'FG_SERIAL', 'Should classify as FG_SERIAL');
assert(test1.symbology === 'DATA_MATRIX', 'Automotive part should default to Data Matrix (ECC200)');

// Test 2: Datalogic AIM ID Prefix (]d1 = Data Matrix)
const test2 = parseDatalogicBarcode(']d1FG-BRK-20260901-002\r\n');
assert(test2.cleanCode === 'FG-BRK-20260901-002', 'Should strip ]d1 AIM ID prefix');
assert(test2.metadata?.aimId === ']d1', 'Should record AIM ID ]d1 in metadata');
assert(test2.symbology === 'DATA_MATRIX', 'Symbology should be DATA_MATRIX from AIM ID');
assert(test2.codeType === 'FG_SERIAL', 'Classification should be FG_SERIAL');

// Test 3: Datalogic AIM ID Prefix for QR Code (]Q1 = QR Code)
const test3 = parseDatalogicBarcode(']Q1BOX-20260901-BRK-001\r');
assert(test3.cleanCode === 'BOX-20260901-BRK-001', 'Should strip ]Q1 AIM ID prefix from Mother Box');
assert(test3.symbology === 'QR_CODE', 'Symbology should be QR_CODE from AIM ID');
assert(test3.codeType === 'MOTHER_BOX', 'Should classify as MOTHER_BOX');

// Test 4: Ford AIAG B-10 Automotive Data Matrix Format
// Syntax: [)>*06*P<PartNo>*S<Serial>*Q<Qty>*
const test4 = parseDatalogicBarcode('[)>*06*PBRK-2026-X1*SFG-BRK-20260901-003*Q1*');
assert(test4.cleanCode === 'FG-BRK-20260901-003', 'Should extract clean serial from Ford AIAG trailer');
assert(test4.metadata?.partNumber === 'BRK-2026-X1', 'Should extract Part Number from Ford AIAG');
assert(test4.metadata?.quantity === 1, 'Should extract Quantity from Ford AIAG');
assert(test4.codeType === 'FG_SERIAL', 'Should classify as FG_SERIAL');
assert(test4.symbology === 'DATA_MATRIX', 'Ford AIAG should be Data Matrix');

// Test 5: GS1 Application Identifier (21)
const test5 = parseDatalogicBarcode('(21)FG-ENG-20260901-004');
assert(test5.cleanCode === 'FG-ENG-20260901-004', 'Should extract clean serial from GS1 AI (21)');
assert(test5.codeType === 'FG_SERIAL', 'Should classify as FG_SERIAL');
assert(test5.symbology === 'GS1_DATAMATRIX', 'Should classify as GS1_DATAMATRIX');

// Test 6: Formatted Mother Box JSON QR Code Payload
const motherBoxJson = JSON.stringify({
  type: 'MOTHER_BOX',
  boxId: 'BOX-20260901-BRK-005',
  pn: 'BRK-2026-X1',
  qty: 10,
  std: 'IATF-16949'
});
const test6 = parseDatalogicBarcode(motherBoxJson);
assert(test6.cleanCode === 'BOX-20260901-BRK-005', 'Should extract boxId from structured JSON QR');
assert(test6.codeType === 'MOTHER_BOX', 'Should classify as MOTHER_BOX');
assert(test6.symbology === 'QR_CODE', 'JSON payload should default to QR_CODE');

// Test 7: Formatted FG Unit JSON QR Code Payload
const fgJson = JSON.stringify({
  type: 'FG_UNIT',
  sn: 'FG-FP-20260902-101',
  pn: 'FP-2026-V8',
  std: 'IATF-16949'
});
const test7 = parseDatalogicBarcode(fgJson);
assert(test7.cleanCode === 'FG-FP-20260902-101', 'Should extract sn from structured JSON QR');
assert(test7.codeType === 'FG_SERIAL', 'Should classify as FG_SERIAL');

// Test 8: Datalogic Scanner Service Singleton & Subscription Priority
const service = DatalogicGryphonScannerService.getInstance();
let highPriorityCalled: boolean = false;
let normalPriorityCalled: boolean = false;

const unsubHigh = service.subscribe((scan) => {
  highPriorityCalled = true;
  return true; // Mark as handled, stops propagation
}, 100);

const unsubNormal = service.subscribe((scan) => {
  normalPriorityCalled = true;
}, 10);

service.simulateScan(']d1FG-BRK-20260901-099');
// Use Boolean cast so TS doesn't narrow the mutable flags
assert(Boolean(highPriorityCalled), 'High priority subscriber (active modal) must receive scan first');
assert(!normalPriorityCalled, 'Normal priority subscriber must not receive scan when handled by modal');

unsubHigh();
unsubNormal();

console.log('ALL DATALOGIC GRYPHON 4500 INTEGRATION TESTS PASSED PERFECTLY!');

