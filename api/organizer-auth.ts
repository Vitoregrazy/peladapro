import type { Request, Response } from 'express';
import {
  extractOrganizerPinFromRequest,
  isValidServerOrganizerPin,
} from '../src/utils/organizerPin.js';

export default async function handler(req: Request | any, res: Response | any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Organizer-Pin');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method === 'POST') {
    const candidatePin =
      req.body?.pin !== undefined ? req.body.pin : extractOrganizerPinFromRequest(req);
    if (isValidServerOrganizerPin(candidatePin, process.env.ORGANIZER_PIN)) {
      res.status(200).json({ pinVerified: true });
      return;
    }
    res.status(401).json({
      pinVerified: false,
      error: 'PIN incorreto. Acesso restrito aos organizadores.',
    });
    return;
  }

  res.status(405).json({ error: 'Método não permitido.' });
}
