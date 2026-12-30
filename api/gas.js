export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const GAS_URL = process.env.GAS_EXEC_URL;
  if (!GAS_URL) {
    return res.status(500).json({
      success: false,
      status: 'error',
      message: 'Environment variable GAS_EXEC_URL belum diatur di Vercel.'
    });
  }

  let action = '';
  let params = [];

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (e) { body = {}; }
    }
    action = (body && body.action) || (req.query && req.query.action) || '';
    params = (body && Array.isArray(body.params)) ? body.params : (body && body.params !== undefined ? [body.params] : []);
  } else {
    action = (req.query && req.query.action) || '';
    const rawParams = (req.query && req.query.params) || '[]';
    try {
      const parsed = JSON.parse(rawParams);
      params = Array.isArray(parsed) ? parsed : [parsed];
    } catch (e) {
      params = rawParams ? [rawParams] : [];
    }
  }

  if (!action) {
    return res.status(400).json({
      success: false,
      status: 'error',
      message: 'Parameter action wajib diisi.'
    });
  }

  try {
    let response;
    if (req.method === 'POST') {
      response = await fetch(GAS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, params }),
        redirect: 'follow'
      });
    } else {
      const url = `${GAS_URL}?action=${encodeURIComponent(action)}&params=${encodeURIComponent(JSON.stringify(params))}`;
      response = await fetch(url, { redirect: 'follow' });
    }

    let text = await response.text();

    // Deteksi Google meta-refresh atau JS-redirect jika fetch tidak otomatis follow
    if (text.includes('<!DOCTYPE html') || text.includes('<!doctype html')) {
      const metaMatch = text.match(/content=["']0;\s*url=(.*?)["']/i);
      const jsMatch = text.match(/location\.(?:replace|href)\s*[\(=]\s*["'](https:\/\/[^"']+)["']/);
      const redirectUrl = (metaMatch && metaMatch[1]) || (jsMatch && jsMatch[1]);
      if (redirectUrl) {
        const redir = await fetch(redirectUrl, { redirect: 'follow' });
        text = await redir.text();
      }
    }

    // Pastikan respons dari GAS adalah JSON valid (bukan halaman login/error HTML Google)
    try {
      const parsedJson = JSON.parse(text);
      return res.status(200).json(parsedJson);
    } catch (parseErr) {
      return res.status(502).json({
        success: false,
        status: 'error',
        message: 'Respons dari Google Apps Script bukan JSON valid. Pastikan Web App di-deploy dengan akses "Anyone" (Siapa saja).'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      status: 'error',
      message: error && error.message ? error.message : 'Gagal menghubungi Google Apps Script.'
    });
  }
}
