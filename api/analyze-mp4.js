import { handleRequest } from '../server.mjs';

export default async function handler(req, res) {
  req.url = '/api/analyze-mp4';
  return handleRequest(req, res);
}
