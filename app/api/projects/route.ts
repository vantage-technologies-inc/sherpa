import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'tmp');
const DATA_FILE = path.join(DATA_DIR, 'projects.json');

async function readData() {
  try {
    const buf = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(buf);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
    return [];
  }
}

export async function GET() {
  const data = await readData();
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const data = await readData();
  const body = await req.json();
  const item = { id: Date.now().toString(), ...body };
  data.push(item);
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  return NextResponse.json(item, { status: 201 });
}
