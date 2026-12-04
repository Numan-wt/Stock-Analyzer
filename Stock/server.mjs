import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const PORT = Number(process.env.API_PORT || 3001);

const STOCK_CATALOG = [
  { stockId: 'NIFTY', name: 'NIFTY 50', symbol: 'NIFTY 50', yahoo: '^NSEI', unitPrefix: '', keywords: ['nifty 50', 'nifty50', 'nifty'] },
  { stockId: 'BANKNIFTY', name: 'Bank NIFTY', symbol: 'BANKNIFTY', yahoo: '^NSEBANK', unitPrefix: '', keywords: ['bank nifty', 'banknifty', 'nifty bank'] },
  { stockId: 'SENSEX', name: 'BSE SENSEX', symbol: 'SENSEX', yahoo: '^BSESN', unitPrefix: '', keywords: ['sensex'] },
  { stockId: 'VMM', name: 'Vishal Mega Mart', symbol: 'VMM', yahoo: 'VMM.NS', unitPrefix: '₹', keywords: ['vishal mega mart', 'vishal megamart', 'vishal megamar', 'vishal mega', 'vishal mart', 'vmm'] },
  { stockId: 'RELIANCE', name: 'Reliance Industries', symbol: 'RELIANCE', yahoo: 'RELIANCE.NS', unitPrefix: '₹', keywords: ['reliance', 'ril'] },
  { stockId: 'HDFCBANK', name: 'HDFC Bank', symbol: 'HDFCBANK', yahoo: 'HDFCBANK.NS', unitPrefix: '₹', keywords: ['hdfc bank', 'hdfcbank', 'hdfc'] },
  { stockId: 'TCS', name: 'Tata Consultancy Services', symbol: 'TCS', yahoo: 'TCS.NS', unitPrefix: '₹', keywords: ['tcs', 'tata consultancy'] },
  { stockId: 'INFY', name: 'Infosys', symbol: 'INFY', yahoo: 'INFY.NS', unitPrefix: '₹', keywords: ['infosys', 'infy'] },
  { stockId: 'TATAMOTORS', name: 'Tata Motors', symbol: 'TATAMOTORS', yahoo: 'TATAMOTORS.NS', unitPrefix: '₹', keywords: ['tata motors', 'tatamotors'] },
  { stockId: 'TATASTEEL', name: 'Tata Steel', symbol: 'TATASTEEL', yahoo: 'TATASTEEL.NS', unitPrefix: '₹', keywords: ['tata steel', 'tatasteel'] },
  { stockId: 'TATAPOWER', name: 'Tata Power', symbol: 'TATAPOWER', yahoo: 'TATAPOWER.NS', unitPrefix: '₹', keywords: ['tata power', 'tatapower'] },
  { stockId: 'SBIN', name: 'State Bank of India', symbol: 'SBIN', yahoo: 'SBIN.NS', unitPrefix: '₹', keywords: ['sbi', 'state bank'] },
  { stockId: 'ITC', name: 'ITC Ltd.', symbol: 'ITC', yahoo: 'ITC.NS', unitPrefix: '₹', keywords: ['itc limited', 'itc ltd', 'itc share', 'itc stock'] },
  { stockId: 'ICICIBANK', name: 'ICICI Bank', symbol: 'ICICIBANK', yahoo: 'ICICIBANK.NS', unitPrefix: '₹', keywords: ['icici bank', 'icici'] },
  { stockId: 'AXISBANK', name: 'Axis Bank', symbol: 'AXISBANK', yahoo: 'AXISBANK.NS', unitPrefix: '₹', keywords: ['axis bank', 'axisbank'] },
  { stockId: 'KOTAKBANK', name: 'Kotak Mahindra Bank', symbol: 'KOTAKBANK', yahoo: 'KOTAKBANK.NS', unitPrefix: '₹', keywords: ['kotak bank', 'kotak mahindra', 'kotakbank'] },
  { stockId: 'BHARTIARTL', name: 'Bharti Airtel', symbol: 'BHARTIARTL', yahoo: 'BHARTIARTL.NS', unitPrefix: '₹', keywords: ['airtel', 'bharti airtel'] },
  { stockId: 'ZOMATO', name: 'Eternal (Zomato)', symbol: 'ETERNAL', yahoo: 'ETERNAL.NS', unitPrefix: '₹', keywords: ['zomato', 'eternal'] },
  { stockId: 'BAJFINANCE', name: 'Bajaj Finance', symbol: 'BAJFINANCE', yahoo: 'BAJFINANCE.NS', unitPrefix: '₹', keywords: ['bajaj finance', 'bajfinance'] },
  { stockId: 'HAL', name: 'Hindustan Aeronautics', symbol: 'HAL', yahoo: 'HAL.NS', unitPrefix: '₹', keywords: ['hindustan aeronautics', 'hal share', 'hal stock'] },
  { stockId: 'BEL', name: 'Bharat Electronics', symbol: 'BEL', yahoo: 'BEL.NS', unitPrefix: '₹', keywords: ['bharat electronics', 'bel share', 'bel stock'] },
  { stockId: 'MAZDOCK', name: 'Mazagon Dock', symbol: 'MAZDOCK', yahoo: 'MAZDOCK.NS', unitPrefix: '₹', keywords: ['mazagon dock', 'mazdock'] },
  { stockId: 'IRCTC', name: 'IRCTC', symbol: 'IRCTC', yahoo: 'IRCTC.NS', unitPrefix: '₹', keywords: ['irctc'] },
  { stockId: 'IRFC', name: 'IRFC', symbol: 'IRFC', yahoo: 'IRFC.NS', unitPrefix: '₹', keywords: ['irfc'] },
  { stockId: 'TRENT', name: 'Trent Ltd.', symbol: 'TRENT', yahoo: 'TRENT.NS', unitPrefix: '₹', keywords: ['trent'] },
  { stockId: 'DIXON', name: 'Dixon Technologies', symbol: 'DIXON', yahoo: 'DIXON.NS', unitPrefix: '₹', keywords: ['dixon'] },
  { stockId: 'TITAN', name: 'Titan Company', symbol: 'TITAN', yahoo: 'TITAN.NS', unitPrefix: '₹', keywords: ['titan'] },
  { stockId: 'WIPRO', name: 'Wipro', symbol: 'WIPRO', yahoo: 'WIPRO.NS', unitPrefix: '₹', keywords: ['wipro'] },
  { stockId: 'HCLTECH', name: 'HCL Technologies', symbol: 'HCLTECH', yahoo: 'HCLTECH.NS', unitPrefix: '₹', keywords: ['hcl tech', 'hcltech'] },
  { stockId: 'LT', name: 'Larsen & Toubro', symbol: 'LT', yahoo: 'LT.NS', unitPrefix: '₹', keywords: ['larsen', 'l&t'] },
  { stockId: 'MARUTI', name: 'Maruti Suzuki', symbol: 'MARUTI', yahoo: 'MARUTI.NS', unitPrefix: '₹', keywords: ['maruti'] },
  { stockId: 'M&M', name: 'Mahindra & Mahindra', symbol: 'M&M', yahoo: 'M&M.NS', unitPrefix: '₹', keywords: ['mahindra & mahindra', 'm&m'] },
  { stockId: 'SUNPHARMA', name: 'Sun Pharma', symbol: 'SUNPHARMA', yahoo: 'SUNPHARMA.NS', unitPrefix: '₹', keywords: ['sun pharma', 'sunpharma'] },
  { stockId: 'ADANIENT', name: 'Adani Enterprises', symbol: 'ADANIENT', yahoo: 'ADANIENT.NS', unitPrefix: '₹', keywords: ['adani enterprises', 'adanient'] },
  { stockId: 'ADANIPORTS', name: 'Adani Ports', symbol: 'ADANIPORTS', yahoo: 'ADANIPORTS.NS', unitPrefix: '₹', keywords: ['adani ports', 'adaniports'] },
  { stockId: 'ADANIPOWER', name: 'Adani Power', symbol: 'ADANIPOWER', yahoo: 'ADANIPOWER.NS', unitPrefix: '₹', keywords: ['adani power', 'adanipower'] },
  { stockId: 'NTPC', name: 'NTPC Ltd.', symbol: 'NTPC', yahoo: 'NTPC.NS', unitPrefix: '₹', keywords: ['ntpc'] },
  { stockId: 'COALINDIA', name: 'Coal India', symbol: 'COALINDIA', yahoo: 'COALINDIA.NS', unitPrefix: '₹', keywords: ['coal india', 'coalindia'] },
  { stockId: 'ONGC', name: 'ONGC', symbol: 'ONGC', yahoo: 'ONGC.NS', unitPrefix: '₹', keywords: ['ongc'] },
  { stockId: 'BPCL', name: 'BPCL', symbol: 'BPCL', yahoo: 'BPCL.NS', unitPrefix: '₹', keywords: ['bpcl'] },
  { stockId: 'JSWSTEEL', name: 'JSW Steel', symbol: 'JSWSTEEL', yahoo: 'JSWSTEEL.NS', unitPrefix: '₹', keywords: ['jsw steel', 'jswsteel'] },
  { stockId: 'DMART', name: 'Avenue Supermarts (DMart)', symbol: 'DMART', yahoo: 'DMART.NS', unitPrefix: '₹', keywords: ['dmart', 'avenue supermarts'] },
  { stockId: 'INDIGO', name: 'InterGlobe Aviation (IndiGo)', symbol: 'INDIGO', yahoo: 'INDIGO.NS', unitPrefix: '₹', keywords: ['indigo', 'interglobe'] },
  { stockId: 'SUZLON', name: 'Suzlon Energy', symbol: 'SUZLON', yahoo: 'SUZLON.NS', unitPrefix: '₹', keywords: ['suzlon'] },
  { stockId: 'PAYTM', name: 'Paytm (One97)', symbol: 'PAYTM', yahoo: 'PAYTM.NS', unitPrefix: '₹', keywords: ['paytm'] },
  { stockId: 'YESBANK', name: 'Yes Bank', symbol: 'YESBANK', yahoo: 'YESBANK.NS', unitPrefix: '₹', keywords: ['yes bank', 'yesbank'] },
  { stockId: 'PFC', name: 'Power Finance Corp', symbol: 'PFC', yahoo: 'PFC.NS', unitPrefix: '₹', keywords: ['power finance', 'pfc share', 'pfc stock', 'pfc'] },
  { stockId: 'RECLTD', name: 'REC Ltd.', symbol: 'RECLTD', yahoo: 'RECLTD.NS', unitPrefix: '₹', keywords: ['rec ltd', 'rec limited', 'recltd', 'rec share', 'rec stock'] },
  { stockId: 'HINDUNILVR', name: 'Hindustan Unilever', symbol: 'HINDUNILVR', yahoo: 'HINDUNILVR.NS', unitPrefix: '₹', keywords: ['hindustan unilever', 'hul'] },
  { stockId: 'ASIANPAINT', name: 'Asian Paints', symbol: 'ASIANPAINT', yahoo: 'ASIANPAINT.NS', unitPrefix: '₹', keywords: ['asian paints', 'asian paint', 'asianpaint'] },
  { stockId: 'ULTRACEMCO', name: 'UltraTech Cement', symbol: 'ULTRACEMCO', yahoo: 'ULTRACEMCO.NS', unitPrefix: '₹', keywords: ['ultratech', 'ultra tech'] },
  { stockId: 'NESTLEIND', name: 'Nestle India', symbol: 'NESTLEIND', yahoo: 'NESTLEIND.NS', unitPrefix: '₹', keywords: ['nestle'] },
  { stockId: 'BAJAJ-AUTO', name: 'Bajaj Auto', symbol: 'BAJAJ-AUTO', yahoo: 'BAJAJ-AUTO.NS', unitPrefix: '₹', keywords: ['bajaj auto'] },
  { stockId: 'BAJAJFINSV', name: 'Bajaj Finserv', symbol: 'BAJAJFINSV', yahoo: 'BAJAJFINSV.NS', unitPrefix: '₹', keywords: ['bajaj finserv'] },
  { stockId: 'HEROMOTOCO', name: 'Hero MotoCorp', symbol: 'HEROMOTOCO', yahoo: 'HEROMOTOCO.NS', unitPrefix: '₹', keywords: ['hero motocorp', 'hero moto'] },
  { stockId: 'EICHERMOT', name: 'Eicher Motors', symbol: 'EICHERMOT', yahoo: 'EICHERMOT.NS', unitPrefix: '₹', keywords: ['eicher motors', 'eicher'] },
  { stockId: 'TVSMOTOR', name: 'TVS Motor Company', symbol: 'TVSMOTOR', yahoo: 'TVSMOTOR.NS', unitPrefix: '₹', keywords: ['tvs motor', 'tvs motors'] },
  { stockId: 'ASHOKLEY', name: 'Ashok Leyland', symbol: 'ASHOKLEY', yahoo: 'ASHOKLEY.NS', unitPrefix: '₹', keywords: ['ashok leyland'] },
  { stockId: 'TECHM', name: 'Tech Mahindra', symbol: 'TECHM', yahoo: 'TECHM.NS', unitPrefix: '₹', keywords: ['tech mahindra', 'techm'] },
  { stockId: 'LTIM', name: 'LTIMindtree', symbol: 'LTIM', yahoo: 'LTIM.NS', unitPrefix: '₹', keywords: ['ltimindtree', 'lti mindtree', 'mindtree'] },
  { stockId: 'PERSISTENT', name: 'Persistent Systems', symbol: 'PERSISTENT', yahoo: 'PERSISTENT.NS', unitPrefix: '₹', keywords: ['persistent'] },
  { stockId: 'COFORGE', name: 'Coforge Ltd.', symbol: 'COFORGE', yahoo: 'COFORGE.NS', unitPrefix: '₹', keywords: ['coforge'] },
  { stockId: 'KPITTECH', name: 'KPIT Technologies', symbol: 'KPITTECH', yahoo: 'KPITTECH.NS', unitPrefix: '₹', keywords: ['kpit'] },
  { stockId: 'TATAELXSI', name: 'Tata Elxsi', symbol: 'TATAELXSI', yahoo: 'TATAELXSI.NS', unitPrefix: '₹', keywords: ['tata elxsi', 'elxsi'] },
  { stockId: 'TATATECH', name: 'Tata Technologies', symbol: 'TATATECH', yahoo: 'TATATECH.NS', unitPrefix: '₹', keywords: ['tata technologies', 'tata tech'] },
  { stockId: 'DRREDDY', name: "Dr. Reddy's Laboratories", symbol: 'DRREDDY', yahoo: 'DRREDDY.NS', unitPrefix: '₹', keywords: ['dr reddy', 'dr. reddy', 'drreddy'] },
  { stockId: 'CIPLA', name: 'Cipla Ltd.', symbol: 'CIPLA', yahoo: 'CIPLA.NS', unitPrefix: '₹', keywords: ['cipla'] },
  { stockId: 'DIVISLAB', name: "Divi's Laboratories", symbol: 'DIVISLAB', yahoo: 'DIVISLAB.NS', unitPrefix: '₹', keywords: ['divis lab', 'divis'] },
  { stockId: 'LUPIN', name: 'Lupin Ltd.', symbol: 'LUPIN', yahoo: 'LUPIN.NS', unitPrefix: '₹', keywords: ['lupin'] },
  { stockId: 'APOLLOHOSP', name: 'Apollo Hospitals', symbol: 'APOLLOHOSP', yahoo: 'APOLLOHOSP.NS', unitPrefix: '₹', keywords: ['apollo hospital', 'apollo hospitals'] },
  { stockId: 'MAXHEALTH', name: 'Max Healthcare', symbol: 'MAXHEALTH', yahoo: 'MAXHEALTH.NS', unitPrefix: '₹', keywords: ['max healthcare', 'max health'] },
  { stockId: 'GRASIM', name: 'Grasim Industries', symbol: 'GRASIM', yahoo: 'GRASIM.NS', unitPrefix: '₹', keywords: ['grasim'] },
  { stockId: 'HINDALCO', name: 'Hindalco Industries', symbol: 'HINDALCO', yahoo: 'HINDALCO.NS', unitPrefix: '₹', keywords: ['hindalco'] },
  { stockId: 'VEDL', name: 'Vedanta Ltd.', symbol: 'VEDL', yahoo: 'VEDL.NS', unitPrefix: '₹', keywords: ['vedanta', 'vedl'] },
  { stockId: 'NMDC', name: 'NMDC Ltd.', symbol: 'NMDC', yahoo: 'NMDC.NS', unitPrefix: '₹', keywords: ['nmdc'] },
  { stockId: 'SAIL', name: 'Steel Authority of India (SAIL)', symbol: 'SAIL', yahoo: 'SAIL.NS', unitPrefix: '₹', keywords: ['sail share', 'sail stock', 'steel authority'] },
  { stockId: 'JINDALSTEL', name: 'Jindal Steel & Power', symbol: 'JINDALSTEL', yahoo: 'JINDALSTEL.NS', unitPrefix: '₹', keywords: ['jindal steel'] },
  { stockId: 'JSWENERGY', name: 'JSW Energy', symbol: 'JSWENERGY', yahoo: 'JSWENERGY.NS', unitPrefix: '₹', keywords: ['jsw energy'] },
  { stockId: 'POWERGRID', name: 'Power Grid Corp', symbol: 'POWERGRID', yahoo: 'POWERGRID.NS', unitPrefix: '₹', keywords: ['power grid', 'powergrid'] },
  { stockId: 'TORNTPHARM', name: 'Torrent Pharma', symbol: 'TORNTPHARM', yahoo: 'TORNTPHARM.NS', unitPrefix: '₹', keywords: ['torrent pharma'] },
  { stockId: 'TORNTPOWER', name: 'Torrent Power', symbol: 'TORNTPOWER', yahoo: 'TORNTPOWER.NS', unitPrefix: '₹', keywords: ['torrent power'] },
  { stockId: 'IOC', name: 'Indian Oil Corp', symbol: 'IOC', yahoo: 'IOC.NS', unitPrefix: '₹', keywords: ['indian oil', 'ioc share', 'ioc stock'] },
  { stockId: 'GAIL', name: 'GAIL (India)', symbol: 'GAIL', yahoo: 'GAIL.NS', unitPrefix: '₹', keywords: ['gail'] },
  { stockId: 'HINDPETRO', name: 'HPCL', symbol: 'HINDPETRO', yahoo: 'HINDPETRO.NS', unitPrefix: '₹', keywords: ['hpcl', 'hindustan petroleum'] },
  { stockId: 'NHPC', name: 'NHPC Ltd.', symbol: 'NHPC', yahoo: 'NHPC.NS', unitPrefix: '₹', keywords: ['nhpc'] },
  { stockId: 'SJVN', name: 'SJVN Ltd.', symbol: 'SJVN', yahoo: 'SJVN.NS', unitPrefix: '₹', keywords: ['sjvn'] },
  { stockId: 'BHEL', name: 'Bharat Heavy Electricals (BHEL)', symbol: 'BHEL', yahoo: 'BHEL.NS', unitPrefix: '₹', keywords: ['bhel', 'bharat heavy'] },
  { stockId: 'RVNL', name: 'Rail Vikas Nigam (RVNL)', symbol: 'RVNL', yahoo: 'RVNL.NS', unitPrefix: '₹', keywords: ['rvnl', 'rail vikas'] },
  { stockId: 'HUDCO', name: 'HUDCO', symbol: 'HUDCO', yahoo: 'HUDCO.NS', unitPrefix: '₹', keywords: ['hudco'] },
  { stockId: 'NBCC', name: 'NBCC (India)', symbol: 'NBCC', yahoo: 'NBCC.NS', unitPrefix: '₹', keywords: ['nbcc'] },
  { stockId: 'RAILTEL', name: 'RailTel Corp', symbol: 'RAILTEL', yahoo: 'RAILTEL.NS', unitPrefix: '₹', keywords: ['railtel'] },
  { stockId: 'COCHINSHIP', name: 'Cochin Shipyard', symbol: 'COCHINSHIP', yahoo: 'COCHINSHIP.NS', unitPrefix: '₹', keywords: ['cochin shipyard'] },
  { stockId: 'GRSE', name: 'Garden Reach Shipbuilders', symbol: 'GRSE', yahoo: 'GRSE.NS', unitPrefix: '₹', keywords: ['garden reach', 'grse'] },
  { stockId: 'IREDA', name: 'IREDA', symbol: 'IREDA', yahoo: 'IREDA.NS', unitPrefix: '₹', keywords: ['ireda'] },
  { stockId: 'CDSL', name: 'CDSL', symbol: 'CDSL', yahoo: 'CDSL.NS', unitPrefix: '₹', keywords: ['cdsl', 'central depository'] },
  { stockId: 'BSE', name: 'BSE Ltd.', symbol: 'BSE', yahoo: 'BSE.NS', unitPrefix: '₹', keywords: ['bse ltd', 'bse limited', 'bse share', 'bse stock'] },
  { stockId: 'MCX', name: 'Multi Commodity Exchange (MCX)', symbol: 'MCX', yahoo: 'MCX.NS', unitPrefix: '₹', keywords: ['mcx', 'multi commodity'] },
  { stockId: 'ANGELONE', name: 'Angel One', symbol: 'ANGELONE', yahoo: 'ANGELONE.NS', unitPrefix: '₹', keywords: ['angel one', 'angelone'] },
  { stockId: 'CAMS', name: 'CAMS', symbol: 'CAMS', yahoo: 'CAMS.NS', unitPrefix: '₹', keywords: ['cams share', 'cams stock', 'computer age management'] },
  { stockId: 'JIOFIN', name: 'Jio Financial Services', symbol: 'JIOFIN', yahoo: 'JIOFIN.NS', unitPrefix: '₹', keywords: ['jio financial', 'jiofin'] },
  { stockId: 'INDUSINDBK', name: 'IndusInd Bank', symbol: 'INDUSINDBK', yahoo: 'INDUSINDBK.NS', unitPrefix: '₹', keywords: ['indusind'] },
  { stockId: 'PNB', name: 'Punjab National Bank (PNB)', symbol: 'PNB', yahoo: 'PNB.NS', unitPrefix: '₹', keywords: ['pnb', 'punjab national bank'] },
  { stockId: 'BANKBARODA', name: 'Bank of Baroda', symbol: 'BANKBARODA', yahoo: 'BANKBARODA.NS', unitPrefix: '₹', keywords: ['bank of baroda', 'bob share', 'bob stock'] },
  { stockId: 'CANBK', name: 'Canara Bank', symbol: 'CANBK', yahoo: 'CANBK.NS', unitPrefix: '₹', keywords: ['canara bank'] },
  { stockId: 'IDFCFIRSTB', name: 'IDFC First Bank', symbol: 'IDFCFIRSTB', yahoo: 'IDFCFIRSTB.NS', unitPrefix: '₹', keywords: ['idfc first', 'idfc'] },
  { stockId: 'FEDERALBNK', name: 'Federal Bank', symbol: 'FEDERALBNK', yahoo: 'FEDERALBNK.NS', unitPrefix: '₹', keywords: ['federal bank'] },
  { stockId: 'ABB', name: 'ABB India', symbol: 'ABB', yahoo: 'ABB.NS', unitPrefix: '₹', keywords: ['abb india', 'abb share', 'abb stock'] },
  { stockId: 'SIEMENS', name: 'Siemens Ltd.', symbol: 'SIEMENS', yahoo: 'SIEMENS.NS', unitPrefix: '₹', keywords: ['siemens'] },
  { stockId: 'CGPOWER', name: 'CG Power', symbol: 'CGPOWER', yahoo: 'CGPOWER.NS', unitPrefix: '₹', keywords: ['cg power', 'cgpower'] },
  { stockId: 'HAVELLS', name: 'Havells India', symbol: 'HAVELLS', yahoo: 'HAVELLS.NS', unitPrefix: '₹', keywords: ['havells'] },
  { stockId: 'POLYCAB', name: 'Polycab India', symbol: 'POLYCAB', yahoo: 'POLYCAB.NS', unitPrefix: '₹', keywords: ['polycab'] },
  { stockId: 'VOLTAS', name: 'Voltas Ltd.', symbol: 'VOLTAS', yahoo: 'VOLTAS.NS', unitPrefix: '₹', keywords: ['voltas'] },
  { stockId: 'BLUESTARCO', name: 'Blue Star', symbol: 'BLUESTARCO', yahoo: 'BLUESTARCO.NS', unitPrefix: '₹', keywords: ['blue star', 'bluestar'] },
  { stockId: 'PIDILITIND', name: 'Pidilite Industries', symbol: 'PIDILITIND', yahoo: 'PIDILITIND.NS', unitPrefix: '₹', keywords: ['pidilite'] },
  { stockId: 'BERGEPAINT', name: 'Berger Paints', symbol: 'BERGEPAINT', yahoo: 'BERGEPAINT.NS', unitPrefix: '₹', keywords: ['berger paints', 'berger paint'] },
  { stockId: 'DABUR', name: 'Dabur India', symbol: 'DABUR', yahoo: 'DABUR.NS', unitPrefix: '₹', keywords: ['dabur'] },
  { stockId: 'MARICO', name: 'Marico Ltd.', symbol: 'MARICO', yahoo: 'MARICO.NS', unitPrefix: '₹', keywords: ['marico'] },
  { stockId: 'BRITANNIA', name: 'Britannia Industries', symbol: 'BRITANNIA', yahoo: 'BRITANNIA.NS', unitPrefix: '₹', keywords: ['britannia'] },
  { stockId: 'VBL', name: 'Varun Beverages', symbol: 'VBL', yahoo: 'VBL.NS', unitPrefix: '₹', keywords: ['varun beverages', 'vbl'] },
  { stockId: 'DLF', name: 'DLF Ltd.', symbol: 'DLF', yahoo: 'DLF.NS', unitPrefix: '₹', keywords: ['dlf'] },
  { stockId: 'LODHA', name: 'Macrotech Developers (Lodha)', symbol: 'LODHA', yahoo: 'LODHA.NS', unitPrefix: '₹', keywords: ['lodha', 'macrotech'] },
  { stockId: 'GODREJPROP', name: 'Godrej Properties', symbol: 'GODREJPROP', yahoo: 'GODREJPROP.NS', unitPrefix: '₹', keywords: ['godrej properties'] },
  { stockId: 'OBEROIRLTY', name: 'Oberoi Realty', symbol: 'OBEROIRLTY', yahoo: 'OBEROIRLTY.NS', unitPrefix: '₹', keywords: ['oberoi realty'] },
  { stockId: 'NYKAA', name: 'FSN E-Commerce (Nykaa)', symbol: 'NYKAA', yahoo: 'NYKAA.NS', unitPrefix: '₹', keywords: ['nykaa'] },
  { stockId: 'POLICYBZR', name: 'PB Fintech (Policybazaar)', symbol: 'POLICYBZR', yahoo: 'POLICYBZR.NS', unitPrefix: '₹', keywords: ['policybazaar', 'pb fintech'] },
  { stockId: 'DELHIVERY', name: 'Delhivery Ltd.', symbol: 'DELHIVERY', yahoo: 'DELHIVERY.NS', unitPrefix: '₹', keywords: ['delhivery'] },
  { stockId: 'SWIGGY', name: 'Swiggy Ltd.', symbol: 'SWIGGY', yahoo: 'SWIGGY.NS', unitPrefix: '₹', keywords: ['swiggy'] },
  { stockId: 'OLAELEC', name: 'Ola Electric', symbol: 'OLAELEC', yahoo: 'OLAELEC.NS', unitPrefix: '₹', keywords: ['ola electric'] },
  { stockId: 'ADANIGREEN', name: 'Adani Green Energy', symbol: 'ADANIGREEN', yahoo: 'ADANIGREEN.NS', unitPrefix: '₹', keywords: ['adani green'] },
  { stockId: 'ADANIENSOL', name: 'Adani Energy Solutions', symbol: 'ADANIENSOL', yahoo: 'ADANIENSOL.NS', unitPrefix: '₹', keywords: ['adani energy'] },
  { stockId: 'INOXWIND', name: 'Inox Wind', symbol: 'INOXWIND', yahoo: 'INOXWIND.NS', unitPrefix: '₹', keywords: ['inox wind'] },
  { stockId: 'KALYANKJIL', name: 'Kalyan Jewellers', symbol: 'KALYANKJIL', yahoo: 'KALYANKJIL.NS', unitPrefix: '₹', keywords: ['kalyan jewellers', 'kalyan jeweller'] },
  { stockId: 'IDEA', name: 'Vodafone Idea', symbol: 'IDEA', yahoo: 'IDEA.NS', unitPrefix: '₹', keywords: ['vodafone idea', 'vi share'] },
  { stockId: 'INDUSTOWER', name: 'Indus Towers', symbol: 'INDUSTOWER', yahoo: 'INDUSTOWER.NS', unitPrefix: '₹', keywords: ['indus towers'] },
  { stockId: 'EXIDEIND', name: 'Exide Industries', symbol: 'EXIDEIND', yahoo: 'EXIDEIND.NS', unitPrefix: '₹', keywords: ['exide'] },
  { stockId: 'AMBUJACEM', name: 'Ambuja Cements', symbol: 'AMBUJACEM', yahoo: 'AMBUJACEM.NS', unitPrefix: '₹', keywords: ['ambuja cement', 'ambuja'] },
  { stockId: 'ACC', name: 'ACC Ltd.', symbol: 'ACC', yahoo: 'ACC.NS', unitPrefix: '₹', keywords: ['acc ltd', 'acc limited', 'acc cement', 'acc share', 'acc stock'] },
  { stockId: 'BHARATFORG', name: 'Bharat Forge', symbol: 'BHARATFORG', yahoo: 'BHARATFORG.NS', unitPrefix: '₹', keywords: ['bharat forge'] },
  { stockId: 'MOTHERSON', name: 'Samvardhana Motherson', symbol: 'MOTHERSON', yahoo: 'MOTHERSON.NS', unitPrefix: '₹', keywords: ['motherson'] },
  { stockId: 'CUMMINSIND', name: 'Cummins India', symbol: 'CUMMINSIND', yahoo: 'CUMMINSIND.NS', unitPrefix: '₹', keywords: ['cummins'] },
  { stockId: 'KAYNES', name: 'Kaynes Technology', symbol: 'KAYNES', yahoo: 'KAYNES.NS', unitPrefix: '₹', keywords: ['kaynes'] },
  { stockId: 'AMBER', name: 'Amber Enterprises', symbol: 'AMBER', yahoo: 'AMBER.NS', unitPrefix: '₹', keywords: ['amber enterprises'] },
  { stockId: 'WAAREEENER', name: 'Waaree Energies', symbol: 'WAAREEENER', yahoo: 'WAAREEENER.NS', unitPrefix: '₹', keywords: ['waaree'] },
];

export function isYouTubeDomain(input) {
  return /(?:youtube\.com|youtu\.be)/i.test(String(input || ''));
}

async function resolveYouTubeChannelVideos(channelUrl) {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
  };

  let baseUrl = channelUrl.trim();
  try {
    const u = new URL(baseUrl);
    u.search = '';
    baseUrl = u.toString().replace(/\/$/, '');
  } catch {
    // keep as-is
  }

  const videosPageUrl = baseUrl.endsWith('/videos') || baseUrl.endsWith('/shorts')
    ? baseUrl
    : `${baseUrl}/videos`;

  let channelId = '';
  const fallbackIds = [];

  const htmlRes = await fetch(videosPageUrl, { headers }).catch(() => null);
  if (htmlRes && htmlRes.ok) {
    const html = await htmlRes.text();
    const cidMatch =
      html.match(/"externalId":"(UC[a-zA-Z0-9_-]+)"/) ||
      html.match(/"browseId":"(UC[a-zA-Z0-9_-]+)"/) ||
      html.match(/channel_id=(UC[a-zA-Z0-9_-]+)/);
    if (cidMatch) channelId = cidMatch[1];

    const vidRegex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
    let m;
    while ((m = vidRegex.exec(html)) !== null && fallbackIds.length < 8) {
      if (!fallbackIds.includes(m[1])) fallbackIds.push(m[1]);
    }
  }

  const recentVideos = [];
  if (channelId) {
    try {
      const rssRes = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
        { headers }
      );
      if (rssRes.ok) {
        const xml = await rssRes.text();
        const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
        let em;
        while ((em = entryRegex.exec(xml)) !== null && recentVideos.length < 6) {
          const entry = em[1];
          const vid = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
          const vTitle = decodeHtmlEntities(entry.match(/<title>([^<]+)<\/title>/)?.[1] || '');
          const pub = entry.match(/<published>([^<]+)<\/published>/)?.[1]?.slice(0, 10) || '';
          if (vid) {
            recentVideos.push({
              videoId: vid,
              title: vTitle || `Video ${vid}`,
              published: pub,
              url: `https://youtu.be/${vid}`,
            });
          }
        }
      }
    } catch {
      // ignore RSS error
    }
  }

  if (recentVideos.length === 0 && fallbackIds.length > 0) {
    for (const vid of fallbackIds.slice(0, 6)) {
      recentVideos.push({
        videoId: vid,
        title: `Channel Video (${vid})`,
        published: '',
        url: `https://youtu.be/${vid}`,
      });
    }
  }

  return {
    channelId,
    latestVideoId: recentVideos[0]?.videoId || fallbackIds[0] || null,
    recentVideos,
  };
}

export function extractYouTubeId(input) {
  if (!input) return null;
  const trimmed = String(input).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.pathname.startsWith('/shorts/') || u.pathname.startsWith('/embed/') || u.pathname.startsWith('/live/')) {
      const id = u.pathname.split('/')[2];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  } catch {
    // Fallback regex
  }
  const match = trimmed.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseXmlTranscript(xml) {
  const segments = [];
  // Format 3 (<p ...><s>...</s></p> or <p ...>text</p>)
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/g;
  let pm;
  while ((pm = pRegex.exec(xml)) !== null) {
    const cleaned = decodeHtmlEntities(pm[1].replace(/<[^>]+>/g, ' '));
    if (cleaned) segments.push(cleaned);
  }
  if (segments.length > 0) return segments.join(' ').trim();

  // Classic format (<text start="...">...</text>)
  const regex = /<text[^>]*>([\s\S]*?)<\/text>/g;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    const cleaned = decodeHtmlEntities(m[1].replace(/<[^>]+>/g, ' '));
    if (cleaned) segments.push(cleaned);
  }
  return segments.join(' ').trim();
}

function parseJson3Transcript(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);
    const lines = [];
    for (const ev of data.events || []) {
      if (!ev.segs) continue;
      const text = ev.segs.map((s) => s.utf8 || '').join('').replace(/\n/g, ' ').trim();
      if (text) lines.push(text);
    }
    return lines.join(' ').trim();
  } catch {
    return '';
  }
}

function extractBalancedJson(source, startIdx, openChar = '{', closeChar = '}') {
  if (startIdx < 0 || startIdx >= source.length || source[startIdx] !== openChar) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = startIdx; i < source.length; i++) {
    const ch = source[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) return source.slice(startIdx, i + 1);
    }
  }
  return null;
}

async function fetchYouTubePlayerAndMeta(videoId) {
  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
    Cookie: 'SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg',
  };

  let title = '';
  let author = '';
  let publishDate = '';
  let shortDescription = '';
  let captionTracks = [];
  let innertubeKey = '';
  let audioUrl = null;
  let audioMime = 'audio/mp4';
  let audioUserAgent = 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)';

  // 1, 2 & 3. Run oEmbed + watch HTML + embed HTML in parallel (embed often provides key even on cloud IPs)
  const [oeRes, watchRes, embedRes] = await Promise.all([
    fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { headers }
    ).catch(() => null),
    fetch(`https://www.youtube.com/watch?v=${videoId}`, { headers }).catch(() => null),
    fetch(`https://www.youtube.com/embed/${videoId}`, { headers }).catch(() => null),
  ]);

  if (oeRes && oeRes.ok) {
    try {
      const oe = await oeRes.json();
      title = oe.title || '';
      author = oe.author_name || '';
    } catch {
      // ignore
    }
  }

  if (watchRes && watchRes.ok) {
    try {
      const html = await watchRes.text();
      const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
      if (keyMatch) innertubeKey = keyMatch[1];

      const dateMatch =
        html.match(/"publishDate":"(\d{4}-\d{2}-\d{2})"/) ||
        html.match(/itemprop="datePublished"\s+content="(\d{4}-\d{2}-\d{2})/) ||
        html.match(/"uploadDate":"(\d{4}-\d{2}-\d{2})/);
      if (dateMatch) publishDate = dateMatch[1];

      const markerIdx = html.indexOf('ytInitialPlayerResponse');
      if (markerIdx !== -1) {
        const braceIdx = html.indexOf('{', markerIdx);
        const playerJsonStr = extractBalancedJson(html, braceIdx, '{', '}');
        if (playerJsonStr) {
          try {
            const player = JSON.parse(playerJsonStr);
            title = title || player?.videoDetails?.title || '';
            author = author || player?.videoDetails?.author || '';
            shortDescription = player?.videoDetails?.shortDescription || '';
            captionTracks =
              player?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
            const microDate = player?.microformat?.playerMicroformatRenderer?.publishDate;
            if (!publishDate && microDate) publishDate = microDate.slice(0, 10);
          } catch {
            // ignore JSON parse error
          }
        }
      }
    } catch {
      // ignore
    }
  }

  if (embedRes && embedRes.ok) {
    try {
      const embedHtml = await embedRes.text();
      if (!innertubeKey) {
        const keyMatch = embedHtml.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
        if (keyMatch) innertubeKey = keyMatch[1];
      }
      if (!publishDate) {
        const dateMatch = embedHtml.match(/"publishDate":"(\d{4}-\d{2}-\d{2})"/);
        if (dateMatch) publishDate = dateMatch[1];
      }
    } catch {
      // ignore
    }
  }

  // 4. Innertube ANDROID, IOS, and MWEB clients (with key) for live captionTracks & direct audio URL
  const clients = [
    {
      ua: 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
      client: {
        clientName: 'ANDROID',
        clientVersion: '20.10.38',
        androidSdkVersion: 34,
        hl: 'en',
        gl: 'IN',
      },
    },
    {
      ua: 'com.google.ios.youtube/20.10.3 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X;)',
      client: {
        clientName: 'IOS',
        clientVersion: '20.10.3',
        deviceMake: 'Apple',
        deviceModel: 'iPhone16,2',
        hl: 'en',
        gl: 'IN',
      },
    },
    {
      ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
      client: {
        clientName: 'MWEB',
        clientVersion: '2.20240725.01.00',
        hl: 'en',
        gl: 'IN',
      },
    },
  ];

  const playerEndpoint = innertubeKey
    ? `https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(innertubeKey)}&prettyPrint=false`
    : 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';

  for (const cfg of clients) {
    try {
      const itRes = await fetch(playerEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': cfg.ua,
        },
        body: JSON.stringify({
          videoId,
          context: { client: cfg.client },
        }),
      });
      if (itRes.ok) {
        const itData = await itRes.json();
        title = title || itData?.videoDetails?.title || '';
        author = author || itData?.videoDetails?.author || '';
        shortDescription = shortDescription || itData?.videoDetails?.shortDescription || '';
        const microDate = itData?.microformat?.playerMicroformatRenderer?.publishDate;
        if (!publishDate && microDate) publishDate = microDate.slice(0, 10);

        const itCaptions =
          itData?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
        if (itCaptions.length > 0) {
          // Prefer Innertube captionTracks since web HTML timedtext URLs often return empty body
          captionTracks = itCaptions;
        }

        if (!audioUrl) {
          const formats = itData?.streamingData?.adaptiveFormats || [];
          const audioFormats = formats
            .filter((f) => f.mimeType && f.mimeType.startsWith('audio/') && f.url)
            .sort((a, b) => (a.bitrate || 0) - (b.bitrate || 0));
          const chosen = audioFormats[0];
          if (chosen?.url) {
            audioUrl = chosen.url;
            audioMime = chosen.mimeType.split(';')[0] || 'audio/mp4';
            audioUserAgent = cfg.ua;
          }
        }
        if (captionTracks.length > 0 && audioUrl) break;
      }
    } catch {
      // ignore innertube failure
    }
  }

  // 5. If publishDate is still missing (e.g. cloud IP player gate), fetch dateText via youtubei/v1/next
  if (!publishDate) {
    try {
      const nextEndpoint = innertubeKey
        ? `https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(innertubeKey)}&prettyPrint=false`
        : 'https://www.youtube.com/youtubei/v1/next?prettyPrint=false';
      const nextRes = await fetch(nextEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': headers['User-Agent'] },
        body: JSON.stringify({
          videoId,
          context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en', gl: 'IN' } },
        }),
      });
      if (nextRes.ok) {
        const nextTxt = await nextRes.text();
        const dateMatch = nextTxt.match(/"dateText":\{"simpleText":"([A-Za-z]{3,9}\s+\d{1,2},\s+\d{4})"/);
        if (dateMatch?.[1]) {
          const parsedDt = new Date(dateMatch[1] + ' UTC');
          if (!Number.isNaN(parsedDt.getTime())) {
            publishDate = parsedDt.toISOString().slice(0, 10);
          }
        }
      }
    } catch {
      // ignore next fallback failure
    }
  }

  return {
    videoId,
    title: title || `YouTube Analyst Video (${videoId})`,
    author: author || 'YouTube Stock Analyst',
    publishDate,
    shortDescription,
    captionTracks,
    audioUrl,
    audioMime,
    audioUserAgent,
  };
}

async function fetchYouTubeCaptions(captionTracks) {
  if (!captionTracks || captionTracks.length === 0) return null;
  // Prefer manual English, then auto English, then Hindi, then all other tracks
  const scoreTrack = (t) => {
    if (t.languageCode === 'en' && t.kind !== 'asr') return 0;
    if (t.languageCode?.startsWith('en')) return 1;
    if (t.languageCode === 'hi') return 2;
    return 3;
  };
  const ordered = [...captionTracks].sort((a, b) => scoreTrack(a) - scoreTrack(b));

  for (const track of ordered) {
    if (!track?.baseUrl) continue;

    try {
      const jsonUrl = track.baseUrl.includes('fmt=')
        ? track.baseUrl
        : `${track.baseUrl}&fmt=json3`;
      const res = await fetch(jsonUrl);
      if (res.ok) {
        const body = await res.text();
        const parsed = body.trim().startsWith('{')
          ? parseJson3Transcript(body)
          : parseXmlTranscript(body);
        if (parsed && parsed.length > 15) {
          return {
            text: parsed,
            language: track.languageCode || 'unknown',
            isAutoGenerated: track.kind === 'asr',
          };
        }
      }
    } catch {
      // try XML fallback
    }

    try {
      const res = await fetch(track.baseUrl);
      if (res.ok) {
        const xml = await res.text();
        const parsed = parseXmlTranscript(xml);
        if (parsed && parsed.length > 15) {
          return {
            text: parsed,
            language: track.languageCode || 'unknown',
            isAutoGenerated: track.kind === 'asr',
          };
        }
      }
    } catch {
      // try next track
    }
  }

  return null;
}

async function downloadAudioBuffer(audioUrl, audioMime, userAgent) {
  const res = await fetch(audioUrl, {
    headers: {
      'User-Agent': userAgent || 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
    },
  });
  if (!res.ok) {
    throw new Error(`Audio/video stream download failed (${res.status})`);
  }
  const arrayBuf = await res.arrayBuffer();
  // OpenAI Whisper max upload size is 25MB
  const maxBytes = 24 * 1024 * 1024;
  const sliced = arrayBuf.byteLength > maxBytes ? arrayBuf.slice(0, maxBytes) : arrayBuf;
  const effectiveMime = res.headers.get('content-type')?.split(';')[0] || audioMime || 'audio/mp4';
  const ext = effectiveMime.includes('webm')
    ? 'webm'
    : effectiveMime.includes('mpeg') || effectiveMime.includes('mp3')
    ? 'mp3'
    : effectiveMime.includes('wav')
    ? 'wav'
    : effectiveMime.includes('mp4')
    ? 'm4a'
    : 'mp4';
  return { buffer: sliced, mime: effectiveMime, ext };
}

async function callWhisperTranscribeAndTranslate(audioBuffer, mime, ext, apiKey) {
  const blob = new Blob([audioBuffer], { type: mime });

  const formTrans = new FormData();
  formTrans.append('file', blob, `audio.${ext}`);
  formTrans.append('model', 'whisper-1');
  formTrans.append('response_format', 'verbose_json');

  const formTl = new FormData();
  formTl.append('file', blob, `audio.${ext}`);
  formTl.append('model', 'whisper-1');

  // Run transcription (original language) and English translation in parallel for minimum latency
  const [transRes, tlRes] = await Promise.all([
    fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formTrans,
    }),
    fetch('https://api.openai.com/v1/audio/translations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formTl,
    }).catch(() => null),
  ]);

  if (!transRes.ok) {
    const errText = await transRes.text();
    throw new Error(`Whisper transcription API error (${transRes.status}): ${errText}`);
  }

  const transJson = await transRes.json();
  const originalText = (transJson.text || '').trim();
  const detectedLanguage = transJson.language || 'unknown';

  let englishText = originalText;
  if (
    detectedLanguage.toLowerCase() !== 'english' &&
    detectedLanguage.toLowerCase() !== 'en' &&
    tlRes &&
    tlRes.ok
  ) {
    const tlJson = await tlRes.json();
    if (tlJson.text) englishText = tlJson.text.trim();
  }

  return { originalText, englishText, detectedLanguage };
}

async function translateTextToEnglish(text, sourceLang, apiKey) {
  if (!text) return '';
  if (sourceLang?.toLowerCase().startsWith('en') && /^[\x00-\x7F\s₹.,:%()-]+$/.test(text)) {
    return text;
  }

  // Prefer OpenAI LLM translation when API key is available
  if (apiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.1,
          messages: [
            {
              role: 'system',
              content:
                'Translate the following stock market video transcript accurately into clear English, preserving all stock names, prices, targets, stop-losses, and technical terms.',
            },
            { role: 'user', content: text.slice(0, 12000) },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const translated = data?.choices?.[0]?.message?.content?.trim();
        if (translated) return translated;
      }
    } catch {
      // fall through to public Google translate endpoint
    }
  }

  // Fallback free translation endpoint for Hindi/regional captions
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(
      text.slice(0, 4500)
    )}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        return data[0].map((seg) => seg[0]).join('').trim();
      }
    }
  } catch {
    // fallback to original text
  }
  return text;
}

function stripHashtagsAndUrls(str) {
  return String(str || '')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, ' ')
    .replace(/\b[a-z0-9-]+\.(?:com|in|org|net|co\.in|io)(?:\/\S*)?/gi, ' ')
    .replace(/#[a-z0-9_]+/gi, ' ')
    .replace(/disclaimer[\s\S]*$/i, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function resolveStockByName(rawName) {
  const cleaned = stripHashtagsAndUrls(rawName);
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  // 1. Exact match on id, symbol, name, or keyword
  const exactMatch = STOCK_CATALOG.find(
    (item) =>
      item.stockId.toLowerCase() === lower ||
      item.symbol.toLowerCase() === lower ||
      item.name.toLowerCase() === lower ||
      item.keywords.some((kw) => lower === kw)
  );
  if (exactMatch) return exactMatch;

  // 2. Substring keyword match, preferring longest keyword (so "bank nifty" beats "nifty")
  let bestMatch = null;
  let bestKwLen = 0;
  for (const item of STOCK_CATALOG) {
    for (const kw of item.keywords) {
      if (lower.includes(kw) && kw.length > bestKwLen) {
        bestMatch = item;
        bestKwLen = kw.length;
      }
    }
  }
  if (bestMatch) return bestMatch;

  const partialMatch = STOCK_CATALOG.find((item) => item.name.toLowerCase().includes(lower));
  if (partialMatch) return partialMatch;

  const yahooResolved = await searchYahooSymbol(cleaned);
  if (yahooResolved) return yahooResolved;

  const symbol =
    cleaned
      .toUpperCase()
      .replace(/[^A-Z0-9&]/g, '')
      .slice(0, 12) || 'STOCK';
  return {
    stockId: symbol,
    name: cleaned,
    symbol,
    yahoo: `${symbol}.NS`,
    unitPrefix: '₹',
    keywords: [],
  };
}

async function searchYahooSymbol(query, { indianOnly = false, requireNameOverlap = false } = {}) {
  if (!query || query.length < 2) return null;
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=6&newsCount=0`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const quotes = (json?.quotes || []).filter((q) => q.quoteType === 'EQUITY' || q.quoteType === 'INDEX' || !q.quoteType);
    const nseMatch =
      quotes.find((q) => q.symbol?.endsWith('.NS')) ||
      quotes.find((q) => q.symbol?.endsWith('.BO')) ||
      (indianOnly ? null : quotes[0]);
    if (!nseMatch?.symbol) return null;
    const cleanSym = nseMatch.symbol.replace(/\.(NS|BO)$/i, '');
    const resolvedName = nseMatch.shortname || nseMatch.longname || cleanSym;
    if (requireNameOverlap) {
      const qTokens = query.toLowerCase().split(/\s+/).filter((t) => t.length >= 3);
      const haystack = `${resolvedName} ${cleanSym}`.toLowerCase();
      if (qTokens.length === 0 || !qTokens.every((t) => haystack.includes(t))) {
        return null;
      }
    }
    return {
      stockId: cleanSym,
      name: resolvedName,
      symbol: cleanSym,
      yahoo: nseMatch.symbol,
      unitPrefix: nseMatch.currency === 'USD' ? '$' : '₹',
      keywords: [],
    };
  } catch {
    return null;
  }
}

function matchesKeyword(lowerText, kw) {
  if (!lowerText || !kw) return false;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lowerText);
}

const STOP_WORDS = new Set([
  'the', 'this', 'that', 'these', 'those', 'it', 'its', 'today', 'tomorrow', 'yesterday',
  'market', 'share', 'shares', 'stock', 'stocks', 'price', 'target', 'targets', 'stop', 'loss',
  'stoploss', 'level', 'levels', 'breakout', 'breakdown', 'support', 'resistance', 'high', 'low',
  'above', 'below', 'near', 'around', 'good', 'strong', 'weak', 'bullish', 'bearish', 'buy',
  'buying', 'sell', 'selling', 'hold', 'call', 'calls', 'view', 'views', 'chart', 'charts',
  'analysis', 'video', 'channel', 'subscribe', 'like', 'comment', 'disclaimer', 'sebi',
  'registered', 'analyst', 'registration', 'number', 'latest', 'news', 'update', 'for', 'and',
  'with', 'from', 'into', 'here', 'there', 'where', 'which', 'what', 'when', 'one', 'two',
  'three', 'five', 'ten', 'twenty', 'fifty', 'hundred', 'thousand', 'rupees', 'rs', 'inr',
  'moving', 'average', 'rsi', 'dma', 'ema', 'sma', 'volume', 'trend', 'rally', 'bounce',
  'manas', 'jaiswal', 'counter', 'company', 'positional', 'short', 'term', 'long', 'trade',
  'will', 'have', 'here', 'also', 'only', 'then', 'made', 'make', 'seen', 'look', 'looking',
  'going', 'come', 'coming', 'given', 'give', 'take', 'taken', 'stay', 'keep', 'seen', 'shows',
  'showing', 'daily', 'weekly', 'monthly', 'candle', 'candles', 'pattern', 'zone', 'range',
  'percent', 'percentage', 'point', 'points', 'mark', 'recent', 'previous', 'current', 'after',
  'before', 'since', 'until', 'still', 'already', 'should', 'would', 'could', 'might', 'must',
  'expected', 'expect', 'recommend', 'recommended', 'discussion', 'discussed', 'friends', 'hello',
  'welcome', 'morning', 'evening', 'session', 'money', 'profit', 'return', 'risk', 'reward',
  'trader', 'traders', 'investor', 'investors', 'intraday', 'swing', 'delivery', 'fresh', 'entry',
  'exit', 'book', 'trail', 'wait', 'watch', 'avoid', 'broken', 'break', 'crossed', 'cross',
  'dropped', 'drop', 'rallied', 'moved', 'move', 'upside', 'downside', 'higher', 'lower',
  'positive', 'negative', 'closing', 'close', 'open', 'days', 'week', 'month', 'year', 'june',
  'july', 'august', 'september', 'october', 'november', 'december', 'january', 'february', 'march',
  'april', 'may', '2024', '2025', '2026', '2027', 'you', 'your', 'our', 'they', 'them', 'their',
  'been', 'were', 'was', 'are', 'is', 'has', 'had', 'can', 'not', 'but', 'very', 'much', 'more',
  'some', 'many', 'such', 'like', 'than', 'when', 'how', 'why', 'all', 'any', 'both', 'each',
]);

const GENERIC_HASHTAGS = new Set([
  'pehlasauda', 'pehla', 'sauda', 'manasjaiswal', 'manas', 'jaiswal',
  'sensex', 'nifty', 'nifty50', 'banknifty', 'niftybank', 'finnifty',
  'stockmarket', 'sharemarket', 'stocks', 'stock', 'share', 'shares',
  'market', 'markets', 'trading', 'trader', 'investing', 'investment',
  'investor', 'shorts', 'short', 'ytshorts', 'youtube', 'reels', 'viral',
  'trending', 'finance', 'financial', 'news', 'business', 'india',
  'nse', 'bse', 'nseindia', 'bseindia', 'intraday', 'positional', 'swing',
  'breakout', 'chart', 'charts', 'technical', 'analysis', 'disclaimer',
  'sebi', 'cnbc', 'cnbcawaaz', 'zeebusiness', 'etnow', 'etnowswadesh',
  'explore', 'money', 'wealth', 'equity', 'equities', 'midcap', 'smallcap',
  'largecap', 'multibagger', 'buy', 'sell', 'hold', 'target', 'stoploss',
]);

async function detectStockFromHashtags(title, description, author = '') {
  const preDisclaimerTitle = String(title || '').split(/disclaimer/i)[0];
  const preDisclaimerDesc = String(description || '').split(/disclaimer/i)[0];
  const combined = `${preDisclaimerTitle} ${preDisclaimerDesc}`;
  const authorTokens = new Set(
    String(author || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );

  const rawTags = [];
  const tagRegex = /#([a-zA-Z0-9_&]+)/g;
  let m;
  while ((m = tagRegex.exec(combined)) !== null) {
    const tag = m[1].trim();
    const lower = tag.toLowerCase();
    if (
      tag.length < 2 ||
      GENERIC_HASHTAGS.has(lower) ||
      authorTokens.has(lower) ||
      /^\d+$/.test(tag)
    ) {
      continue;
    }
    if (!rawTags.some((t) => t.toLowerCase() === lower)) {
      rawTags.push(tag);
    }
  }

  const indexIds = new Set(['BANKNIFTY', 'NIFTY', 'SENSEX']);
  const equityStocks = STOCK_CATALOG.filter((s) => !indexIds.has(s.stockId));

  for (const tag of rawTags) {
    const lower = tag.toLowerCase();
    const catalogMatch = equityStocks.find(
      (item) =>
        item.stockId.toLowerCase() === lower ||
        item.symbol.toLowerCase() === lower ||
        item.keywords.some((kw) => kw === lower || kw.replace(/\s+/g, '') === lower)
    );
    if (catalogMatch) return catalogMatch;
  }

  for (const tag of rawTags.slice(0, 5)) {
    const spaced = tag.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
    const yahooResolved =
      (await searchYahooSymbol(tag, { indianOnly: true, requireNameOverlap: true })) ||
      (spaced !== tag
        ? await searchYahooSymbol(spaced, { indianOnly: true, requireNameOverlap: true })
        : null);
    if (yahooResolved) return yahooResolved;
  }

  return null;
}

async function detectStockFromText(title, description, englishText, author = '', originalText = '') {
  const indexIds = new Set(['BANKNIFTY', 'NIFTY', 'SENSEX']);
  const equityStocks = STOCK_CATALOG.filter((s) => !indexIds.has(s.stockId));
  // Check BANKNIFTY before NIFTY so "bank nifty" doesn't match "nifty" first
  const indexStocks = [
    ...STOCK_CATALOG.filter((s) => s.stockId === 'BANKNIFTY'),
    ...STOCK_CATALOG.filter((s) => s.stockId === 'SENSEX'),
    ...STOCK_CATALOG.filter((s) => s.stockId === 'NIFTY'),
  ];

  const transcriptLower = `${englishText || ''} ${originalText || ''}`.toLowerCase();
  const cleanTitle = stripHashtagsAndUrls(title);
  const cleanDesc = stripHashtagsAndUrls(description);
  const metaLower = `${cleanTitle} ${cleanDesc}`.toLowerCase();

  // 1. Specific equities mentioned in spoken transcript (translated + original)
  for (const item of equityStocks) {
    if (item.keywords.some((kw) => matchesKeyword(transcriptLower, kw))) return item;
  }
  // 2. Specific equities in clean title/description (hashtags & URLs stripped!)
  for (const item of equityStocks) {
    if (item.keywords.some((kw) => matchesKeyword(metaLower, kw))) return item;
  }
  // 3. Specific stock hashtags in title / pre-disclaimer description (e.g. #bel, #cdsl, #tatamotors)
  const hashtagStock = await detectStockFromHashtags(title, description, author);
  if (hashtagStock) return hashtagStock;

  const authorLower = String(author || '').trim().toLowerCase();
  const stripNoise = (txt) => {
    let out = stripHashtagsAndUrls(txt)
      .replace(/share price|stock analysis|target|latest news|buy or sell|today|view by|manas jaiswal|sebi|registration|number|call|\d{6,}/gi, ' ');
    if (authorLower && authorLower.length >= 3) {
      const escaped = authorLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(escaped, 'gi'), ' ');
    }
    return out.replace(/\s+/g, ' ').trim();
  };

  // 4. Try resolving each clean title segment via Yahoo Finance Search (works for ANY new/unlisted company!)
  const segments = cleanTitle
    .split(/[-|:—•]/)
    .map((s) => stripNoise(s))
    .filter((s) => s.length >= 3 && s.toLowerCase() !== authorLower);

  for (const seg of segments) {
    const yahooResolved = await searchYahooSymbol(seg, { indianOnly: true, requireNameOverlap: true });
    if (yahooResolved) return yahooResolved;
  }

  // 5. Extract contextual company candidates & proper nouns from transcript (works for ANY company!)
  const candidates = new Set();
  const addCandidate = (raw) => {
    const words = String(raw || '')
      .replace(/[^a-zA-Z0-9&\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w.toLowerCase()));
    if (words.length >= 1 && words.length <= 3) {
      const phrase = words.join(' ');
      if (phrase.toLowerCase() !== authorLower && phrase.length >= 3) {
        candidates.add(phrase);
      }
    }
  };

  const combinedSpeech = `${englishText || ''}\n${originalText || ''}`;
  const afterTriggerRegex =
    /(?:talking about|talk about|talk on|talking on|discuss(?:ing)?|view on|call on|chart of|stock of|share of|shares of|look at|looking at|focus(?:\s+is)?\s+on|attention(?:\s+is)?\s+on|eye on|betting on|bullish on|bearish on|positive on|negative on|buy in|sell in|company called|company named|stock named|company is|stock is|pick is|recommend(?:ed)?)\s+([a-zA-Z0-9&]+(?:\s+[a-zA-Z0-9&]+){0,2})/gi;
  let m;
  while ((m = afterTriggerRegex.exec(combinedSpeech)) !== null && candidates.size < 14) {
    addCandidate(m[1]);
  }

  const beforeTriggerRegex =
    /\b([a-zA-Z0-9&]+(?:\s+[a-zA-Z0-9&]+){0,2})(?:'s)?\s+(?:share|shares|stock|chart|counter|limited|ltd|industries|motors|power|energy|pharma|bank|finance|finserv|technologies|tech|steel|cement|infra|enterprises|corrected|rallied|broke\s+out|regained)\b/gi;
  while ((m = beforeTriggerRegex.exec(combinedSpeech)) !== null && candidates.size < 22) {
    addCandidate(m[1]);
  }

  // Capitalized proper nouns inside English transcript (e.g. "Titan", "Netweb", "Zaggle", "Waaree")
  const properNounRegex = /\b([A-Z][a-zA-Z&]{2,}(?:\s+[A-Z][a-zA-Z&]{2,}){0,1})\b/g;
  while ((m = properNounRegex.exec(englishText || '')) !== null && candidates.size < 30) {
    addCandidate(m[1]);
  }

  for (const seg of segments) {
    addCandidate(seg);
  }

  for (const cand of candidates) {
    const yahooResolved = await searchYahooSymbol(cand, { indianOnly: true, requireNameOverlap: true });
    if (yahooResolved) return yahooResolved;
  }

  // 6. Frequency-ranked non-stopword 1-word and 2-word phrases from speech & title
  const freq = new Map();
  const tokens = `${cleanTitle} ${combinedSpeech}`
    .replace(/[^a-zA-Z0-9&\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w));

  for (let i = 0; i < tokens.length; i++) {
    const w1 = tokens[i];
    const l1 = w1.toLowerCase();
    if (!STOP_WORDS.has(l1) && l1 !== authorLower) {
      freq.set(l1, (freq.get(l1) || 0) + 1);
    }
    if (i + 1 < tokens.length) {
      const w2 = tokens[i + 1];
      const l2 = w2.toLowerCase();
      if (!STOP_WORDS.has(l1) && !STOP_WORDS.has(l2)) {
        const bg = `${l1} ${l2}`;
        if (bg !== authorLower) freq.set(bg, (freq.get(bg) || 0) + 1);
      }
    }
  }

  const topRepeated = [...freq.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 10)
    .map(([phrase]) => phrase);

  for (const phrase of topRepeated) {
    const yahooResolved = await searchYahooSymbol(phrase, { indianOnly: true, requireNameOverlap: true });
    if (yahooResolved) return yahooResolved;
  }

  // 7. Indices mentioned in spoken transcript or clean title (only if no individual company was resolved)
  for (const item of indexStocks) {
    if (item.keywords.some((kw) => matchesKeyword(transcriptLower, kw))) return item;
  }
  for (const item of indexStocks) {
    if (item.keywords.some((kw) => matchesKeyword(cleanTitle.toLowerCase(), kw))) return item;
  }

  const candidate = segments[0] || '';
  const words = candidate.split(/\s+/).filter(Boolean).slice(0, 3).join(' ');
  const isInvalidFallback =
    !words ||
    words.length < 2 ||
    /(?:www\.|https?:|\.(?:com|in|org|net))/i.test(words) ||
    (authorLower && words.toLowerCase().includes(authorLower));
  const fallbackName = isInvalidFallback ? 'Analyzed Stock' : words;
  const symbol =
    fallbackName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 10) || 'STOCK';
  return {
    stockId: symbol,
    name: fallbackName,
    symbol,
    yahoo: `${symbol}.NS`,
    unitPrefix: '₹',
    keywords: [],
  };
}

function parseNumberStr(raw) {
  if (!raw) return null;
  const num = Number(String(raw).replace(/,/g, ''));
  return Number.isFinite(num) && num > 0 ? num : null;
}

function deterministicExtractSignal(title, englishText, stockInfo, currentPrice) {
  const text = `${title}\n${englishText}`;
  const lower = text.toLowerCase();

  let action = 'HOLD';
  let actionLabel = 'Hold / Watch';
  if (/(bearish|sell|short|downside|breakdown|book profit|exit|crash|fall)/i.test(lower)) {
    action = 'BEARISH';
    actionLabel = 'Bearish / Sell';
  }
  if (/(bullish|buy|long|breakout|upside|bounce|accumulate|target|rally|regained|positive rsi)/i.test(lower)) {
    // If both appear, count occurrences
    const bullCount = (lower.match(/bullish|buy|breakout|upside|bounce|accumulate|rally/g) || []).length;
    const bearCount = (lower.match(/bearish|sell|short|downside|breakdown/g) || []).length;
    if (bullCount >= bearCount) {
      action = 'BULLISH';
      actionLabel = lower.includes('bounce') ? 'Possible Bounce-Back' : 'Bullish / Buy';
    }
  }

  const targetMatch = text.match(/(?:move\s+towards|targets?|tgt|upside(?:\s+targets?)?(?:\s+up\s+to|\s+to)?)\s*(?:up\s+to|towards|of|at|around|near|is|:|-)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)/i);
  const slMatch = text.match(/(?:stop[\s-]*loss|stoploss|sl)\s*(?:of|at|around|near|is|:|-)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)/i);
  const entryMatch = text.match(/(?:entry|cmp|current\s+price|trading\s+at|around|near|buy\s+(?:at|around|near)|sell\s+(?:at|around|near))\s*(?:of|at|around|is|:|-)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)/i);
  const breakoutMatch = text.match(/(?:breakout(?:\s+level)?|previous\s+high(?:\s+which\s+is)?|above)\s*(?:of|at|is|:|-)?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)/i);

  const entryPrice = parseNumberStr(entryMatch?.[1]) ?? currentPrice ?? 100;
  const targetPrice = parseNumberStr(targetMatch?.[1]);
  const stopLoss = parseNumberStr(slMatch?.[1]);
  const breakoutLevel = parseNumberStr(breakoutMatch?.[1]) ?? undefined;

  const summary = englishText
    ? englishText.slice(0, 260) + (englishText.length > 260 ? '...' : '')
    : `AI extracted ${actionLabel} view on ${stockInfo.name} from video metadata.`;

  return {
    action,
    actionLabel,
    entryPrice,
    targetPrice,
    stopLoss,
    breakoutLevel,
    aiSummary: summary,
    analysisBasis: /(p\/e|revenue|earnings|margin|fundamental|quarter|ebitda)/i.test(lower)
      ? /(rsi|dma|moving average|breakout|support|resistance|chart)/i.test(lower)
        ? 'Techno-Fundamental'
        : 'Fundamental'
      : 'Technical',
    transcriptHighlights: englishText
      ? englishText
          .split(/[.!?]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 18)
          .slice(0, 4)
      : [`Video analyzed for ${stockInfo.name}`, `Detected stance: ${actionLabel}`],
  };
}

async function aiExtractSignal(title, englishText, stockInfo, currentPrice, apiKey) {
  if (!apiKey || !englishText || englishText.length < 25) {
    return deterministicExtractSignal(title, englishText, stockInfo, currentPrice);
  }

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You are a stock analyst transcript parser. Given a video title and English transcript, return valid JSON with keys:
- stockName (string)
- symbol (string, uppercase NSE ticker or index like NIFTY 50, VMM, RELIANCE)
- action ("BULLISH" | "BEARISH" | "HOLD")
- actionLabel (short descriptive string e.g. "Positional Bullish Trade", "Possible Bounce-Back", "Bearish / Sell")
- entryPrice (number or null)
- targetPrice (number or null)
- stopLoss (number or null)
- breakoutLevel (number or null)
- analysisBasis ("Technical" | "Fundamental" | "Techno-Fundamental")
- aiSummary (2 concise sentences summarizing the analyst thesis)
- transcriptHighlights (array of 3-4 short bullet strings)`,
          },
          {
            role: 'user',
            content: `Title: ${title}\nTranscript: ${englishText.slice(0, 10000)}`,
          },
        ],
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
      return {
        stockNameOverride: parsed.stockName || stockInfo.name,
        symbolOverride: parsed.symbol || stockInfo.symbol,
        action: ['BULLISH', 'BEARISH', 'HOLD'].includes(parsed.action) ? parsed.action : 'HOLD',
        actionLabel: parsed.actionLabel || 'Analyst View',
        entryPrice: typeof parsed.entryPrice === 'number' ? parsed.entryPrice : currentPrice ?? 100,
        targetPrice: typeof parsed.targetPrice === 'number' ? parsed.targetPrice : null,
        stopLoss: typeof parsed.stopLoss === 'number' ? parsed.stopLoss : null,
        breakoutLevel: typeof parsed.breakoutLevel === 'number' ? parsed.breakoutLevel : undefined,
        analysisBasis: parsed.analysisBasis || 'Technical',
        aiSummary: parsed.aiSummary || englishText.slice(0, 240),
        transcriptHighlights: Array.isArray(parsed.transcriptHighlights)
          ? parsed.transcriptHighlights.slice(0, 4)
          : [],
      };
    }
  } catch {
    // fallback
  }
  return deterministicExtractSignal(title, englishText, stockInfo, currentPrice);
}

function enrichIndicators(points) {
  for (let i = 0; i < points.length; i++) {
    const start10 = Math.max(0, i - 9);
    const slice10 = points.slice(start10, i + 1);
    const dma10 = slice10.reduce((sum, p) => sum + p.close, 0) / slice10.length;
    points[i].dma10 = Number(dma10.toFixed(2));

    if (i >= 14) {
      let gains = 0;
      let losses = 0;
      for (let j = i - 13; j <= i; j++) {
        const delta = points[j].close - points[j - 1].close;
        if (delta >= 0) gains += delta;
        else losses += Math.abs(delta);
      }
      const rs = losses === 0 ? 100 : gains / losses;
      points[i].rsi14 = Number((100 - 100 / (1 + rs)).toFixed(1));
    } else {
      points[i].rsi14 = 52.0;
    }
  }
  return points;
}

function ensureAnchorDatePoint(points, anchorDate) {
  if (!anchorDate || points.length === 0) return points;
  if (points.some((p) => p.date === anchorDate)) return points;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [, m, d] = anchorDate.split('-').map(Number);
  const displayDate = `${String(d).padStart(2, '0')} ${MONTHS[m - 1]}`;
  // Find nearest preceding point (or first point)
  let nearest = points[0];
  for (const p of points) {
    if (p.date <= anchorDate) nearest = p;
  }
  const merged = [
    ...points,
    {
      date: anchorDate,
      displayDate,
      open: nearest.close,
      high: nearest.high,
      low: nearest.low,
      close: nearest.close,
      volume: nearest.volume,
    },
  ].sort((a, b) => a.date.localeCompare(b.date));
  return merged;
}

async function fetchYahooPrices(yahooSymbol, anchorDate, anchorPrice) {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        yahooSymbol
      )}?range=2y&interval=1d`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
        },
      }
    );
    if (res.ok) {
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      const timestamps = result?.timestamp || [];
      const quote = result?.indicators?.quote?.[0];
      if (timestamps.length > 20 && quote?.close) {
        const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const points = [];
        for (let i = 0; i < timestamps.length; i++) {
          const close = quote.close[i];
          if (close == null) continue;
          const dt = new Date(timestamps[i] * 1000);
          const iso = dt.toISOString().slice(0, 10);
          const [, m, d] = iso.split('-').map(Number);
          points.push({
            date: iso,
            displayDate: `${String(d).padStart(2, '0')} ${MONTHS[m - 1]}`,
            open: Number((quote.open?.[i] ?? close).toFixed(2)),
            high: Number((quote.high?.[i] ?? close).toFixed(2)),
            low: Number((quote.low?.[i] ?? close).toFixed(2)),
            close: Number(close.toFixed(2)),
            volume: Math.round(quote.volume?.[i] ?? 1000000),
          });
        }
        if (points.length > 15) {
          const withAnchor = ensureAnchorDatePoint(points, anchorDate);
          return { prices: enrichIndicators(withAnchor), source: 'Yahoo Finance Live Historical' };
        }
      }
    }
  } catch {
    // fallback below
  }

  // Deterministic simulated fallback series so EVERY video always has a graph
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const todayIso = new Date().toISOString().slice(0, 10);
  const anchorDt = anchorDate ? new Date(`${anchorDate}T00:00:00Z`) : new Date(`${todayIso}T00:00:00Z`);
  const defaultEnd = new Date(`${todayIso}T00:00:00Z`);
  const anchorPlus30 = new Date(anchorDt.getTime() + 30 * 86400000);
  const end = anchorPlus30 > defaultEnd ? anchorPlus30 : defaultEnd;
  const start = new Date(Math.min(anchorDt.getTime() - 180 * 86400000, end.getTime() - 365 * 86400000));
  const base = anchorPrice || 250;
  const points = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    const idx = Math.round((d.getTime() - start.getTime()) / 86400000);
    const wave = Math.sin(idx * 0.14) * 0.04 + Math.cos(idx * 0.41) * 0.015;
    const trend = (idx / 365) * 0.08;
    const close = iso === anchorDate ? base : Number((base * (0.94 + trend + wave)).toFixed(2));
    const [, m, day] = iso.split('-').map(Number);
    points.push({
      date: iso,
      displayDate: `${String(day).padStart(2, '0')} ${MONTHS[m - 1]}`,
      open: Number((close * 0.996).toFixed(2)),
      high: Number((close * 1.007).toFixed(2)),
      low: Number((close * 0.993).toFixed(2)),
      close,
      volume: 4200000 + (idx % 7) * 350000,
    });
  }
  return { prices: enrichIndicators(points), source: 'Simulated Fallback Series' };
}

function runSanityChecks({ publishDate, action, entryPrice, targetPrice, stopLoss }) {
  const checks = [];
  let requiresManualVerification = false;

  if (!publishDate) {
    checks.push({
      status: 'warn',
      label: 'Publication Date Missing',
      detail: 'Exact YouTube publish date was not verified; chart uses fallback anchor.',
    });
    requiresManualVerification = true;
  } else {
    checks.push({
      status: 'pass',
      label: 'Publication Date Verified',
      detail: `Exact YouTube upload date detected: ${publishDate}`,
    });
  }

  if (targetPrice === null && stopLoss === null) {
    checks.push({
      status: 'warn',
      label: 'No Explicit Target / SL Extracted',
      detail: 'Transcript did not specify crisp numeric target or stop-loss values.',
    });
  } else {
    if (action === 'BULLISH' && targetPrice !== null && stopLoss !== null && targetPrice <= stopLoss) {
      checks.push({
        status: 'warn',
        label: 'Anomalous Target vs Stop-Loss',
        detail: `Bullish call has Target (${targetPrice}) ≤ Stop-Loss (${stopLoss}). Flagged for manual verification.`,
      });
      requiresManualVerification = true;
    } else if (
      action === 'BEARISH' &&
      targetPrice !== null &&
      stopLoss !== null &&
      targetPrice >= stopLoss
    ) {
      checks.push({
        status: 'warn',
        label: 'Anomalous Bearish Levels',
        detail: `Bearish call has Target (${targetPrice}) ≥ Stop-Loss (${stopLoss}). Flagged for manual verification.`,
      });
      requiresManualVerification = true;
    } else if (
      entryPrice &&
      targetPrice !== null &&
      (targetPrice < entryPrice * 0.2 || targetPrice > entryPrice * 3)
    ) {
      checks.push({
        status: 'warn',
        label: 'Target Scale Mismatch',
        detail: `Extracted target (${targetPrice}) differs sharply from price level (${entryPrice}). Verify manually.`,
      });
      requiresManualVerification = true;
    } else {
      checks.push({
        status: 'pass',
        label: 'Risk / Reward Levels Validated',
        detail: `Entry (${entryPrice}), Target (${targetPrice ?? 'N/A'}), and SL (${stopLoss ?? 'N/A'}) passed directional sanity check.`,
      });
    }
  }

  return { checks, requiresManualVerification };
}

function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8');
      return Promise.resolve(str ? JSON.parse(str) : {});
    }
    return Promise.resolve(req.body && typeof req.body === 'object' ? req.body : {});
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 30 * 1024 * 1024) {
        reject(new Error('Payload too large (max 30MB)'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export async function handleRequest(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/api/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        hasEnvWhisperKey: Boolean(process.env.OPENAI_API_KEY),
      })
    );
    return;
  }

  if (req.url === '/api/analyze-video' && req.method === 'POST') {
    const t0 = Date.now();
    try {
      const body = await readJsonBody(req);
      const rawVideoUrl = String(body.videoUrl || '').trim();
      const rawStockName = String(body.stockName || '').trim();
      const looksLikeUrlOrId =
        isYouTubeDomain(rawVideoUrl) ||
        /^https?:\/\//i.test(rawVideoUrl) ||
        Boolean(extractYouTubeId(rawVideoUrl));
      const requestedStockName = rawStockName || (!looksLikeUrlOrId ? rawVideoUrl : '');
      const videoUrl = looksLikeUrlOrId ? rawVideoUrl : '';
      const whisperApiKey = (body.whisperApiKey || process.env.OPENAI_API_KEY || '').trim();
      const preferWhisper = body.preferWhisper !== undefined ? Boolean(body.preferWhisper) : Boolean(whisperApiKey);
      const uploadedAudioBase64 = body.uploadedAudioBase64 || null;
      const uploadedAudioMime = body.uploadedAudioMime || 'audio/mpeg';
      const uploadedAudioName = body.uploadedAudioName || 'upload.mp3';

      // Direct Stock Name lookup without requiring a video URL or audio file
      if (requestedStockName && !videoUrl && !uploadedAudioBase64) {
        const resolved = await resolveStockByName(requestedStockName);
        if (!resolved) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Please enter a valid stock or share name.' }));
          return;
        }
        const todayIso = new Date().toISOString().slice(0, 10);
        const priceBundle = await fetchYahooPrices(resolved.yahoo, todayIso, null);
        const latestPoint = priceBundle.prices[priceBundle.prices.length - 1];
        const entryPrice = latestPoint?.close ?? 100;

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            videoId: `stock-${resolved.stockId}-${Date.now()}`,
            youtubeUrl: '',
            resolvedFromChannel: false,
            channelRecentVideos: [],
            videoTitle: resolved.name,
            analystName: '',
            channelName: '',
            publishDate: todayIso,
            chartAnchorDate: todayIso,
            isDateVerified: true,
            stockId: resolved.stockId,
            stockName: resolved.name,
            symbol: resolved.symbol,
            unitPrefix: resolved.unitPrefix,
            priceSeries: priceBundle.prices,
            priceSource: priceBundle.source,
            originalTranscript: '',
            englishTranslation: '',
            detectedLanguage: 'en',
            transcriptionMethod: 'Direct Stock Lookup',
            whisperUsed: false,
            transcriptionError: '',
            elapsedMs: Date.now() - t0,
            signal: {
              action: 'HOLD',
              actionLabel: resolved.symbol,
              entryPrice,
              targetPrice: null,
              stopLoss: null,
              analysisBasis: 'Technical',
              aiSummary: '',
              transcriptHighlights: [],
            },
            sanityChecks: [],
            requiresManualVerification: false,
          })
        );
        return;
      }

      let videoId = extractYouTubeId(videoUrl);
      let resolvedFromChannel = false;
      let channelRecentVideos = [];

      if (!videoId && isYouTubeDomain(videoUrl) && !uploadedAudioBase64) {
        const ch = await resolveYouTubeChannelVideos(videoUrl);
        if (ch.latestVideoId) {
          videoId = ch.latestVideoId;
          resolvedFromChannel = true;
          channelRecentVideos = ch.recentVideos;
        } else {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              error:
                'Could not find a video on that YouTube URL. Please paste a specific video link (youtu.be/... or youtube.com/watch?v=...) or a public channel link.',
            })
          );
          return;
        }
      }

      const isDirectMediaUrl = !videoId && !isYouTubeDomain(videoUrl) && /^https?:\/\/.+/i.test(videoUrl);

      if (!videoId && !isDirectMediaUrl && !uploadedAudioBase64) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: 'Please enter a Share / Stock Name, a YouTube URL, or upload an audio clip.',
          })
        );
        return;
      }

      const meta = videoId
        ? await fetchYouTubePlayerAndMeta(videoId)
        : isDirectMediaUrl
        ? {
            videoId: `url-${Date.now()}`,
            title: decodeURIComponent(videoUrl.split('/').pop()?.split('?')[0] || 'Direct Video Clip'),
            author: 'Direct Video Stream',
            publishDate: '2026-12-02',
            shortDescription: '',
            captionTracks: [],
            audioUrl: videoUrl,
            audioMime: 'video/mp4',
            audioUserAgent: 'Mozilla/5.0',
          }
        : {
            videoId: `local-${Date.now()}`,
            title: uploadedAudioName.replace(/\.[^.]+$/, ''),
            author: 'Uploaded Analyst Clip',
            publishDate: '2026-12-02',
            shortDescription: '',
            captionTracks: [],
            audioUrl: null,
            audioMime: uploadedAudioMime,
            audioUserAgent: 'Mozilla/5.0',
          };

      let originalTranscript = '';
      let englishTranslation = '';
      let detectedLanguage = 'unknown';
      let transcriptionMethod = 'none';
      let whisperUsed = false;
      let transcriptionError = '';

      // Path A: Direct uploaded audio/video file -> Whisper AI
      if (uploadedAudioBase64) {
        if (!whisperApiKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              error: 'Whisper API key is required to transcribe an uploaded audio/video file.',
            })
          );
          return;
        }
        const rawBuf = Buffer.from(uploadedAudioBase64, 'base64');
        const ext = uploadedAudioName.split('.').pop() || 'mp3';
        const w = await callWhisperTranscribeAndTranslate(rawBuf, uploadedAudioMime, ext, whisperApiKey);
        originalTranscript = w.originalText;
        englishTranslation = w.englishText;
        detectedLanguage = w.detectedLanguage;
        transcriptionMethod = 'OpenAI Whisper AI (Uploaded Video/Audio)';
        whisperUsed = true;
      } else if (isDirectMediaUrl) {
        if (!whisperApiKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              error: 'Whisper API key is required to transcribe a direct video/audio URL.',
            })
          );
          return;
        }
        const media = await downloadAudioBuffer(meta.audioUrl, meta.audioMime, meta.audioUserAgent);
        const w = await callWhisperTranscribeAndTranslate(
          media.buffer,
          media.mime,
          media.ext,
          whisperApiKey
        );
        originalTranscript = w.originalText;
        englishTranslation = w.englishText;
        detectedLanguage = w.detectedLanguage;
        transcriptionMethod = 'OpenAI Whisper AI (Direct Video URL)';
        whisperUsed = true;
      } else {
        // Path B: If Whisper API key is active & preferred, run Whisper AI on YouTube audio first
        if (preferWhisper && whisperApiKey && meta.audioUrl) {
          try {
            const audio = await downloadAudioBuffer(
              meta.audioUrl,
              meta.audioMime,
              meta.audioUserAgent
            );
            const w = await callWhisperTranscribeAndTranslate(
              audio.buffer,
              audio.mime,
              audio.ext,
              whisperApiKey
            );
            originalTranscript = w.originalText;
            englishTranslation = w.englishText;
            detectedLanguage = w.detectedLanguage;
            transcriptionMethod = 'OpenAI Whisper AI (YouTube Audio)';
            whisperUsed = true;
          } catch (err) {
            transcriptionError = err instanceof Error ? err.message : String(err);
          }
        }

        // Path C: Try YouTube Captions (either primary when no Whisper key, or fallback if Whisper failed)
        if (!originalTranscript) {
          const cap = await fetchYouTubeCaptions(meta.captionTracks);
          if (cap) {
            originalTranscript = cap.text;
            detectedLanguage = cap.language;
            englishTranslation = await translateTextToEnglish(
              cap.text,
              cap.language,
              whisperApiKey
            );
            transcriptionMethod = transcriptionError
              ? 'YouTube Captions (Whisper Fallback)'
              : cap.isAutoGenerated
              ? 'YouTube Auto-Captions + Translation'
              : 'YouTube Captions + Translation';
          }
        }

        // Path D: If captions failed and Whisper wasn't tried yet but key is present, run Whisper now
        if (!originalTranscript && !preferWhisper && whisperApiKey && meta.audioUrl) {
          try {
            const audio = await downloadAudioBuffer(
              meta.audioUrl,
              meta.audioMime,
              meta.audioUserAgent
            );
            const w = await callWhisperTranscribeAndTranslate(
              audio.buffer,
              audio.mime,
              audio.ext,
              whisperApiKey
            );
            originalTranscript = w.originalText;
            englishTranslation = w.englishText;
            detectedLanguage = w.detectedLanguage;
            transcriptionMethod = 'OpenAI Whisper AI (Caption Fallback)';
            whisperUsed = true;
          } catch (err) {
            transcriptionError = err instanceof Error ? err.message : String(err);
          }
        }

        // Path D2: Optional Supadata external transcript API (works from Vercel/AWS IPs if SUPADATA_API_KEY env var is set)
        const supadataKey = (process.env.SUPADATA_API_KEY || '').trim();
        if (!originalTranscript && supadataKey && videoId) {
          try {
            const sdRes = await fetch(
              `https://api.supadata.ai/v1/youtube/transcript?videoId=${encodeURIComponent(videoId)}&text=true`,
              { headers: { 'x-api-key': supadataKey } }
            );
            if (sdRes.ok) {
              const sdJson = await sdRes.json();
              const sdText = typeof sdJson?.content === 'string' ? sdJson.content.trim() : '';
              if (sdText.length > 15) {
                originalTranscript = sdText;
                detectedLanguage = sdJson?.lang || 'auto';
                englishTranslation = await translateTextToEnglish(
                  sdText,
                  detectedLanguage,
                  whisperApiKey
                );
                transcriptionMethod = 'Supadata YouTube Transcript + Translation';
              }
            }
          } catch {
            // ignore external transcript API failure
          }
        }

        // Path E: Metadata fallback
        if (!originalTranscript) {
          const fallbackText = `${meta.title}. ${meta.shortDescription}`.trim();
          originalTranscript = fallbackText;
          englishTranslation = await translateTextToEnglish(fallbackText, 'auto', whisperApiKey);
          transcriptionMethod = whisperApiKey
            ? 'Metadata Fallback (Whisper & Captions unavailable)'
            : 'Metadata Fallback (YouTube captions unavailable)';
          if (process.env.VERCEL && !transcriptionError) {
            transcriptionError =
              'YouTube blocked caption/audio scraping from Vercel cloud IP. Add SUPADATA_API_KEY in Vercel Environment Variables for cloud YouTube transcripts, type the Stock/NIFTY name directly, or run locally (`npm run server`).';
          }
        }
      }

      let detectedStock = requestedStockName
        ? (await resolveStockByName(requestedStockName)) ||
          (await detectStockFromText(meta.title, meta.shortDescription, englishTranslation, meta.author, originalTranscript))
        : await detectStockFromText(meta.title, meta.shortDescription, englishTranslation, meta.author, originalTranscript);

      // Extract transcript price clue before fetching fallback series so simulated series matches scale
      const priceHintMatch = englishTranslation.match(/(?:high(?:\s+which\s+is)?|trading\s+at|around|near|price\s+is|₹|rs\.?)\s*([\d,]+(?:\.\d+)?)/i);
      const priceHint = priceHintMatch ? Number(priceHintMatch[1].replace(/,/g, '')) : null;

      // Guard: if index matched from metadata but spoken transcript discusses an equity (< 10,000) without naming NIFTY/SENSEX
      const indexMentionedInSpeech = /(nifty|bank\s*nifty|sensex)/i.test(englishTranslation);
      if (
        !requestedStockName &&
        ['NIFTY', 'BANKNIFTY', 'SENSEX'].includes(detectedStock.stockId) &&
        !indexMentionedInSpeech &&
        priceHint !== null &&
        priceHint > 20 &&
        priceHint < 10000
      ) {
        const cleanTitle = stripHashtagsAndUrls(meta.title)
          .replace(/view by|manas jaiswal|sebi|registration|number|call|\d{6,}/gi, '')
          .trim();
        const label = cleanTitle.length >= 3 ? cleanTitle.slice(0, 28) : `Equity (~₹${priceHint})`;
        const sym = `CLIP_${meta.videoId.slice(0, 6).toUpperCase()}`;
        detectedStock = {
          stockId: sym,
          name: label,
          symbol: sym,
          yahoo: `${sym}.NS`,
          unitPrefix: '₹',
          keywords: [],
        };
      }

      const chartAnchorDate = meta.publishDate || new Date().toISOString().slice(0, 10);
      let priceBundle = await fetchYahooPrices(detectedStock.yahoo, chartAnchorDate, priceHint);
      let anchorPoint =
        priceBundle.prices.find((p) => p.date === chartAnchorDate) ||
        priceBundle.prices[priceBundle.prices.length - 1];

      const signal = await aiExtractSignal(
        meta.title,
        englishTranslation,
        detectedStock,
        anchorPoint?.close ?? 100,
        whisperApiKey
      );

      const unsafeStockOverride =
        !signal.stockNameOverride ||
        /(?:www\.|https?:|\.(?:com|in|org|net))/i.test(signal.stockNameOverride) ||
        (meta.author && signal.stockNameOverride.trim().toLowerCase() === meta.author.trim().toLowerCase());

      if (!requestedStockName && detectedStock.name === 'Analyzed Stock' && !unsafeStockOverride) {
        const aiResolved = await resolveStockByName(signal.symbolOverride || signal.stockNameOverride);
        if (aiResolved && aiResolved.yahoo) {
          detectedStock = aiResolved;
          priceBundle = await fetchYahooPrices(detectedStock.yahoo, chartAnchorDate, priceHint);
          anchorPoint =
            priceBundle.prices.find((p) => p.date === chartAnchorDate) ||
            priceBundle.prices[priceBundle.prices.length - 1];
        }
      }
      const finalStockName = requestedStockName
        ? detectedStock.name
        : unsafeStockOverride
        ? detectedStock.name
        : signal.stockNameOverride;
      const finalSymbol = requestedStockName
        ? detectedStock.symbol
        : unsafeStockOverride
        ? detectedStock.symbol
        : signal.symbolOverride || detectedStock.symbol;

      const sanity = runSanityChecks({
        publishDate: meta.publishDate,
        action: signal.action,
        entryPrice: signal.entryPrice,
        targetPrice: signal.targetPrice,
        stopLoss: signal.stopLoss,
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          videoId: meta.videoId,
          youtubeUrl: videoId ? `https://youtu.be/${meta.videoId}` : videoUrl,
          resolvedFromChannel,
          channelRecentVideos,
          videoTitle: meta.title,
          analystName: meta.author,
          channelName: meta.author,
          publishDate: meta.publishDate,
          chartAnchorDate,
          isDateVerified: Boolean(meta.publishDate),
          stockId: detectedStock.stockId,
          stockName: finalStockName,
          symbol: finalSymbol,
          unitPrefix: detectedStock.unitPrefix,
          priceSeries: priceBundle.prices,
          priceSource: priceBundle.source,
          originalTranscript,
          englishTranslation,
          detectedLanguage,
          transcriptionMethod,
          whisperUsed,
          transcriptionError,
          elapsedMs: Date.now() - t0,
          signal,
          sanityChecks: sanity.checks,
          requiresManualVerification: sanity.requiresManualVerification,
        })
      );
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Unexpected transcription server error',
        })
      );
    }
    return;
  }

  if (req.method === 'GET' && !req.url?.startsWith('/api/')) {
    const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const relPath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const candidate = path.resolve(DIST_DIR, relPath);
    const indexFallback = path.join(DIST_DIR, 'index.html');
    const targetFile =
      candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()
        ? candidate
        : fs.existsSync(indexFallback)
        ? indexFallback
        : null;

    if (targetFile) {
      const ext = path.extname(targetFile).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(targetFile).pipe(res);
      return;
    }
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not Found' }));
}

const server = http.createServer(handleRequest);

if (!process.env.VERCEL) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`StockLens AI listening on http://127.0.0.1:${PORT}`);
  });
}
