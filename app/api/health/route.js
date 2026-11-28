import { NextResponse } from 'next/server';
export async function GET(){return NextResponse.json({status:'ok',mode:'PAPER_ONLY',liveOrdersEnabled:false,marketSymbol:'BTCUSDT'});}
