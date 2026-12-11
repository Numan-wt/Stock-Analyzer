import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { del as deleteBlob, get as getBlob } from '@vercel/blob';
import blobUploadHandler from './api/blob-upload.js';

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

const PORT = Number(process.env.PORT || process.env.API_PORT || 3001);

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
  { stockId: 'BEL', name: 'Bharat Electronics', symbol: 'BEL', yahoo: 'BEL.NS', unitPrefix: '₹', keywords: ['bharat electronics', 'bel', 'bel share', 'bel stock'] },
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

function parseXmlTranscript(xml, withSegments = false) {
  const timed = [];
  // Format 3 (<p t="1230" d="2400"><s>...</s></p> or <p ...>text</p>)
  const pRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/g;
  let pm;
  while ((pm = pRegex.exec(xml)) !== null) {
    const attrs = pm[1] || '';
    const inner = pm[2] || '';
    const cleaned = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' '));
    if (!cleaned) continue;
    const tMs = Number(attrs.match(/\bt="(\d+)"/)?.[1] ?? 0);
    const dMs = Number(attrs.match(/\bd="(\d+)"/)?.[1] ?? 3000);
    const start = tMs / 1000;
    const end = (tMs + dMs) / 1000;
    const words = [];
    const sRegex = /<s\b([^>]*)>([\s\S]*?)<\/s>/g;
    let sm;
    while ((sm = sRegex.exec(inner)) !== null) {
      const wt = decodeHtmlEntities(sm[2]);
      if (!wt) continue;
      const offMs = Number((sm[1] || '').match(/\bt="(\d+)"/)?.[1] ?? 0);
      words.push({ text: wt, start: start + offMs / 1000, end });
    }
    for (let i = 0; i < words.length; i++) {
      words[i].end = i + 1 < words.length ? Math.max(words[i].start, words[i + 1].start) : end;
    }
    timed.push({ start, end, text: cleaned, words });
  }
  if (timed.length > 0) {
    const text = timed.map((s) => s.text).join(' ').trim();
    return withSegments ? { text, segments: timed } : text;
  }

  // Classic format (<text start="1.2" dur="3.4">...</text>)
  const regex = /<text([^>]*)>([\s\S]*?)<\/text>/g;
  let m;
  while ((m = regex.exec(xml)) !== null) {
    const attrs = m[1] || '';
    const cleaned = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' '));
    if (!cleaned) continue;
    const start = Number(attrs.match(/\bstart="([\d.]+)"/)?.[1] ?? 0);
    const dur = Number(attrs.match(/\bdur="([\d.]+)"/)?.[1] ?? 3);
    timed.push({ start, end: start + dur, text: cleaned, words: [] });
  }
  const text = timed.map((s) => s.text).join(' ').trim();
  return withSegments ? { text, segments: timed } : text;
}

function parseJson3Transcript(jsonStr, withSegments = false) {
  try {
    const data = JSON.parse(jsonStr);
    const timed = [];
    for (const ev of data.events || []) {
      if (!ev.segs) continue;
      const text = ev.segs.map((s) => s.utf8 || '').join('').replace(/\n/g, ' ').trim();
      if (!text) continue;
      const start = (ev.tStartMs ?? 0) / 1000;
      const end = ((ev.tStartMs ?? 0) + (ev.dDurationMs ?? 3000)) / 1000;
      const words = [];
      for (const s of ev.segs) {
        const wt = (s.utf8 || '').replace(/\n/g, ' ').trim();
        if (!wt) continue;
        const wStart = start + (s.tOffsetMs ?? 0) / 1000;
        words.push({ text: wt, start: wStart, end });
      }
      for (let i = 0; i < words.length; i++) {
        words[i].end = i + 1 < words.length ? Math.max(words[i].start, words[i + 1].start) : end;
      }
      timed.push({ start, end, text, words });
    }
    const text = timed.map((s) => s.text).join(' ').trim();
    return withSegments ? { text, segments: timed } : text;
  } catch {
    return withSegments ? { text: '', segments: [] } : '';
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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchWithRetry(
  url,
  options = {},
  { retries = 2, baseDelayMs = 350, timeoutMs = 12000, retryStatuses = [408, 429, 500, 502, 503, 504] } = {}
) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const signal = options.signal || AbortSignal.timeout(timeoutMs);
      const res = await fetch(url, { ...options, signal });
      if (res.ok || !retryStatuses.includes(res.status) || attempt === retries) {
        return res;
      }
      lastError = new Error(`HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
      if (attempt === retries) throw err;
    }
    await sleep(baseDelayMs * Math.pow(2, attempt));
  }
  throw lastError;
}

function mergeCaptionTracks(existing, incoming) {
  const seen = new Set(existing.map((t) => `${t.languageCode || ''}|${t.kind || ''}|${t.baseUrl || ''}`));
  const merged = [...existing];
  for (const t of incoming || []) {
    if (!t?.baseUrl) continue;
    const key = `${t.languageCode || ''}|${t.kind || ''}|${t.baseUrl}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(t);
    }
  }
  return merged;
}

function collectAudioCandidates(formats, userAgent, targetList) {
  const seen = new Set(targetList.map((c) => c.url));
  const audioOnly = (formats || [])
    .filter((f) => f.mimeType && f.mimeType.startsWith('audio/') && f.url)
    .sort((a, b) => (a.bitrate || 0) - (b.bitrate || 0));
  const muxedFallback = (formats || [])
    .filter((f) => f.mimeType && f.mimeType.startsWith('video/') && f.audioQuality && f.url)
    .sort((a, b) => (a.bitrate || 0) - (b.bitrate || 0));

  for (const f of [...audioOnly, ...muxedFallback]) {
    if (!seen.has(f.url)) {
      seen.add(f.url);
      targetList.push({
        url: f.url,
        mime: f.mimeType.split(';')[0] || 'audio/mp4',
        userAgent,
      });
    }
  }
}

function parsePlayerHtmlMetadata(html, state) {
  if (!html) return;
  if (!state.innertubeKey) {
    const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
    if (keyMatch) state.innertubeKey = keyMatch[1];
  }
  if (!state.publishDate) {
    const dateMatch =
      html.match(/"publishDate":"(\d{4}-\d{2}-\d{2})"/) ||
      html.match(/itemprop="datePublished"\s+content="(\d{4}-\d{2}-\d{2})/) ||
      html.match(/"uploadDate":"(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) state.publishDate = dateMatch[1];
  }
  const markerIdx = html.indexOf('ytInitialPlayerResponse');
  if (markerIdx !== -1) {
    const braceIdx = html.indexOf('{', markerIdx);
    const playerJsonStr = extractBalancedJson(html, braceIdx, '{', '}');
    if (playerJsonStr) {
      try {
        const player = JSON.parse(playerJsonStr);
        state.title = state.title || player?.videoDetails?.title || '';
        state.author = state.author || player?.videoDetails?.author || '';
        state.shortDescription = state.shortDescription || player?.videoDetails?.shortDescription || '';
        state.captionTracks = mergeCaptionTracks(
          state.captionTracks,
          player?.captions?.playerCaptionsTracklistRenderer?.captionTracks
        );
        const microDate = player?.microformat?.playerMicroformatRenderer?.publishDate;
        if (!state.publishDate && microDate) state.publishDate = microDate.slice(0, 10);
        collectAudioCandidates(
          [
            ...(player?.streamingData?.adaptiveFormats || []),
            ...(player?.streamingData?.formats || []),
          ],
          state.browserUa,
          state.audioCandidates
        );
      } catch {
        // ignore JSON parse error
      }
    }
  }
}

async function fetchYouTubePlayerAndMeta(videoId) {
  const browserUa =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';
  const headers = {
    'User-Agent': browserUa,
    'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
    Cookie: 'SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg',
  };

  const state = {
    title: '',
    author: '',
    publishDate: '',
    shortDescription: '',
    captionTracks: [],
    innertubeKey: '',
    audioCandidates: [],
    browserUa,
  };

  // 1. Run oEmbed + watch HTML + mobile watch HTML + embed HTML in parallel with retries
  const [oeRes, watchRes, mWatchRes, embedRes] = await Promise.all([
    fetchWithRetry(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { headers },
      { retries: 1, timeoutMs: 8000 }
    ).catch(() => null),
    fetchWithRetry(`https://www.youtube.com/watch?v=${videoId}`, { headers }, { retries: 1, timeoutMs: 10000 }).catch(
      () => null
    ),
    fetchWithRetry(
      `https://m.youtube.com/watch?v=${videoId}`,
      {
        headers: {
          ...headers,
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
        },
      },
      { retries: 1, timeoutMs: 10000 }
    ).catch(() => null),
    fetchWithRetry(`https://www.youtube.com/embed/${videoId}`, { headers }, { retries: 1, timeoutMs: 8000 }).catch(
      () => null
    ),
  ]);

  if (oeRes && oeRes.ok) {
    try {
      const oe = await oeRes.json();
      state.title = oe.title || '';
      state.author = oe.author_name || '';
    } catch {
      // ignore
    }
  }

  for (const res of [watchRes, mWatchRes, embedRes]) {
    if (res && res.ok) {
      try {
        parsePlayerHtmlMetadata(await res.text(), state);
      } catch {
        // ignore
      }
    }
  }

  // 2. Innertube ANDROID, IOS, MWEB, ANDROID_VR, and WEB_EMBEDDED clients for live captionTracks & audio streams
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
    {
      ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip',
      client: {
        clientName: 'ANDROID_VR',
        clientVersion: '1.60.19',
        deviceMake: 'Oculus',
        deviceModel: 'Quest 3',
        androidSdkVersion: 32,
        hl: 'en',
        gl: 'IN',
      },
    },
    {
      ua: browserUa,
      client: {
        clientName: 'WEB_EMBEDDED_PLAYER',
        clientVersion: '1.20240723.00.00',
        hl: 'en',
        gl: 'IN',
      },
      extraBody: { thirdParty: { embedUrl: 'https://www.youtube.com/' } },
    },
  ];

  const playerEndpoint = state.innertubeKey
    ? `https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(state.innertubeKey)}&prettyPrint=false`
    : 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false';

  const applyInnertubePayload = (itData, ua) => {
    if (!itData) return;
    state.title = state.title || itData?.videoDetails?.title || '';
    state.author = state.author || itData?.videoDetails?.author || '';
    state.shortDescription = state.shortDescription || itData?.videoDetails?.shortDescription || '';
    const microDate = itData?.microformat?.playerMicroformatRenderer?.publishDate;
    if (!state.publishDate && microDate) state.publishDate = microDate.slice(0, 10);

    state.captionTracks = mergeCaptionTracks(
      state.captionTracks,
      itData?.captions?.playerCaptionsTracklistRenderer?.captionTracks
    );

    collectAudioCandidates(
      [
        ...(itData?.streamingData?.adaptiveFormats || []),
        ...(itData?.streamingData?.formats || []),
      ],
      ua,
      state.audioCandidates
    );
  };

  await Promise.allSettled(
    clients.map(async (cfg) => {
      const itRes = await fetchWithRetry(
        playerEndpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': cfg.ua,
          },
          body: JSON.stringify({
            videoId,
            context: { client: cfg.client, ...(cfg.extraBody || {}) },
          }),
        },
        { retries: 0, timeoutMs: 6500 }
      );
      if (itRes.ok) {
        applyInnertubePayload(await itRes.json(), cfg.ua);
      }
    })
  );

  // 3. If publishDate is still missing (e.g. cloud IP player gate), fetch dateText via youtubei/v1/next
  if (!state.publishDate) {
    try {
      const nextEndpoint = state.innertubeKey
        ? `https://www.youtube.com/youtubei/v1/next?key=${encodeURIComponent(state.innertubeKey)}&prettyPrint=false`
        : 'https://www.youtube.com/youtubei/v1/next?prettyPrint=false';
      const nextRes = await fetchWithRetry(
        nextEndpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': browserUa },
          body: JSON.stringify({
            videoId,
            context: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en', gl: 'IN' } },
          }),
        },
        { retries: 1, timeoutMs: 8000 }
      );
      if (nextRes.ok) {
        const nextTxt = await nextRes.text();
        const dateMatch = nextTxt.match(/"dateText":\{"simpleText":"([A-Za-z]{3,9}\s+\d{1,2},\s+\d{4})"/);
        if (dateMatch?.[1]) {
          const parsedDt = new Date(dateMatch[1] + ' UTC');
          if (!Number.isNaN(parsedDt.getTime())) {
            state.publishDate = parsedDt.toISOString().slice(0, 10);
          }
        }
      }
    } catch {
      // ignore next fallback failure
    }
  }

  const primaryAudio = state.audioCandidates[0] || null;
  return {
    videoId,
    title: state.title || `YouTube Analyst Video (${videoId})`,
    author: state.author || 'YouTube Stock Analyst',
    publishDate: state.publishDate,
    shortDescription: state.shortDescription,
    captionTracks: state.captionTracks,
    audioCandidates: state.audioCandidates,
    audioUrl: primaryAudio?.url || null,
    audioMime: primaryAudio?.mime || 'audio/mp4',
    audioUserAgent: primaryAudio?.userAgent || 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
  };
}

function buildCaptionFetchUrls(baseUrl) {
  const withParams = (params) => {
    const url = new URL(baseUrl);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
    return url.toString();
  };
  const urls = [withParams({ fmt: 'json3' }), withParams({ fmt: 'srv3' }), baseUrl];
  if (!/[?&]tlang=/.test(baseUrl)) {
    urls.push(withParams({ tlang: 'en', fmt: 'json3' }));
  }
  return [...new Set(urls)];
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
  const captionHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    Referer: 'https://www.youtube.com/',
    Origin: 'https://www.youtube.com',
  };

  for (const track of ordered) {
    if (!track?.baseUrl) continue;
    for (const url of buildCaptionFetchUrls(track.baseUrl)) {
      try {
        const res = await fetchWithRetry(url, { headers: captionHeaders }, { retries: 1, timeoutMs: 8000 });
        if (!res.ok) continue;
        const body = await res.text();
        if (!body || !body.trim()) continue;
        const parsed = body.trim().startsWith('{')
          ? parseJson3Transcript(body, true)
          : parseXmlTranscript(body, true);
        if (parsed?.text && parsed.text.length > 5) {
          const isTlangEn = /[?&]tlang=en/.test(url);
          return {
            text: parsed.text,
            segments: parsed.segments,
            language: isTlangEn ? 'en' : track.languageCode || 'unknown',
            isAutoGenerated: track.kind === 'asr' || isTlangEn,
          };
        }
      } catch {
        // try next URL format or track
      }
    }
  }

  return null;
}

async function downloadAudioBuffer(audioInput, audioMime, userAgent) {
  const candidates = Array.isArray(audioInput)
    ? audioInput
    : audioInput
    ? [{ url: audioInput, mime: audioMime, userAgent }]
    : [];

  if (candidates.length === 0) {
    throw new Error('No YouTube audio stream URLs available.');
  }

  let lastErr = new Error('Audio stream download failed');
  for (const candidate of candidates) {
    if (!candidate?.url) continue;
    try {
      const res = await fetchWithRetry(
        candidate.url,
        {
          headers: {
            'User-Agent':
              candidate.userAgent || 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
            Referer: 'https://www.youtube.com/',
          },
        },
        { retries: 2, timeoutMs: 20000 }
      );
      if (!res.ok) {
        lastErr = new Error(`Audio/video stream download failed (${res.status})`);
        continue;
      }
      const arrayBuf = await res.arrayBuffer();
      if (arrayBuf.byteLength < 1024) {
        lastErr = new Error('Downloaded audio stream was empty');
        continue;
      }
      // Whisper API upload limit is 25MB
      const maxBytes = 24 * 1024 * 1024;
      const sliced = arrayBuf.byteLength > maxBytes ? arrayBuf.slice(0, maxBytes) : arrayBuf;
      const effectiveMime =
        res.headers.get('content-type')?.split(';')[0] || candidate.mime || audioMime || 'audio/mp4';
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
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastErr;
}

function hasTranscriptionApiKey(openAiApiKey = '') {
  return Boolean(process.env.GROQ_API_KEY?.trim() || openAiApiKey.trim());
}

function getTranscriptionProviderName() {
  return process.env.GROQ_API_KEY?.trim() ? 'Groq Whisper Large V3' : 'OpenAI Whisper';
}

export function normalizeWordTimestamps(transcript) {
  const topLevelWords = Array.isArray(transcript?.words) ? transcript.words : [];
  const segmentWords = Array.isArray(transcript?.segments)
    ? transcript.segments.flatMap((segment) =>
        Array.isArray(segment?.words) ? segment.words : []
      )
    : [];
  const normalize = (words) =>
    words
      .map((word) => ({
        text: String(word?.word || word?.text || '').trim(),
        start: Number(word?.start),
        end: Number(word?.end),
      }))
      .filter(
        (word) =>
          word.text &&
          Number.isFinite(word.start) &&
          Number.isFinite(word.end) &&
          word.end > word.start
      );
  const normalizedTopLevelWords = normalize(topLevelWords);

  return normalizedTopLevelWords.length > 0 ? normalizedTopLevelWords : normalize(segmentWords);
}

async function callGroqTranscribeAndTranslate(audioBuffer, mime, ext, apiKey) {
  const buildForm = (translation = false) => {
    const blob = new Blob([audioBuffer], { type: mime });
    const form = new FormData();
    form.append('file', blob, `audio.${ext}`);
    form.append('model', 'whisper-large-v3');
    form.append('response_format', translation ? 'json' : 'verbose_json');
    if (!translation) {
      form.append('timestamp_granularities[]', 'segment');
      form.append('timestamp_granularities[]', 'word');
    }
    return form;
  };

  const headers = { Authorization: `Bearer ${apiKey}` };
  const [transRes, tlRes] = await Promise.all([
    fetchWithRetry(
      'https://api.groq.com/openai/v1/audio/transcriptions',
      { method: 'POST', headers, body: buildForm() },
      { retries: 2, timeoutMs: 45000 }
    ),
    fetchWithRetry(
      'https://api.groq.com/openai/v1/audio/translations',
      { method: 'POST', headers, body: buildForm(true) },
      { retries: 2, timeoutMs: 45000 }
    ),
  ]);

  if (!transRes.ok) {
    const details = await transRes.text().catch(() => '');
    throw new Error(`Groq Whisper transcription API error (${transRes.status}): ${details}`);
  }

  const transJson = await transRes.json();
  const originalText = String(transJson.text || '').trim();
  const detectedLanguage = String(transJson.language || 'unknown');
  const rawSegments = (transJson.segments || []).map((segment) => ({
    start: Number(segment.start ?? 0),
    end: Number(segment.end ?? (segment.start ?? 0) + 3),
    text: String(segment.text || '').trim(),
    words: [],
  }));
  const rawWords = normalizeWordTimestamps(transJson);

  let englishText = originalText;
  let tlSegments = [];
  if (detectedLanguage.toLowerCase() !== 'english' && detectedLanguage.toLowerCase() !== 'en') {
    if (tlRes.ok) {
      const tlJson = await tlRes.json();
      englishText = String(tlJson.text || '').trim() || originalText;
      tlSegments = (tlJson.segments || []).map((segment) => ({
        start: Number(segment.start ?? 0),
        end: Number(segment.end ?? (segment.start ?? 0) + 3),
        text: String(segment.text || '').trim(),
      }));
    } else {
      const details = await tlRes.text().catch(() => '');
      englishText = await translateTextToEnglish(originalText, detectedLanguage, '');
      if (!englishText || englishText === originalText) {
        throw new Error(`Groq Whisper translation API error (${tlRes.status}): ${details}`);
      }
    }
  }

  for (const word of rawWords) {
    const segment = rawSegments.find(
      (item) => word.start >= item.start - 0.15 && word.start <= item.end + 0.15
    );
    if (segment) segment.words.push(word);
  }

  if (rawSegments.length === 0 && rawWords.length > 0) {
    rawSegments.push({
      start: rawWords[0].start,
      end: rawWords[rawWords.length - 1].end,
      text: originalText,
      words: rawWords,
    });
  }
  if (!originalText) {
    throw new Error('Groq Whisper returned an empty transcript.');
  }

  return { originalText, englishText, detectedLanguage, segments: rawSegments, tlSegments };
}

async function callWhisperTranscribeAndTranslate(audioBuffer, mime, ext, apiKey) {
  const groqApiKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqApiKey) {
    return callGroqTranscribeAndTranslate(audioBuffer, mime, ext, groqApiKey);
  }

  const buildForm = (includeVerbose) => {
    const blob = new Blob([audioBuffer], { type: mime });
    const form = new FormData();
    form.append('file', blob, `audio.${ext}`);
    form.append('model', 'whisper-1');
    if (includeVerbose) {
      form.append('response_format', 'verbose_json');
      form.append('timestamp_granularities[]', 'segment');
      form.append('timestamp_granularities[]', 'word');
    }
    return form;
  };

  // Run transcription (original language) and English translation in parallel with retries
  const [transRes, tlRes] = await Promise.all([
    fetchWithRetry(
      'https://api.openai.com/v1/audio/transcriptions',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: buildForm(true),
      },
      { retries: 2, timeoutMs: 45000 }
    ).catch(() => null),
    fetchWithRetry(
      'https://api.openai.com/v1/audio/translations',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: buildForm(true),
      },
      { retries: 2, timeoutMs: 45000 }
    ).catch(() => null),
  ]);

  let originalText = '';
  let detectedLanguage = 'unknown';
  let rawSegments = [];
  let rawWords = [];
  if (transRes && transRes.ok) {
    const transJson = await transRes.json();
    originalText = (transJson.text || '').trim();
    detectedLanguage = transJson.language || 'unknown';
    rawSegments = (transJson.segments || []).map((s) => ({
      start: Number(s.start ?? 0),
      end: Number(s.end ?? (s.start ?? 0) + 3),
      text: String(s.text || '').trim(),
      words: [],
    }));
    rawWords = normalizeWordTimestamps(transJson);
  }

  let englishText = originalText;
  let tlSegments = [];
  if (
    (!originalText ||
      (detectedLanguage.toLowerCase() !== 'english' && detectedLanguage.toLowerCase() !== 'en')) &&
    tlRes &&
    tlRes.ok
  ) {
    const tlJson = await tlRes.json();
    if (tlJson.text) englishText = tlJson.text.trim();
    tlSegments = (tlJson.segments || []).map((s) => ({
      start: Number(s.start ?? 0),
      end: Number(s.end ?? (s.start ?? 0) + 3),
      text: String(s.text || '').trim(),
    }));
  }

  if (!originalText && englishText) {
    originalText = englishText;
    detectedLanguage = 'en';
    if (rawSegments.length === 0 && tlSegments.length > 0) {
      rawSegments = tlSegments.map((s) => ({ ...s, words: [] }));
    }
  }

  if (!originalText) {
    const statusInfo = transRes ? `${transRes.status}: ${await transRes.text().catch(() => '')}` : 'network error';
    throw new Error(`Whisper transcription API error (${statusInfo})`);
  }

  for (const w of rawWords) {
    const seg = rawSegments.find((s) => w.start >= s.start - 0.15 && w.start <= s.end + 0.15);
    if (seg) seg.words.push(w);
  }

  return { originalText, englishText, detectedLanguage, segments: rawSegments, tlSegments };
}

async function translateTextToEnglish(text, sourceLang, apiKey) {
  if (!text) return '';
  if (sourceLang?.toLowerCase().startsWith('en') && /^[\x00-\x7F\s₹.,:%()-]+$/.test(text)) {
    return text;
  }

  // Prefer OpenAI LLM translation when API key is available
  if (apiKey) {
    try {
      const res = await fetchWithRetry(
        'https://api.openai.com/v1/chat/completions',
        {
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
        },
        { retries: 1, timeoutMs: 20000 }
      );
      if (res.ok) {
        const data = await res.json();
        const translated = data?.choices?.[0]?.message?.content?.trim();
        if (translated) return translated;
      }
    } catch {
      // fall through to public Google translate endpoint
    }
  }

  // Fallback free translation endpoint for Hindi/regional captions (chunked to avoid URL length limits)
  try {
    const chunks = [];
    for (let i = 0; i < Math.min(text.length, 9000); i += 1800) {
      chunks.push(text.slice(i, i + 1800));
    }
    const translatedParts = [];
    for (const chunk of chunks) {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(
        chunk
      )}`;
      const res = await fetchWithRetry(url, {}, { retries: 1, timeoutMs: 10000 });
      if (!res.ok) {
        translatedParts.push(chunk);
        continue;
      }
      const data = await res.json();
      if (Array.isArray(data?.[0])) {
        translatedParts.push(data[0].map((seg) => seg[0]).join('').trim());
      } else {
        translatedParts.push(chunk);
      }
    }
    if (translatedParts.length > 0) {
      return translatedParts.join(' ').trim();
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

function countKeywordMentions(lowerText, kw) {
  if (!lowerText || !kw) return 0;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, 'gi');
  let count = 0;
  while (regex.exec(lowerText) !== null) {
    count++;
  }
  return count;
}

function countStockMentionsInText(lowerText, item) {
  if (!lowerText || !item?.keywords?.length) return 0;
  let working = lowerText;
  if (item.stockId === 'NIFTY') {
    working = working.replace(/\b(?:bank\s*nifty|nifty\s*bank|banknifty)\b/gi, ' ');
  }
  let total = 0;
  const sortedKws = [...item.keywords].sort((a, b) => b.length - a.length);
  for (const kw of sortedKws) {
    const c = countKeywordMentions(working, kw);
    if (c > 0) {
      total += c;
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      working = working.replace(new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, 'gi'), ' ');
    }
  }
  return total;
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

async function collectHashtagStocks(title, description, author = '') {
  const preDisclaimerTitle = String(title || '').split(/disclaimer/i)[0];
  const preDisclaimerDesc = String(description || '').split(/disclaimer/i)[0];
  const combined = `${preDisclaimerTitle} ${preDisclaimerDesc}`;
  const authorTokens = new Set(
    String(author || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );

  const tagCounts = new Map();
  const tagMap = new Map();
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
    tagCounts.set(lower, (tagCounts.get(lower) || 0) + 1);
    if (!tagMap.has(lower)) tagMap.set(lower, tag);
  }

  const indexIds = new Set(['BANKNIFTY', 'NIFTY', 'SENSEX']);
  const equityStocks = STOCK_CATALOG.filter((s) => !indexIds.has(s.stockId));
  const results = [];
  const unresolvedTags = [];

  for (const [lower, tag] of tagMap.entries()) {
    const count = tagCounts.get(lower) || 1;
    const catalogMatch = equityStocks.find(
      (item) =>
        item.stockId.toLowerCase() === lower ||
        item.symbol.toLowerCase() === lower ||
        item.keywords.some((kw) => kw === lower || kw.replace(/\s+/g, '') === lower)
    );
    if (catalogMatch) {
      results.push({ stock: catalogMatch, count });
    } else {
      unresolvedTags.push({ tag, count });
    }
  }

  const resolvedDynamic = await Promise.all(
    unresolvedTags.slice(0, 5).map(async ({ tag, count }) => {
      const spaced = tag.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
      const yahooResolved =
        (await searchYahooSymbol(tag, { indianOnly: true, requireNameOverlap: true })) ||
        (spaced !== tag
          ? await searchYahooSymbol(spaced, { indianOnly: true, requireNameOverlap: true })
          : null);
      return yahooResolved ? { stock: yahooResolved, count } : null;
    })
  );

  for (const entry of resolvedDynamic) {
    if (entry) results.push(entry);
  }

  return results;
}

function buildDynamicSearchKeywords(stock) {
  const kws = new Set();
  if (stock.symbol && stock.symbol.length >= 2) {
    kws.add(stock.symbol.toLowerCase());
  }
  const cleanName = String(stock.name || '')
    .toLowerCase()
    .replace(/\b(?:limited|ltd|india|industries|technologies|tech|enterprises|corp|corporation|company|services)\b/g, ' ')
    .replace(/[^a-z0-9&\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleanName.length >= 3) kws.add(cleanName);
  const firstWord = cleanName.split(/\s+/)[0];
  if (firstWord && firstWord.length >= 4 && !STOP_WORDS.has(firstWord)) {
    kws.add(firstWord);
  }
  return [...kws];
}

export async function detectStockFromText(title, description, englishText, author = '', originalText = '') {
  const indexIds = new Set(['BANKNIFTY', 'NIFTY', 'SENSEX']);
  const engLower = String(englishText || '').toLowerCase();
  const origLower = String(originalText || '').toLowerCase();
  const cleanTitle = stripHashtagsAndUrls(title);
  const cleanDesc = stripHashtagsAndUrls(description);
  const titleLower = cleanTitle.toLowerCase();
  const descLower = cleanDesc.toLowerCase();

  const mentionMap = new Map();
  const ensureEntry = (stock) => {
    if (!mentionMap.has(stock.stockId)) {
      mentionMap.set(stock.stockId, {
        stock,
        isIndex: indexIds.has(stock.stockId),
        transcriptMentions: 0,
        titleMentions: 0,
        hashtagMentions: 0,
        descMentions: 0,
      });
    }
    return mentionMap.get(stock.stockId);
  };

  // 1. Count ALL STOCK_CATALOG mentions across transcript, title, and description
  for (const item of STOCK_CATALOG) {
    const tEng = countStockMentionsInText(engLower, item);
    const tOrig = countStockMentionsInText(origLower, item);
    const transcriptMentions = Math.max(tEng, tOrig);
    const titleMentions = countStockMentionsInText(titleLower, item);
    const descMentions = countStockMentionsInText(descLower, item);

    if (transcriptMentions > 0 || titleMentions > 0 || descMentions > 0) {
      const entry = ensureEntry(item);
      entry.transcriptMentions = Math.max(entry.transcriptMentions, transcriptMentions);
      entry.titleMentions = Math.max(entry.titleMentions, titleMentions);
      entry.descMentions = Math.max(entry.descMentions, descMentions);
    }
  }

  // 2. Collect ALL stock hashtags in title / pre-disclaimer description (e.g. #bel, #cdsl, #tatamotors)
  const hashtagEntries = await collectHashtagStocks(title, description, author);
  for (const { stock, count } of hashtagEntries) {
    const entry = ensureEntry(stock);
    entry.hashtagMentions += count;
    // Also count transcript/title/desc mentions for dynamically resolved hashtag stocks
    if (!STOCK_CATALOG.some((s) => s.stockId === stock.stockId)) {
      const kws = buildDynamicSearchKeywords(stock);
      const itemWithKws = { ...stock, keywords: kws };
      entry.transcriptMentions = Math.max(
        entry.transcriptMentions,
        countStockMentionsInText(engLower, itemWithKws),
        countStockMentionsInText(origLower, itemWithKws)
      );
      entry.titleMentions = Math.max(entry.titleMentions, countStockMentionsInText(titleLower, itemWithKws));
      entry.descMentions = Math.max(entry.descMentions, countStockMentionsInText(descLower, itemWithKws));
    }
  }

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

  // 3. Extract dynamic / unlisted company candidates from title segments, speech triggers, proper nouns, & repeated words
  const segments = cleanTitle
    .split(/[-|:—•]/)
    .map((s) => stripNoise(s))
    .filter((s) => s.length >= 3 && s.toLowerCase() !== authorLower);

  const dynamicCandidates = new Set();
  const alreadyCovered = (phrase) => {
    const lower = phrase.toLowerCase();
    for (const { stock } of mentionMap.values()) {
      if (
        stock.stockId.toLowerCase() === lower ||
        stock.symbol.toLowerCase() === lower ||
        stock.name.toLowerCase().includes(lower) ||
        (stock.keywords || []).some((kw) => kw === lower || lower.includes(kw))
      ) {
        return true;
      }
    }
    return false;
  };

  const addCandidate = (raw) => {
    const words = String(raw || '')
      .replace(/[^a-zA-Z0-9&\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w.toLowerCase()));
    if (words.length >= 1 && words.length <= 3) {
      const phrase = words.join(' ');
      if (phrase.toLowerCase() !== authorLower && phrase.length >= 3 && !alreadyCovered(phrase)) {
        dynamicCandidates.add(phrase);
      }
    }
  };

  for (const seg of segments) {
    addCandidate(seg);
  }

  const combinedSpeech = `${englishText || ''}\n${originalText || ''}`;
  const afterTriggerRegex =
    /(?:talking about|talk about|talk on|talking on|discuss(?:ing)?|view on|call on|chart of|stock of|share of|shares of|look at|looking at|focus(?:\s+is)?\s+on|attention(?:\s+is)?\s+on|eye on|betting on|bullish on|bearish on|positive on|negative on|buy in|sell in|company called|company named|stock named|company is|stock is|pick is|recommend(?:ed)?)\s+([a-zA-Z0-9&]+(?:\s+[a-zA-Z0-9&]+){0,2})/gi;
  let m;
  while ((m = afterTriggerRegex.exec(combinedSpeech)) !== null && dynamicCandidates.size < 10) {
    addCandidate(m[1]);
  }

  const beforeTriggerRegex =
    /\b([a-zA-Z0-9&]+(?:\s+[a-zA-Z0-9&]+){0,2})(?:'s)?\s+(?:share|shares|stock|chart|counter|limited|ltd|industries|motors|power|energy|pharma|bank|finance|finserv|technologies|tech|steel|cement|infra|enterprises|corrected|rallied|broke\s+out|regained)\b/gi;
  while ((m = beforeTriggerRegex.exec(combinedSpeech)) !== null && dynamicCandidates.size < 16) {
    addCandidate(m[1]);
  }

  const properNounRegex = /\b([A-Z][a-zA-Z&]{2,}(?:\s+[A-Z][a-zA-Z&]{2,}){0,1})\b/g;
  while ((m = properNounRegex.exec(englishText || '')) !== null && dynamicCandidates.size < 20) {
    addCandidate(m[1]);
  }

  // Frequency-ranked non-stopword 1-word and 2-word phrases from speech & title
  const freq = new Map();
  const tokens = `${cleanTitle} ${combinedSpeech}`
    .replace(/[^a-zA-Z0-9&\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !/^\d+$/.test(w));

  for (let i = 0; i < tokens.length; i++) {
    const l1 = tokens[i].toLowerCase();
    if (!STOP_WORDS.has(l1) && l1 !== authorLower) {
      freq.set(l1, (freq.get(l1) || 0) + 1);
    }
    if (i + 1 < tokens.length) {
      const l2 = tokens[i + 1].toLowerCase();
      if (!STOP_WORDS.has(l1) && !STOP_WORDS.has(l2)) {
        const bg = `${l1} ${l2}`;
        if (bg !== authorLower) freq.set(bg, (freq.get(bg) || 0) + 1);
      }
    }
  }

  const topRepeated = [...freq.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 6)
    .map(([phrase]) => phrase);

  for (const phrase of topRepeated) {
    addCandidate(phrase);
  }

  // Resolve top unique dynamic candidates against Yahoo Finance Search
  const resolvedDynamic = await Promise.all(
    [...dynamicCandidates].slice(0, 8).map((cand) =>
      searchYahooSymbol(cand, { indianOnly: true, requireNameOverlap: true })
    )
  );

  for (const yahooStock of resolvedDynamic) {
    if (!yahooStock) continue;
    const entry = ensureEntry(yahooStock);
    const kws = buildDynamicSearchKeywords(yahooStock);
    const itemWithKws = { ...yahooStock, keywords: kws };
    entry.transcriptMentions = Math.max(
      entry.transcriptMentions,
      countStockMentionsInText(engLower, itemWithKws),
      countStockMentionsInText(origLower, itemWithKws)
    );
    entry.titleMentions = Math.max(entry.titleMentions, countStockMentionsInText(titleLower, itemWithKws));
    entry.descMentions = Math.max(entry.descMentions, countStockMentionsInText(descLower, itemWithKws));
    if (
      entry.transcriptMentions === 0 &&
      entry.titleMentions === 0 &&
      entry.descMentions === 0 &&
      entry.hashtagMentions === 0
    ) {
      // Matched via title segment or trigger phrase without exact token count
      entry.transcriptMentions = 1;
    }
  }

  // 4. Score, rank (transcript mentions strictly above title-only mentions), and compute confidence scores
  const scored = [...mentionMap.values()].map((entry) => {
    const score =
      entry.transcriptMentions * 10 +
      entry.titleMentions * 3 +
      entry.hashtagMentions * 2 +
      entry.descMentions * 1;
    const totalMentions =
      entry.transcriptMentions + entry.titleMentions + entry.hashtagMentions + entry.descMentions;
    return {
      ...entry,
      score,
      totalMentions,
    };
  });

  if (scored.length > 0) {
    scored.sort((a, b) => {
      const aHasTx = a.transcriptMentions > 0 ? 1 : 0;
      const bHasTx = b.transcriptMentions > 0 ? 1 : 0;
      if (bHasTx !== aHasTx) return bHasTx - aHasTx;
      if (b.score !== a.score) return b.score - a.score;
      if (b.transcriptMentions !== a.transcriptMentions) {
        return b.transcriptMentions - a.transcriptMentions;
      }
      if (b.totalMentions !== a.totalMentions) return b.totalMentions - a.totalMentions;
      if (a.isIndex !== b.isIndex) return a.isIndex ? 1 : -1;
      return 0;
    });

    const totalScore = scored.reduce((sum, s) => sum + s.score, 0) || 1;
    const detectedStocks = scored.map((s) => {
      const dominance = s.score / totalScore;
      const strength = Math.min(
        1,
        s.transcriptMentions * 0.18 + s.titleMentions * 0.08 + s.hashtagMentions * 0.06 + s.descMentions * 0.04
      );
      const confidence = Number(Math.min(0.99, Math.max(0.1, dominance * 0.6 + strength * 0.4)).toFixed(2));
      return {
        stockId: s.stock.stockId,
        name: s.stock.name,
        symbol: s.stock.symbol,
        yahoo: s.stock.yahoo,
        transcriptMentions: s.transcriptMentions,
        titleMentions: s.titleMentions,
        hashtagMentions: s.hashtagMentions,
        descMentions: s.descMentions,
        totalMentions: s.totalMentions,
        score: s.score,
        confidence,
      };
    });

    const primaryEntry = scored[0];
    const primarySummary = detectedStocks[0];
    return {
      ...primaryEntry.stock,
      confidence: primarySummary.confidence,
      primaryStock: primarySummary,
      detectedStocks,
    };
  }

  // 5. Fallback if no stock or index was detected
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
  const fallbackStock = {
    stockId: symbol,
    name: fallbackName,
    symbol,
    yahoo: `${symbol}.NS`,
    unitPrefix: '₹',
    keywords: [],
  };
  const fallbackSummary = {
    stockId: fallbackStock.stockId,
    name: fallbackStock.name,
    symbol: fallbackStock.symbol,
    yahoo: fallbackStock.yahoo,
    transcriptMentions: 0,
    titleMentions: 0,
    hashtagMentions: 0,
    descMentions: 0,
    totalMentions: 0,
    score: 0,
    confidence: 0.1,
  };
  return {
    ...fallbackStock,
    confidence: 0.1,
    primaryStock: fallbackSummary,
    detectedStocks: [],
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

async function fetchYahooPrices(yahooSymbol, anchorDate) {
  if (!yahooSymbol) {
    return {
      prices: [],
      source: 'Market Data Unavailable',
      marketDataAvailable: false,
      priceError: 'No stock ticker symbol could be resolved for market data lookup.',
    };
  }

  const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
  let lastError = 'Yahoo Finance returned no historical price data.';

  for (const host of hosts) {
    try {
      const url = `https://${host}/v8/finance/chart/${encodeURIComponent(
        yahooSymbol
      )}?range=2y&interval=1d`;
      const res = await fetchWithRetry(
        url,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Accept: 'application/json',
          },
        },
        { retries: 2, baseDelayMs: 350, timeoutMs: 10000 }
      );
      if (!res.ok) {
        lastError = `Yahoo Finance HTTP ${res.status} for ${yahooSymbol}.`;
        continue;
      }
      const json = await res.json();
      const apiErr = json?.chart?.error?.description;
      if (apiErr) {
        lastError = `Yahoo Finance error for ${yahooSymbol}: ${apiErr}`;
        continue;
      }
      const result = json?.chart?.result?.[0];
      const timestamps = result?.timestamp || [];
      const quote = result?.indicators?.quote?.[0];
      if (timestamps.length > 0 && quote?.close) {
        const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const points = [];
        for (let i = 0; i < timestamps.length; i++) {
          const close = quote.close[i];
          if (close == null || !Number.isFinite(close)) continue;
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
            volume: Math.round(quote.volume?.[i] ?? 0),
          });
        }
        if (points.length >= 2) {
          const withAnchor = ensureAnchorDatePoint(points, anchorDate);
          return {
            prices: enrichIndicators(withAnchor),
            source: 'Yahoo Finance Live Historical',
            marketDataAvailable: true,
            priceError: null,
          };
        }
        lastError = `Insufficient historical data points (${points.length}) returned for ${yahooSymbol}.`;
      } else {
        lastError = `No historical price series found on Yahoo Finance for ${yahooSymbol}.`;
      }
    } catch (err) {
      lastError =
        err instanceof Error ? `Yahoo Finance request failed (${err.message}).` : 'Yahoo Finance request failed.';
    }
  }

  return {
    prices: [],
    source: 'Market Data Unavailable',
    marketDataAvailable: false,
    priceError: lastError,
  };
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

const MAX_MP4_UPLOAD_BYTES = 100 * 1024 * 1024;
const WHISPER_MAX_CHUNK_BYTES = 20 * 1024 * 1024;

function isUploadedBlobPath(pathname) {
  return /^stock-video-uploads\/[a-zA-Z0-9._-]+$/.test(pathname);
}

async function readUploadedBlob(pathname) {
  if (!isUploadedBlobPath(pathname)) {
    const err = new Error('Invalid uploaded media reference.');
    err.statusCode = 400;
    throw err;
  }

  const blob = await getBlob(pathname, { access: 'private' });
  if (!blob || blob.statusCode !== 200 || !blob.stream) {
    const err = new Error('Uploaded media was not found or has expired. Please upload it again.');
    err.statusCode = 404;
    throw err;
  }
  if (blob.blob.size > MAX_MP4_UPLOAD_BYTES) {
    const err = new Error('Media file exceeds the 100 MB upload limit.');
    err.statusCode = 413;
    throw err;
  }

  return Buffer.from(await new Response(blob.stream).arrayBuffer());
}

function readRawBuffer(req, maxBytes = MAX_MP4_UPLOAD_BYTES) {
  if (req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
    if (typeof req.body === 'string') return Promise.resolve(Buffer.from(req.body, 'utf8'));
    return Promise.resolve(Buffer.from(JSON.stringify(req.body)));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > maxBytes) {
        aborted = true;
        const err = new Error(`File too large (max ${Math.round(maxBytes / (1024 * 1024))} MB)`);
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!aborted) resolve(Buffer.concat(chunks));
    });
    req.on('error', reject);
  });
}

function parseMultipartMp4(rawBuf, contentType) {
  const boundaryMatch = String(contentType || '').match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundaryMatch) return null;
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const delim = Buffer.from(`--${boundary}`);
  const headerEndMarker = Buffer.from('\r\n\r\n');

  let fileBuffer = null;
  let fileName = 'upload.mp4';
  let mimeType = 'video/mp4';
  const fields = {};

  let pos = rawBuf.indexOf(delim);
  while (pos !== -1) {
    const partStart = pos + delim.length;
    if (rawBuf.slice(partStart, partStart + 2).toString('utf8') === '--') break;
    const headerStart =
      rawBuf.slice(partStart, partStart + 2).toString('utf8') === '\r\n' ? partStart + 2 : partStart;
    const headerEnd = rawBuf.indexOf(headerEndMarker, headerStart);
    if (headerEnd === -1) break;

    const headerStr = rawBuf.slice(headerStart, headerEnd).toString('utf8');
    const dataStart = headerEnd + 4;
    const nextBoundary = rawBuf.indexOf(delim, dataStart);
    if (nextBoundary === -1) break;

    let dataEnd = nextBoundary;
    if (dataEnd >= 2 && rawBuf[dataEnd - 2] === 13 && rawBuf[dataEnd - 1] === 10) {
      dataEnd -= 2;
    }

    const nameMatch = headerStr.match(/name="([^"]+)"/i);
    const filenameMatch = headerStr.match(/filename="([^"]*)"/i);
    const ctypeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);
    const fieldName = nameMatch?.[1] || '';
    const partData = rawBuf.slice(dataStart, dataEnd);

    if (filenameMatch) {
      fileBuffer = partData;
      if (filenameMatch[1]) fileName = path.basename(filenameMatch[1]);
      if (ctypeMatch?.[1]) mimeType = ctypeMatch[1].trim();
    } else if (fieldName) {
      fields[fieldName] = partData.toString('utf8');
    }

    pos = nextBoundary;
  }

  return { fileBuffer, fileName, mimeType, fields };
}

function readMp4Boxes(buf, start, end) {
  const boxes = [];
  let offset = start;
  while (offset + 8 <= end) {
    let size = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    let headerSize = 8;
    if (size === 1 && offset + 16 <= end) {
      size = Number(buf.readBigUInt64BE(offset + 8));
      headerSize = 16;
    } else if (size === 0) {
      size = end - offset;
    }
    if (size < headerSize || offset + size > end) break;
    boxes.push({ type, start: offset, headerSize, size, dataStart: offset + headerSize, end: offset + size });
    offset += size;
  }
  return boxes;
}

function findMp4Box(buf, start, end, targetType) {
  for (const box of readMp4Boxes(buf, start, end)) {
    if (box.type === targetType) return box;
  }
  return null;
}

function parseMp4AudioSpecificConfig(esdsBuf) {
  // Scan for DecoderSpecificInfo tag (0x05) inside esds payload
  for (let i = 4; i + 4 < esdsBuf.length; i++) {
    if (esdsBuf[i] === 0x05) {
      let j = i + 1;
      while (j < esdsBuf.length && (esdsBuf[j] & 0x80) !== 0) j++;
      j++;
      if (j + 1 < esdsBuf.length) {
        const b0 = esdsBuf[j];
        const b1 = esdsBuf[j + 1];
        const audioObjectType = (b0 >> 3) & 0x1f;
        const sampleFreqIndex = ((b0 & 0x07) << 1) | ((b1 >> 7) & 0x01);
        const channelConfig = (b1 >> 3) & 0x0f;
        if (sampleFreqIndex <= 12 && channelConfig > 0) {
          return { audioObjectType, sampleFreqIndex, channelConfig };
        }
      }
    }
  }
  return { audioObjectType: 2, sampleFreqIndex: 4, channelConfig: 2 };
}

function buildAdtsHeader(frameLen, asc) {
  const profile = Math.max(0, (asc.audioObjectType || 2) - 1) & 0x03;
  const freqIdx = asc.sampleFreqIndex & 0x0f;
  const chanCfg = asc.channelConfig & 0x07;
  const fullLen = frameLen + 7;
  const h = Buffer.alloc(7);
  h[0] = 0xff;
  h[1] = 0xf1;
  h[2] = (profile << 6) | (freqIdx << 2) | (chanCfg >> 2);
  h[3] = ((chanCfg & 0x03) << 6) | ((fullLen >> 11) & 0x03);
  h[4] = (fullLen >> 3) & 0xff;
  h[5] = ((fullLen & 0x07) << 5) | 0x1f;
  h[6] = 0xfc;
  return h;
}

function extractAacFromMp4Boxes(buf) {
  const moov = findMp4Box(buf, 0, buf.length, 'moov');
  if (!moov) return null;

  for (const box of readMp4Boxes(buf, moov.dataStart, moov.end)) {
    if (box.type !== 'trak') continue;
    const mdia = findMp4Box(buf, box.dataStart, box.end, 'mdia');
    if (!mdia) continue;
    const hdlr = findMp4Box(buf, mdia.dataStart, mdia.end, 'hdlr');
    if (!hdlr || hdlr.dataStart + 12 > hdlr.end) continue;
    const handlerType = buf.toString('ascii', hdlr.dataStart + 8, hdlr.dataStart + 12);
    if (handlerType !== 'soun') continue;

    const minf = findMp4Box(buf, mdia.dataStart, mdia.end, 'minf');
    const stbl = minf ? findMp4Box(buf, minf.dataStart, minf.end, 'stbl') : null;
    if (!stbl) continue;

    const stsd = findMp4Box(buf, stbl.dataStart, stbl.end, 'stsd');
    const stsz = findMp4Box(buf, stbl.dataStart, stbl.end, 'stsz');
    const stsc = findMp4Box(buf, stbl.dataStart, stbl.end, 'stsc');
    const stco = findMp4Box(buf, stbl.dataStart, stbl.end, 'stco');
    const co64 = findMp4Box(buf, stbl.dataStart, stbl.end, 'co64');
    if (!stsd || !stsz || !stsc || (!stco && !co64)) continue;

    // Verify codec is mp4a (AAC) and parse AudioSpecificConfig from esds
    const stsdStr = buf.toString('ascii', stsd.dataStart, Math.min(stsd.end, stsd.dataStart + 64));
    if (!stsdStr.includes('mp4a')) continue;
    const esdsIdx = buf.indexOf(Buffer.from('esds'), stsd.dataStart);
    const asc =
      esdsIdx !== -1 && esdsIdx + 8 < stsd.end
        ? parseMp4AudioSpecificConfig(buf.slice(esdsIdx + 4, stsd.end))
        : { audioObjectType: 2, sampleFreqIndex: 4, channelConfig: 2 };

    // Read chunk offsets
    const chunkOffsets = [];
    if (stco && stco.dataStart + 8 <= stco.end) {
      const count = stco.dataStart + 8 <= stco.end ? buf.readUInt32BE(stco.dataStart + 4) : 0;
      for (let i = 0; i < count && stco.dataStart + 8 + (i + 1) * 4 <= stco.end; i++) {
        chunkOffsets.push(buf.readUInt32BE(stco.dataStart + 8 + i * 4));
      }
    } else if (co64 && co64.dataStart + 8 <= co64.end) {
      const count = buf.readUInt32BE(co64.dataStart + 4);
      for (let i = 0; i < count && co64.dataStart + 8 + (i + 1) * 8 <= co64.end; i++) {
        chunkOffsets.push(Number(buf.readBigUInt64BE(co64.dataStart + 8 + i * 8)));
      }
    }
    if (chunkOffsets.length === 0) continue;

    // Read sample-to-chunk runs
    const stscCount = buf.readUInt32BE(stsc.dataStart + 4);
    const runs = [];
    for (let i = 0; i < stscCount && stsc.dataStart + 8 + (i + 1) * 12 <= stsc.end; i++) {
      const base = stsc.dataStart + 8 + i * 12;
      runs.push({
        firstChunk: buf.readUInt32BE(base),
        samplesPerChunk: buf.readUInt32BE(base + 4),
      });
    }
    if (runs.length === 0) continue;

    // Read sample sizes
    const defaultSize = buf.readUInt32BE(stsz.dataStart + 4);
    const sampleCount = buf.readUInt32BE(stsz.dataStart + 8);
    const sampleSizes = [];
    if (defaultSize > 0) {
      for (let i = 0; i < sampleCount; i++) sampleSizes.push(defaultSize);
    } else {
      for (let i = 0; i < sampleCount && stsz.dataStart + 12 + (i + 1) * 4 <= stsz.end; i++) {
        sampleSizes.push(buf.readUInt32BE(stsz.dataStart + 12 + i * 4));
      }
    }
    if (sampleSizes.length === 0) continue;

    // Assemble ADTS frames
    const frames = [];
    let sampleIdx = 0;
    let runIdx = 0;
    for (let chunkIdx = 0; chunkIdx < chunkOffsets.length && sampleIdx < sampleSizes.length; chunkIdx++) {
      const chunkNum = chunkIdx + 1;
      while (runIdx + 1 < runs.length && runs[runIdx + 1].firstChunk <= chunkNum) {
        runIdx++;
      }
      const nSamples = runs[runIdx].samplesPerChunk;
      let offset = chunkOffsets[chunkIdx];
      for (let s = 0; s < nSamples && sampleIdx < sampleSizes.length; s++) {
        const sSize = sampleSizes[sampleIdx++];
        if (sSize > 0 && offset + sSize <= buf.length) {
          frames.push(buildAdtsHeader(sSize, asc));
          frames.push(buf.slice(offset, offset + sSize));
        }
        offset += sSize;
      }
    }

    if (frames.length > 0) {
      return { buffer: Buffer.concat(frames), mime: 'audio/aac', ext: 'aac', frames };
    }
  }

  return null;
}

function tryFfmpegExtractAudio(mp4Buffer) {
  return new Promise((resolve) => {
    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const tmpIn = path.join(os.tmpdir(), `stocklens-${stamp}.mp4`);
    const tmpOut = path.join(os.tmpdir(), `stocklens-${stamp}.mp3`);
    try {
      fs.writeFileSync(tmpIn, mp4Buffer);
    } catch {
      resolve(null);
      return;
    }

    const cleanup = () => {
      try { fs.unlinkSync(tmpIn); } catch { /* ignore */ }
      try { fs.unlinkSync(tmpOut); } catch { /* ignore */ }
    };

    const proc = spawn('ffmpeg', [
      '-y', '-i', tmpIn, '-vn', '-ac', '1', '-ar', '16000', '-b:a', '48k', '-f', 'mp3', tmpOut,
    ]);
    proc.on('error', () => {
      cleanup();
      resolve(null);
    });
    proc.on('close', (code) => {
      try {
        if (code === 0 && fs.existsSync(tmpOut)) {
          const outBuf = fs.readFileSync(tmpOut);
          if (outBuf.length > 256) {
            cleanup();
            resolve({ buffer: outBuf, mime: 'audio/mpeg', ext: 'mp3' });
            return;
          }
        }
      } catch {
        // fallback below
      }
      cleanup();
      resolve(null);
    });
  });
}

async function extractAudioFromMp4Buffer(mp4Buffer) {
  // 1. Prefer ffmpeg audio transcode (mono 16kHz 48kbps MP3) when installed
  const ffAudio = await tryFfmpegExtractAudio(mp4Buffer);
  if (ffAudio) {
    return { ...ffAudio, chunks: splitBufferChunks(ffAudio.buffer, WHISPER_MAX_CHUNK_BYTES) };
  }

  // Groq and OpenAI accept MP4 containers, but not raw AAC elementary streams.
  if (mp4Buffer.length <= 24 * 1024 * 1024) {
    return { buffer: mp4Buffer, mime: 'video/mp4', ext: 'mp4', chunks: [mp4Buffer] };
  }

  // 2. Pure-JS ISO-BMFF AAC audio track extraction (drops video track cleanly)
  const aacAudio = extractAacFromMp4Boxes(mp4Buffer);
  if (aacAudio) {
    const err = new Error(
      'This MP4 is larger than 24 MB and needs ffmpeg to convert its AAC audio into a supported format. Install ffmpeg on the server or upload an MP4 smaller than 24 MB.'
    );
    err.statusCode = 413;
    throw err;
  }

  const err = new Error(
    'This MP4 is larger than 24 MB and could not be converted to a supported audio format. Install ffmpeg on the server or upload an MP4 smaller than 24 MB.'
  );
  err.statusCode = 413;
  throw err;
}

function splitBufferChunks(buf, chunkSize) {
  if (buf.length <= chunkSize) return [buf];
  const out = [];
  for (let i = 0; i < buf.length; i += chunkSize) {
    out.push(buf.slice(i, i + chunkSize));
  }
  return out;
}

async function transcribeAudioChunksWithWhisper(chunks, mime, ext, apiKey) {
  const origParts = [];
  const engParts = [];
  const allSegments = [];
  const allTlSegments = [];
  let detectedLanguage = 'unknown';
  let timeOffset = 0;

  for (const chunk of chunks) {
    const w = await callWhisperTranscribeAndTranslate(chunk, mime, ext, apiKey);
    if (w.originalText) origParts.push(w.originalText);
    if (w.englishText) engParts.push(w.englishText);
    if (detectedLanguage === 'unknown' && w.detectedLanguage) {
      detectedLanguage = w.detectedLanguage;
    }
    let chunkMaxEnd = 0;
    for (const seg of w.segments || []) {
      chunkMaxEnd = Math.max(chunkMaxEnd, seg.end || 0);
      allSegments.push({
        start: Number((seg.start + timeOffset).toFixed(2)),
        end: Number((seg.end + timeOffset).toFixed(2)),
        text: seg.text,
        words: (seg.words || []).map((wd) => ({
          text: wd.text,
          start: Number((wd.start + timeOffset).toFixed(2)),
          end: Number((wd.end + timeOffset).toFixed(2)),
        })),
      });
    }
    for (const seg of w.tlSegments || []) {
      chunkMaxEnd = Math.max(chunkMaxEnd, seg.end || 0);
      allTlSegments.push({
        start: Number((seg.start + timeOffset).toFixed(2)),
        end: Number((seg.end + timeOffset).toFixed(2)),
        text: seg.text,
      });
    }
    timeOffset += chunkMaxEnd;
  }

  return {
    originalText: origParts.join(' ').trim(),
    englishText: engParts.join(' ').trim(),
    detectedLanguage,
    segments: allSegments,
    tlSegments: allTlSegments,
  };
}

export function createApproximateWordTimings(text, start, end) {
  const tokens = String(text || '').match(/\S+/gu) || [];
  if (tokens.length === 0) return [];

  const safeStart = Number.isFinite(Number(start)) ? Number(start) : 0;
  const safeEnd = Math.max(safeStart, Number.isFinite(Number(end)) ? Number(end) : safeStart);
  const duration = safeEnd - safeStart;
  const weights = tokens.map((token) => Math.max(1, Array.from(token).length));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let elapsedWeight = 0;

  return tokens.map((token, index) => {
    const wordStart = safeStart + (duration * elapsedWeight) / totalWeight;
    elapsedWeight += weights[index];
    const wordEnd =
      index === tokens.length - 1
        ? safeEnd
        : safeStart + (duration * elapsedWeight) / totalWeight;
    return {
      text: token,
      start: Number(wordStart.toFixed(3)),
      end: Number(wordEnd.toFixed(3)),
    };
  });
}

function buildSyncedTranscriptSegments(rawSegments = [], tlSegments = [], originalText = '', englishText = '') {
  const splitSentences = (txt) =>
    String(txt || '')
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

  if (rawSegments.length > 0) {
    const engSentences = splitSentences(englishText);
    const totalOrigLen = rawSegments.reduce((sum, s) => sum + Math.max(1, s.text.length), 0) || 1;
    const engWords = String(englishText || '').trim().split(/\s+/).filter(Boolean);
    let engWordCursor = 0;

    return rawSegments.map((seg, idx) => {
      let syncedEnglish = '';
      if (tlSegments.length === rawSegments.length && tlSegments[idx]?.text) {
        syncedEnglish = tlSegments[idx].text;
      } else if (tlSegments.length > 0) {
        syncedEnglish = tlSegments
          .filter((t) => t.start < seg.end && t.end > seg.start)
          .map((t) => t.text)
          .join(' ')
          .trim();
      }
      if (!syncedEnglish) {
        if (engSentences.length === rawSegments.length) {
          syncedEnglish = engSentences[idx];
        } else if (engWords.length > 0) {
          const share = Math.max(1, Math.round((seg.text.length / totalOrigLen) * engWords.length));
          const endIdx = idx === rawSegments.length - 1 ? engWords.length : Math.min(engWords.length, engWordCursor + share);
          syncedEnglish = engWords.slice(engWordCursor, endIdx).join(' ');
          engWordCursor = endIdx;
        } else {
          syncedEnglish = seg.text;
        }
      }
      const segmentStart = Number(seg.start.toFixed(2));
      const segmentEnd = Number(Math.max(seg.start + 0.2, seg.end).toFixed(2));
      const hasWordTimings = Array.isArray(seg.words) && seg.words.length > 0;
      const englishSegment =
        tlSegments.length === rawSegments.length && tlSegments[idx] ? tlSegments[idx] : null;
      const englishStart = englishSegment
        ? Number(englishSegment.start.toFixed(2))
        : segmentStart;
      const englishEnd = englishSegment
        ? Number(Math.max(englishStart + 0.2, englishSegment.end).toFixed(2))
        : segmentEnd;
      return {
        id: idx,
        start: segmentStart,
        end: segmentEnd,
        originalText: seg.text,
        englishText: syncedEnglish || seg.text,
        words: hasWordTimings
          ? seg.words.map((w) => ({
              text: w.text,
              start: Number(w.start.toFixed(3)),
              end: Number(Math.max(w.start + 0.02, w.end).toFixed(3)),
            }))
          : createApproximateWordTimings(seg.text, segmentStart, segmentEnd),
        englishWords: createApproximateWordTimings(
          syncedEnglish || seg.text,
          englishStart,
          englishEnd
        ),
        wordTimingsEstimated: !hasWordTimings,
        englishWordTimingsEstimated: true,
      };
    });
  }

  const origSentences = splitSentences(originalText);
  const engSentences = splitSentences(englishText);
  const count = Math.max(origSentences.length, engSentences.length);
  if (count === 0) return [];
  const totalWords = Math.max(1, String(originalText || englishText).split(/\s+/).length);
  const estDuration = Math.max(8, totalWords / 2.4);
  const step = estDuration / count;

  return Array.from({ length: count }, (_, idx) => {
    const start = Number((idx * step).toFixed(2));
    const end = Number(((idx + 1) * step).toFixed(2));
    const original = origSentences[idx] || origSentences[origSentences.length - 1] || '';
    const translated = engSentences[idx] || engSentences[engSentences.length - 1] || '';
    return {
      id: idx,
      start,
      end,
      originalText: original,
      englishText: translated,
      words: createApproximateWordTimings(original, start, end),
      englishWords: createApproximateWordTimings(translated, start, end),
      wordTimingsEstimated: true,
      englishWordTimingsEstimated: true,
    };
  });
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

async function runAnalysisPipeline({
  videoId,
  youtubeUrl,
  videoTitle,
  analystName,
  channelName,
  publishDate,
  shortDescription,
  requestedStockName,
  originalTranscript,
  englishTranslation,
  detectedLanguage,
  transcriptionMethod,
  transcriptSource,
  whisperUsed,
  transcriptionError,
  whisperApiKey,
  rawSegments = [],
  rawTlSegments = [],
  resolvedFromChannel = false,
  channelRecentVideos = [],
  t0 = Date.now(),
}) {
  let detectedStock = requestedStockName
    ? (await resolveStockByName(requestedStockName)) ||
      (await detectStockFromText(videoTitle, shortDescription, englishTranslation, analystName, originalTranscript))
    : await detectStockFromText(videoTitle, shortDescription, englishTranslation, analystName, originalTranscript);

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
    const cleanTitle = stripHashtagsAndUrls(videoTitle)
      .replace(/view by|manas jaiswal|sebi|registration|number|call|\d{6,}/gi, '')
      .trim();
    const label = cleanTitle.length >= 3 ? cleanTitle.slice(0, 28) : `Equity (~₹${priceHint})`;
    const sym = `CLIP_${String(videoId).slice(0, 6).toUpperCase()}`;
    detectedStock = {
      stockId: sym,
      name: label,
      symbol: sym,
      yahoo: `${sym}.NS`,
      unitPrefix: '₹',
      keywords: [],
    };
  }

  const chartAnchorDate = publishDate || new Date().toISOString().slice(0, 10);
  let priceBundle = await fetchYahooPrices(detectedStock.yahoo, chartAnchorDate);
  let anchorPoint =
    priceBundle.prices.find((p) => p.date === chartAnchorDate) ||
    priceBundle.prices[priceBundle.prices.length - 1];

  const signal = await aiExtractSignal(
    videoTitle,
    englishTranslation,
    detectedStock,
    anchorPoint?.close ?? priceHint ?? 100,
    whisperApiKey
  );

  const unsafeStockOverride =
    !signal.stockNameOverride ||
    /(?:www\.|https?:|\.(?:com|in|org|net))/i.test(signal.stockNameOverride) ||
    (analystName && signal.stockNameOverride.trim().toLowerCase() === analystName.trim().toLowerCase());

  if (!requestedStockName && detectedStock.name === 'Analyzed Stock' && !unsafeStockOverride) {
    const aiResolved = await resolveStockByName(signal.symbolOverride || signal.stockNameOverride);
    if (aiResolved && aiResolved.yahoo) {
      detectedStock = aiResolved;
      priceBundle = await fetchYahooPrices(detectedStock.yahoo, chartAnchorDate);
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
    publishDate,
    action: signal.action,
    entryPrice: signal.entryPrice,
    targetPrice: signal.targetPrice,
    stopLoss: signal.stopLoss,
  });

  return {
    videoId,
    youtubeUrl,
    resolvedFromChannel,
    channelRecentVideos,
    videoTitle,
    analystName,
    channelName,
    publishDate,
    chartAnchorDate,
    isDateVerified: Boolean(publishDate),
    stockId: detectedStock.stockId,
    stockName: finalStockName,
    symbol: finalSymbol,
    unitPrefix: detectedStock.unitPrefix,
    primaryStock: detectedStock.primaryStock || {
      stockId: detectedStock.stockId,
      name: finalStockName,
      symbol: finalSymbol,
      yahoo: detectedStock.yahoo,
      transcriptMentions: 0,
      titleMentions: 0,
      hashtagMentions: 0,
      descMentions: 0,
      totalMentions: 0,
      score: 0,
      confidence: detectedStock.confidence ?? 0.5,
    },
    stockConfidence: detectedStock.confidence ?? 0.5,
    detectedStocks: detectedStock.detectedStocks || [],
    priceSeries: priceBundle.prices,
    priceSource: priceBundle.source,
    marketDataAvailable: priceBundle.marketDataAvailable,
    priceError: priceBundle.priceError,
    originalTranscript,
    englishTranslation,
    transcriptSegments: buildSyncedTranscriptSegments(
      rawSegments,
      rawTlSegments,
      originalTranscript,
      englishTranslation
    ),
    detectedLanguage,
    transcriptionMethod,
    transcriptSource: transcriptSource || transcriptionMethod,
    whisperUsed,
    transcriptionError,
    elapsedMs: Date.now() - t0,
    signal,
    sanityChecks: sanity.checks,
    requiresManualVerification: sanity.requiresManualVerification,
  };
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

  if (req.url === '/api/blob-upload') {
    return blobUploadHandler(req, res);
  }

  if (req.url === '/api/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        hasEnvWhisperKey: Boolean(process.env.OPENAI_API_KEY),
        hasEnvGroqKey: Boolean(process.env.GROQ_API_KEY),
        hasEnvTranscriptionKey: hasTranscriptionApiKey(),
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
      const hasTranscriptionKey = hasTranscriptionApiKey(whisperApiKey);
      const preferWhisper =
        body.preferWhisper !== undefined ? Boolean(body.preferWhisper) : hasTranscriptionKey;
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
        const priceBundle = await fetchYahooPrices(resolved.yahoo, todayIso);
        const latestPoint = priceBundle.prices[priceBundle.prices.length - 1];
        const entryPrice = latestPoint?.close ?? 0;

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
            primaryStock: {
              stockId: resolved.stockId,
              name: resolved.name,
              symbol: resolved.symbol,
              yahoo: resolved.yahoo,
              transcriptMentions: 0,
              titleMentions: 1,
              hashtagMentions: 0,
              descMentions: 0,
              totalMentions: 1,
              score: 3,
              confidence: 1,
            },
            stockConfidence: 1,
            detectedStocks: [
              {
                stockId: resolved.stockId,
                name: resolved.name,
                symbol: resolved.symbol,
                yahoo: resolved.yahoo,
                transcriptMentions: 0,
                titleMentions: 1,
                hashtagMentions: 0,
                descMentions: 0,
                totalMentions: 1,
                score: 3,
                confidence: 1,
              },
            ],
            priceSeries: priceBundle.prices,
            priceSource: priceBundle.source,
            marketDataAvailable: priceBundle.marketDataAvailable,
            priceError: priceBundle.priceError,
            originalTranscript: '',
            englishTranslation: '',
            detectedLanguage: 'en',
            transcriptionMethod: 'Direct Stock Lookup',
            transcriptSource: 'Direct Stock Lookup',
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
      let rawSegments = [];
      let rawTlSegments = [];

      // Path A: Direct uploaded audio/video file -> Whisper AI
      if (uploadedAudioBase64) {
        if (!hasTranscriptionKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              error: 'Set GROQ_API_KEY or OPENAI_API_KEY on the server to transcribe uploaded audio/video.',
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
        rawSegments = w.segments || [];
        rawTlSegments = w.tlSegments || [];
        transcriptionMethod = `${getTranscriptionProviderName()} (Uploaded Video/Audio)`;
        whisperUsed = true;
      } else if (isDirectMediaUrl) {
        if (!hasTranscriptionKey) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({
              error: 'Set GROQ_API_KEY or OPENAI_API_KEY on the server to transcribe direct audio/video URLs.',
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
        rawSegments = w.segments || [];
        rawTlSegments = w.tlSegments || [];
        transcriptionMethod = `${getTranscriptionProviderName()} (Direct Video URL)`;
        whisperUsed = true;
      } else {
        const audioSources = meta.audioCandidates?.length
          ? meta.audioCandidates
          : meta.audioUrl
          ? [{ url: meta.audioUrl, mime: meta.audioMime, userAgent: meta.audioUserAgent }]
          : [];
        let whisperAttempted = false;

        const tryWhisperFallback = async (methodLabel) => {
          whisperAttempted = true;
          const audio = await downloadAudioBuffer(audioSources, meta.audioMime, meta.audioUserAgent);
          const w = await callWhisperTranscribeAndTranslate(
            audio.buffer,
            audio.mime,
            audio.ext,
            whisperApiKey
          );
          originalTranscript = w.originalText;
          englishTranslation = w.englishText;
          detectedLanguage = w.detectedLanguage;
          rawSegments = w.segments || [];
          rawTlSegments = w.tlSegments || [];
          transcriptionMethod = methodLabel;
          whisperUsed = true;
        };

        // Path B: If Whisper API key is active & preferred, run Whisper AI on YouTube audio first
        if (preferWhisper && hasTranscriptionKey && audioSources.length > 0) {
          try {
            await tryWhisperFallback(`${getTranscriptionProviderName()} (YouTube Audio)`);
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
            rawSegments = cap.segments || [];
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

        // Path D: If captions failed and Whisper wasn't tried yet (or had no URLs earlier), run Whisper now
        if (!originalTranscript && !whisperAttempted && hasTranscriptionKey && audioSources.length > 0) {
          try {
            await tryWhisperFallback(`${getTranscriptionProviderName()} (Caption Fallback)`);
          } catch (err) {
            transcriptionError = err instanceof Error ? err.message : String(err);
          }
        }

        // Path D2: Optional Supadata external transcript API (works from Vercel/AWS IPs if SUPADATA_API_KEY env var is set)
        const supadataKey = (process.env.SUPADATA_API_KEY || '').trim();
        if (!originalTranscript && supadataKey && videoId) {
          try {
            const sdRes = await fetchWithRetry(
              `https://api.supadata.ai/v1/youtube/transcript?videoId=${encodeURIComponent(videoId)}&text=true`,
              { headers: { 'x-api-key': supadataKey } },
              { retries: 1, timeoutMs: 12000 }
            );
            if (sdRes.ok) {
              const sdJson = await sdRes.json();
              const sdText = typeof sdJson?.content === 'string' ? sdJson.content.trim() : '';
              if (sdText.length > 5) {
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
          transcriptionMethod = hasTranscriptionKey
            ? 'Metadata Fallback (Whisper & Captions unavailable)'
            : 'Metadata Fallback (YouTube captions unavailable)';
          if (process.env.VERCEL && !transcriptionError) {
            transcriptionError =
              'YouTube blocked caption/audio scraping from Vercel cloud IP. Add SUPADATA_API_KEY in Vercel Environment Variables for cloud YouTube transcripts, type the Stock/NIFTY name directly, or run locally (`npm run server`).';
          }
        }

        if (
          process.env.VERCEL &&
          rawSegments.length > 0 &&
          !rawSegments.some((segment) => segment.words?.length > 0)
        ) {
          const wordTimingNotice =
            'Word highlights are estimated across each caption because this source has no true word timestamps. Configure GROQ_API_KEY or OPENAI_API_KEY in Vercel for more accurate Whisper timings; if YouTube audio is inaccessible from Vercel, upload the MP4/MP3 instead.';
          transcriptionError = [transcriptionError, wordTimingNotice].filter(Boolean).join(' ');
        }
      }

      const payload = await runAnalysisPipeline({
        videoId: meta.videoId,
        youtubeUrl: videoId ? `https://youtu.be/${meta.videoId}` : videoUrl,
        videoTitle: meta.title,
        analystName: meta.author,
        channelName: meta.author,
        publishDate: meta.publishDate,
        shortDescription: meta.shortDescription,
        requestedStockName,
        originalTranscript,
        englishTranslation,
        detectedLanguage,
        transcriptionMethod,
        transcriptSource: transcriptionMethod,
        whisperUsed,
        transcriptionError,
        whisperApiKey,
        rawSegments,
        rawTlSegments,
        resolvedFromChannel,
        channelRecentVideos,
        t0,
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    } catch (err) {
      res.writeHead(err?.statusCode || 500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Unexpected transcription server error',
        })
      );
    }
    return;
  }

  if (req.url === '/api/analyze-mp4' && req.method === 'POST') {
    const t0 = Date.now();
    let blobPathname = '';
    try {
      const contentType = String(req.headers['content-type'] || '');
      let mp4Buffer = null;
      let fileName = 'upload.mp4';
      let mimeType = 'video/mp4';
      let requestedStockName = '';
      let whisperApiKey = (process.env.OPENAI_API_KEY || '').trim();

      if (contentType.includes('multipart/form-data')) {
        const rawBuf = await readRawBuffer(req, MAX_MP4_UPLOAD_BYTES);
        const parsed = parseMultipartMp4(rawBuf, contentType);
        if (!parsed?.fileBuffer || parsed.fileBuffer.length === 0) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Please upload a valid .mp4 video file.' }));
          return;
        }
        mp4Buffer = parsed.fileBuffer;
        fileName = parsed.fileName || 'upload.mp4';
        mimeType = parsed.mimeType || 'video/mp4';
        requestedStockName = String(parsed.fields?.stockName || '').trim();
        if (parsed.fields?.whisperApiKey) {
          whisperApiKey = String(parsed.fields.whisperApiKey).trim();
        }
      } else {
        const body = await readJsonBody(req);
        const requestedBlobPathname = String(body.blobPathname || '').trim();
        if (requestedBlobPathname) {
          if (!isUploadedBlobPath(requestedBlobPathname)) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Invalid uploaded media reference.' }));
            return;
          }
          blobPathname = requestedBlobPathname;
          mp4Buffer = await readUploadedBlob(blobPathname);
          fileName = String(body.fileName || 'upload.mp4');
          mimeType = String(body.mimeType || 'video/mp4');
        } else {
          const base64 = String(body.mp4Base64 || '').trim();
          if (!base64) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Please upload a valid .mp4 video file.' }));
            return;
          }
          mp4Buffer = Buffer.from(base64, 'base64');
          fileName = String(body.fileName || 'upload.mp4');
          mimeType = String(body.mimeType || 'video/mp4');
          requestedStockName = String(body.stockName || '').trim();
          if (body.whisperApiKey) whisperApiKey = String(body.whisperApiKey).trim();
        }
      }

      const isMp4 = /\.mp4$/i.test(fileName) || mimeType.toLowerCase().includes('mp4');
      const isMp3 = /\.mp3$/i.test(fileName) || mimeType.toLowerCase().includes('mpeg') || mimeType.toLowerCase().includes('mp3');
      if (!isMp4 && !isMp3) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Only .mp4 and .mp3 files are supported for media upload.' }));
        return;
      }

      if (!hasTranscriptionApiKey(whisperApiKey)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: 'Set GROQ_API_KEY or OPENAI_API_KEY on the server to transcribe uploaded MP4/MP3 files.',
          })
        );
        return;
      }

      const extracted = isMp3
        ? {
            chunks: splitBufferChunks(mp4Buffer, WHISPER_MAX_CHUNK_BYTES),
            mime: 'audio/mpeg',
            ext: 'mp3',
          }
        : await extractAudioFromMp4Buffer(mp4Buffer);
      const transcribed = await transcribeAudioChunksWithWhisper(
        extracted.chunks,
        extracted.mime,
        extracted.ext,
        whisperApiKey
      );

      const sourceLabel = isMp3 ? 'MP3 Upload' : 'MP4 Upload';
      const cleanTitle = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || `${sourceLabel} Analyst Clip`;
      const todayIso = new Date().toISOString().slice(0, 10);

      const payload = await runAnalysisPipeline({
        videoId: `${isMp3 ? 'mp3' : 'mp4'}-${Date.now()}`,
        youtubeUrl: '',
        videoTitle: cleanTitle,
        analystName: sourceLabel,
        channelName: sourceLabel,
        publishDate: todayIso,
        shortDescription: '',
        requestedStockName,
        originalTranscript: transcribed.originalText,
        englishTranslation: transcribed.englishText,
        detectedLanguage: transcribed.detectedLanguage,
        transcriptionMethod: `${getTranscriptionProviderName()} (${sourceLabel})`,
        transcriptSource: sourceLabel,
        whisperUsed: true,
        transcriptionError: '',
        whisperApiKey,
        rawSegments: transcribed.segments || [],
        rawTlSegments: transcribed.tlSegments || [],
        t0,
      });

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
    } catch (err) {
      res.writeHead(err?.statusCode || 500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Failed to process uploaded MP4 video.',
        })
      );
    } finally {
      if (blobPathname) {
        try {
          await deleteBlob(blobPathname);
        } catch (cleanupError) {
          console.error('Failed to remove processed media from Vercel Blob:', cleanupError);
        }
      }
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
const isMainModule =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (!process.env.VERCEL && isMainModule) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`StockLens AI listening on port ${PORT}`);
  });
}
