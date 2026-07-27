/**
 * EXPORTAR DADOS DO SITE ANTIGO (Firebase) — jan a jul de 2026
 *
 * Como usar:
 * 1. Abra o site antigo e faça login.
 * 2. Aperte F12 (ou Ctrl+Shift+I) -> aba "Console".
 * 3. Cole TODO este arquivo e aperte Enter.
 * 4. Ele vai baixar um arquivo "export-2026.json". Envie esse arquivo no chat.
 *
 * Nada é apagado ou alterado no Firebase — é só leitura.
 */
(async () => {
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul'];
  const ANO = 2026;

  // 1) Descobre a sessão do Firebase salva no navegador
  const key = Object.keys(localStorage).find((k) => k.startsWith('firebase:authUser:'));
  if (!key) return console.error('Não encontrei sessão do Firebase. Faça login no site antigo primeiro.');
  const user = JSON.parse(localStorage.getItem(key));
  const uid = user.uid;
  const projectId = key.split(':')[2] ? null : null;

  // token de acesso (renova se preciso)
  const apiKey = key.split(':')[2].split(':')[0];
  let token = user.stsTokenManager?.accessToken;
  const exp = Number(user.stsTokenManager?.expirationTime || 0);
  if (!token || Date.now() > exp - 60000) {
    const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${user.stsTokenManager.refreshToken}`,
    }).then((x) => x.json());
    token = r.access_token || r.id_token;
  }

  // 2) Descobre o projectId a partir do script/config da página
  let pid = window.firebaseConfig?.projectId;
  if (!pid) {
    const html = document.documentElement.innerHTML;
    pid = (html.match(/projectId:\s*["']([^"']+)["']/) || [])[1]
      || (html.match(/["']([a-z0-9-]+)\.firebaseapp\.com["']/) || [])[1];
  }
  if (!pid) return console.error('Não consegui identificar o projectId do Firebase.');

  const BASE = `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`;
  const get = (path) =>
    fetch(`${BASE}/${path}?pageSize=500`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));

  const val = (v) => {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('booleanValue' in v) return v.booleanValue;
    if ('timestampValue' in v) return v.timestampValue;
    if ('mapValue' in v) return conv(v.mapValue.fields || {});
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
    return null;
  };
  const conv = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, val(v)]));

  const out = { uid, ano: ANO, lancamentos: [], metas: {}, metasNomeadas: [], saldoInicial: null };

  for (const mes of MESES) {
    for (const [tipo, col] of [['gasto', 'gastos'], ['receita', 'receitas'], ['rendimento', 'rendimentos']]) {
      const res = await get(`users/${uid}/${ANO}/${mes}/${col}`);
      (res.documents || []).forEach((d) => {
        const x = conv(d.fields || {});
        out.lancamentos.push({
          mes, tipo,
          valor: Number(x.valor) || 0,
          categoria: x.categoria ?? null,
          semana: x.semana ?? null,
          desc: x.desc ?? x.descricao ?? '',
          createdAt: x.createdAt ?? null,
        });
      });
    }
  }

  const metasDoc = await get(`users/${uid}/${ANO}/metas`);
  if (metasDoc.fields) out.metas = conv(metasDoc.fields);

  const goals = await get(`users/${uid}/${ANO}/metas_nomeadas/itens`);
  (goals.documents || []).forEach((d) => out.metasNomeadas.push(conv(d.fields || {})));

  const saldo = await get(`users/${uid}/${ANO}/saldo`);
  if (saldo.fields) out.saldoInicial = conv(saldo.fields);

  console.log('Lançamentos encontrados:', out.lancamentos.length, out);

  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'export-2026.json';
  a.click();
})();
