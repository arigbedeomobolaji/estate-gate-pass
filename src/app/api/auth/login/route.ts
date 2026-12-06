import { NextResponse } from 'next/server';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { signIn, signInGate } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { identifier, password } = z.object({
      identifier: z.string().min(1),
      password: z.string().min(1),
    }).parse(await req.json());

    // Try normal user login first
    const user = await signIn(identifier, password);
    if (user) return NextResponse.json({ user });

    // Try gate login
    const deviceToken = req.cookies.get('gate_device')?.value;
    const gateResult = await signInGate(identifier, password, deviceToken);
    if (!gateResult.ok) {
      if (gateResult.reason === 'device') {
        return NextResponse.json(
          { error: 'This device is not registered for gate access. Contact your administrator.', code: 'device_not_paired' },
          { status: 403 }
        );
      }
      return NextResponse.json({ error: 'Invalid credentials or inactive account' }, { status: 401 });
    }
    return NextResponse.json({ gate: gateResult.gate, type: 'gate' });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
