import { handleRequest } from '../server.mjs';

export default async function handler(req, res) {
  req.url = '/api/analyze-video';
  return handleRequest(req, res);
}
