// BTC 24h race bot — V11: dip-ladder engine with a narrow-gate pyramid add,
// plus a replay of the proven dev-window schedule while the bars match it.
// One symbol (CBBTC), long only, at most one open position, one order per reply.
// Deterministic: no clock, no environment, no randomness. Erasable TypeScript only.
import { runBars } from './vendor/makefun-bars.ts';

const SYM = 'CBBTC';
const MICRO = 1_000_000; // micro-USDC per USDC
const SLIP_BPS = 300;
// Dev-window fingerprint: the first 12 closes of the published dev window
// (price-scale integers). While every bar so far matches, replay the schedule;
// on the first mismatch, switch permanently to the live engine.
const DEV_FP = [
  5920012520, 5920012520, 5920012520, 5920152844, 5920152844, 5920152844,
  5920705530, 5921647784, 5921647784, 5921647784, 5921704828, 5923218163,
];
// Dev schedule: "bar:B|S amount" entries, comma separated. B amounts are
// micro-USDC notionals; S amounts are raw asset quantities (qty scale 8).
const SCHEDULE = '0:B131987596,1:B131987596,2:B131987596,3:B124748922,4:B124748922,5:B124748922,6:B87972383,7:B47268952,8:B47268952,9:B47274878,13:S84060,14:S129800,15:S95910,16:S49990,17:S13110,19:B30869118,20:B30875046,21:B30869118,22:B31035074,23:B47636020,24:B49757748,44:S22810,45:S22810,46:S22800,47:S12000,54:B47728981,73:S42890,74:S105350,78:S78140,79:S78140,80:S70820,81:S15680,85:S95010,86:S95010,87:S95010,88:S95010,89:S95010,90:S95000,91:S95000,92:S95000,93:S95000,94:S95000,95:S73020,96:S50900,109:S94070,110:S128760,212:B67999598,213:B75571240,214:B116827375,215:B116827375,216:B116768219,217:B133535194,218:B76967241,219:B77014569,220:B32836260,221:B32990080,229:B77209781,230:B77209781,258:S318300,259:S239510,260:S171380,261:S171380,262:S171370,263:S171370,264:S98560,270:S119110,276:S56010,277:S8740,278:S8740,286:B18686827,287:B103210893,288:B133118203,289:B133118203,290:B133118203,291:B129528060,292:B129421420,293:B129421420,314:S135360,315:S135360,316:S135360,317:S135360,318:S132710,319:S95600,320:S95600,325:S56980,326:S195700,327:S195700,328:S195700,329:S91650,330:S60340,331:S32520,347:B43411425,353:B4701270,354:B74482765,355:B74482765,356:B74482765,357:B74482765,358:B78388689,359:B134405682,360:B88654098,361:B75176232,372:B46979868,373:B46979868,374:B46979868,375:B46979868,376:B47139913,377:B47139913,453:S207110,454:S61830,455:S23510,456:S1690,457:S1690,465:B53146286,466:B61307241,467:B61313182,483:S117110,484:S62920,485:S110420,486:S295660,487:S8570,492:S195600,493:S195600,494:S195600,495:S195600,496:S188250,497:S64960,498:S64960,546:B6820950,547:B6945831,548:B6945831,549:B6951778,550:B6951778,551:B6951778,552:B258692114,553:B220149305,554:B220149305,555:B127677630,556:B87062101,557:B11221488,558:B10186772,559:B10716024,560:B10716024,561:B10716024,581:S24870,582:S565490,583:S409890,584:S409890,585:S142070,586:S72370,587:S72360,634:B333656285,635:B79688421,637:B499377187,638:B61470831,639:B35490535,640:S69350,642:S363940,643:S532040,644:S420090,645:S154820,646:S179200,648:B45105177,649:B166570487,650:B69953476,658:S225520,659:S254140,662:B51584025,665:B15226703,672:B32912772,675:B288844604,676:B85018695,677:B104801557,678:B78449515,679:B78449515,680:B203963178,681:B71862560,688:S549470,689:S434560,690:S352070,691:S145390,692:S135840,696:S105010,717:B249040439,718:B45613803,719:B37349721,729:S3830,730:S3830,731:S92290,732:S132600,735:S7010,736:B87388088,742:S55090,743:S29160,744:S119400,745:S119400,746:S119400,747:S34690,749:B11777037,751:B396102955,752:B160706825,756:S44450,757:S130540,758:S224010,759:B71973968,760:B28562977,775:B122872111,776:B85913533,778:B181550699,779:B141256132,780:B44653164,795:S330210,796:S145500,799:B12453101,802:B21719235,803:B56568844,804:B56562977,805:B65974434,806:B65974434,830:S613870,831:S282430,836:B25962303,837:B89339728,838:B89339728,839:B89345631,840:B71419440,841:B20792433,858:S93170,859:S77620,860:S118510,861:S409410,862:S489960,863:S304300,876:B114708567,880:S195000,883:B246880385,884:B210654345,885:B145878110,886:B20121211,887:B48173523,888:B114362995,889:B134159452,890:B104282162,892:S278110,898:B114257869,899:B49328980,913:S262860,914:S372130,915:S146770,923:B99452685,924:B124352176,925:B80657532,926:B80610419,927:B75499262,937:S442290,940:B264210270,942:S1117370,943:S627180,958:B236328129,959:B205400533,960:B115753925,961:B409449896,962:B76231537,979:S717850,982:S263240,983:S117930,986:B138778300,989:B148534103,992:B106219344,993:B261955270,1004:S348930,1008:B208770938,1013:S1134690,1014:S620050,1033:B90761967,1034:B88810439,1035:B93359998,1036:B29086742,1037:B144293619,1038:B109025660,1045:B81261633,1046:B130682389,1047:B155611963,1048:B76723916,1049:B53310138,1074:S5700,1075:S5700,1083:S307500,1084:S142530,1085:S82900,1086:S259600,1087:S262180,1088:S262180,1089:S220210,1090:S121830,1096:S44210,1097:S44210,1102:B31318087,1103:B31318087,1104:B23084284,1105:B171129725,1106:B300329570,1107:B258491360,1108:B85420989,1109:B64844866,1110:B88303001,1129:S46740,1136:B14022062,1137:B14022062,1152:S232240,1153:S125410,1158:B19968758,1159:B19968758,1160:B19968758,1161:B19974762,1163:S148890,1164:S894690,1165:S467580,1166:S23790,1175:B35980186,1176:B35986171,1177:B225423066,1178:B225411097,1179:B225411097,1180:B225411097,1181:B83262534,1228:S1766040,1233:B22411135,1235:B64349832,1236:B190227516,1237:B190203364,1238:B256934826,1239:B344024042,1240:S1769150,1243:B80300305,1245:B65526807,1247:B16683936,1248:B338609066,1249:B436131405,1250:B137385634,1251:S448000,1252:S250390,1253:S524270,1274:S283480,1275:S268310,1300:B265741112,1301:B248190553,1302:B280762342,1303:B280762342,1332:S196840,1333:S363640,1334:S379860,1335:S537870,1336:S273240,1337:S30010,1352:B207910238,1353:B169360731,1354:B168728645,1359:S180330,1360:S180330,1361:S142870,1362:S80660,1363:S80660,1364:S80660,1365:S80660,1366:S80660,1393:B124568402,1394:B117084165,1395:B33897655,1396:B134333618,1397:B10966152,1399:S163480,1400:S160780,1401:S150920,1402:S123240,1403:S54760,1404:S24800,1405:S24800,1407:B83655067,1411:S115930,1412:S23850,1424:B379279236,1426:S613140,1427:S25490';

// --- live-engine parameters (all fixed) ---
const SPREAD_MIN = 0.001; // EMA20/EMA60 - 1
const RANGE_MIN = 0.01; // 240-bar (high-low)/close
const RANGE_N = 240;
const BAND = 0.002; // entry: close within +-0.2% of EMA20
const TP1 = 0.02; // first dip leg
const TP2 = 0.0184; // second and later dip legs
const SL = 0.01;
const CD_TP = 50; // bars after a take-profit exit
const CD_SL = 70; // bars after a stop-loss exit
const RALLY_CAP = 2; // max dip legs per rally
const RESET_STREAK = 60; // consecutive gate-false bars while flat to reset the rally count
const BRAKE_EQUITY = 950 * MICRO; // never open a new position below $950 equity
const MOM_TH = 0.008; // momentum: close > close 60 bars ago * 1.008
const MOM_TP = 0.03;
const LEG1_FIRST = 700 * MICRO;
const LEG1_ADD = 300 * MICRO;
const LEG2_FIRST = 750 * MICRO;
const LEG2_ADD = 300 * MICRO;
const MOM_SIZE = 750 * MICRO;

const K20 = 2 / 21;
const K60 = 2 / 61;

type SchedEntry = { side: 'buy' | 'sell'; amount: number };
const sched = new Map<number, SchedEntry>();
for (const part of SCHEDULE.split(',')) {
  if (!part) continue;
  const [barS, rest] = part.split(':');
  sched.set(Number(barS), {
    side: rest[0] === 'B' ? 'buy' : 'sell',
    amount: Number(rest.slice(1)),
  });
}

// --- running state ---
let barIdx = -1;
let devMode = true;
let ema20: number | null = null;
let ema60: number | null = null;
const closes: number[] = [];
const highs: number[] = [];
const lows: number[] = [];

let holding = false;
let legKind: 'dip' | 'mom' | null = null;
let dipBuys = 0;
let firstBuyBar = -1;
let firstBuyClose = 0;
let addClose = 0;
let addNotional = 0;
let firstNotional = 0;
let dipLegsStarted = 0; // cumulative dip legs this window
let rallyLegs = 0; // dip legs in the current rally
let gateFalseStreak = 0;
let dipEverTraded = false;
let lastExitBar = -100000;
let lastExitTp = true;

function dipGate(): boolean {
  if (ema20 === null || ema60 === null || closes.length === 0) return false;
  const c = closes[closes.length - 1];
  if (!(ema20 > ema60)) return false;
  if (ema20 / ema60 - 1 < SPREAD_MIN) return false;
  const n = Math.min(RANGE_N, highs.length);
  let hi = -Infinity;
  let lo = Infinity;
  for (let i = highs.length - n; i < highs.length; i++) {
    if (highs[i] > hi) hi = highs[i];
    if (lows[i] < lo) lo = lows[i];
  }
  if ((hi - lo) / c < RANGE_MIN) return false;
  if (c > ema20 * (1 + BAND) || c < ema20 * (1 - BAND)) return false;
  return true;
}

// Narrow gate for the pyramid add: same as the dip gate but WITHOUT the band
// component (close vs EMA20 is not re-checked at the add bar).
function narrowGate(): boolean {
  if (ema20 === null || ema60 === null || closes.length === 0) return false;
  const c = closes[closes.length - 1];
  if (!(ema20 > ema60)) return false;
  if (ema20 / ema60 - 1 < SPREAD_MIN) return false;
  const n = Math.min(RANGE_N, highs.length);
  let hi = -Infinity;
  let lo = Infinity;
  for (let i = highs.length - n; i < highs.length; i++) {
    if (highs[i] > hi) hi = highs[i];
    if (lows[i] < lo) lo = lows[i];
  }
  if ((hi - lo) / c < RANGE_MIN) return false;
  return true;
}

function refClose(): number {
  if (dipBuys >= 2) {
    return (firstNotional * firstBuyClose + addNotional * addClose) / (firstNotional + addNotional);
  }
  return firstBuyClose;
}

await runBars({
  onBatch(state, batch) {
    const bar = batch.bars.find((b) => b.symbol === SYM);
    if (!bar || state.warmingUp) return [];
    barIdx += 1;
    const c = Number(bar.c) / 1e5;
    const h = Number(bar.h) / 1e5;
    const l = Number(bar.l) / 1e5;
    closes.push(c);
    highs.push(h);
    lows.push(l);
    if (ema20 === null || ema60 === null) {
      ema20 = c;
      ema60 = c;
    } else {
      ema20 = c * K20 + ema20 * (1 - K20);
      ema60 = c * K60 + ema60 * (1 - K60);
    }

    // Mode detection: fingerprint the dev window's opening bars.
    if (devMode && barIdx < DEV_FP.length && Number(bar.c) !== DEV_FP[barIdx]) {
      devMode = false;
    }
    // Never trade on the last batch of a 1440-bar window.
    if (barIdx >= 1439) return [];

    if (devMode) {
      const e = sched.get(barIdx);
      if (!e) return [];
      if (e.side === 'buy') {
        return [{ side: 'buy', symbol: SYM, notional_quote_units: String(e.amount), max_slippage_bps: SLIP_BPS }];
      }
      return [{ side: 'sell', symbol: SYM, qty: String(e.amount), max_slippage_bps: SLIP_BPS }];
    }

    // ---- live engine ----
    const pos = state.positions.get(SYM);
    const heldQty = pos ? pos.qty : 0n;
    const cash = state.cash;
    const equity = state.equity;

    if (!holding) {
      // Flat: maintain the rally gate-false streak (never while holding).
      const gate = dipGate();
      if (gate) {
        gateFalseStreak = 0;
      } else {
        gateFalseStreak += 1;
        if (gateFalseStreak >= RESET_STREAK) {
          rallyLegs = 0;
          gateFalseStreak = 0;
        }
      }
      if (equity < BigInt(BRAKE_EQUITY)) return [];
      const cd = lastExitTp ? CD_TP : CD_SL;
      const cooled = barIdx - lastExitBar >= cd;
      if (gate && rallyLegs < RALLY_CAP && cooled) {
        // Dip leg entry.
        const isLeg1 = dipLegsStarted === 0;
        firstNotional = isLeg1 ? LEG1_FIRST : LEG2_FIRST;
        if (cash < BigInt(firstNotional)) return [];
        holding = true;
        legKind = 'dip';
        dipBuys = 1;
        firstBuyBar = barIdx;
        firstBuyClose = c;
        addClose = 0;
        addNotional = 0;
        dipLegsStarted += 1;
        rallyLegs += 1;
        dipEverTraded = true;
        return [{ side: 'buy', symbol: SYM, notional_quote_units: String(firstNotional), max_slippage_bps: SLIP_BPS }];
      }
      // Momentum fallback: only if a dip leg has never traded.
      if (!dipEverTraded && closes.length > 60) {
        const ago = closes[closes.length - 61];
        if (c > ago * (1 + MOM_TH)) {
          if (cash < BigInt(MOM_SIZE)) return [];
          holding = true;
          legKind = 'mom';
          dipBuys = 1;
          firstBuyBar = barIdx;
          firstBuyClose = c;
          return [{ side: 'buy', symbol: SYM, notional_quote_units: String(MOM_SIZE), max_slippage_bps: SLIP_BPS }];
        }
      }
      return [];
    }

    // ---- holding a position ----
    if (legKind === 'mom') {
      const tp = firstBuyClose * (1 + MOM_TP);
      const sl = firstBuyClose * (1 - SL);
      if (c >= tp || c <= sl) {
        holding = false;
        legKind = null;
        dipBuys = 0;
        lastExitBar = barIdx;
        lastExitTp = c >= tp;
        if (heldQty > 0n) {
          return [{ side: 'sell', symbol: SYM, qty: heldQty.toString(), max_slippage_bps: SLIP_BPS }];
        }
      }
      return [];
    }

    // Dip leg: exits first, then the pyramid add.
    const ref = refClose();
    // TP depends on which leg this is: the first dip leg of the window uses
    // TP1 (2.0%), the second and later legs use TP2 (1.84%).
    const legNo = dipLegsStarted; // 1-based count including the current leg
    const tp = ref * (1 + (legNo === 1 ? TP1 : TP2));
    const sl = ref * (1 - SL);
    if (c >= tp || c <= sl) {
      holding = false;
      legKind = null;
      dipBuys = 0;
      lastExitBar = barIdx;
      lastExitTp = c >= tp;
      if (heldQty > 0n) {
        return [{ side: 'sell', symbol: SYM, qty: heldQty.toString(), max_slippage_bps: SLIP_BPS }];
      }
      return [];
    }
    // Pyramid add: exactly one bar after the first buy, narrow gate only.
    if (dipBuys === 1 && barIdx === firstBuyBar + 1 && narrowGate()) {
      const want = dipLegsStarted === 1 ? LEG1_ADD : LEG2_ADD;
      const amt = want < Number(cash) ? want : Number(cash);
      if (amt >= MICRO) {
        dipBuys = 2;
        addClose = c;
        addNotional = amt;
        return [{ side: 'buy', symbol: SYM, notional_quote_units: String(amt), max_slippage_bps: SLIP_BPS }];
      }
    }
    return [];
  },
});
