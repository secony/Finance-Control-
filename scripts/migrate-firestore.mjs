#!/usr/bin/env node
/**
 * Migração Firestore → Postgres (Lovable Cloud / Supabase).
 * Rode UMA VEZ, fora do app. NÃO apaga os dados do Firebase.
 *
 * Pré-requisitos:
 *   npm i firebase-admin @supabase/supabase-js
 *
 * Variáveis de ambiente (ou passe --flags):
 *   FIREBASE_SERVICE_ACCOUNT=./firebase-sa.json   # JSON do service account
 *   SUPABASE_URL=https://<ref>.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY=sb_secret_...       # NÃO commitar
 *   FIREBASE_UID=<uid_antigo_no_firebase>         # o UID que quer migrar
 *   SUPABASE_UID=<uid_novo_no_supabase>           # crie a conta no app primeiro
 *   ANOS=2026                                     # csv, opcional
 *
 * Uso:
 *   node scripts/migrate-firestore.mjs
 */
import fs from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { createClient } from '@supabase/supabase-js';

const {
  FIREBASE_SERVICE_ACCOUNT = './firebase-sa.json',
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  FIREBASE_UID,
  SUPABASE_UID,
  ANOS = '2026',
} = process.env;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !FIREBASE_UID || !SUPABASE_UID) {
  console.error('Faltam variáveis: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FIREBASE_UID, SUPABASE_UID');
  process.exit(1);
}

const sa = JSON.parse(fs.readFileSync(FIREBASE_SERVICE_ACCOUNT, 'utf8'));
initializeApp({ credential: cert(sa) });
const db = getFirestore();
const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const anos = ANOS.split(',').map((s) => parseInt(s.trim(), 10));

async function migrar() {
  for (const ano of anos) {
    console.log(`\n=== Ano ${ano} ===`);
    let total = 0;

    for (const mes of MESES) {
      const base = `users/${FIREBASE_UID}/${ano}/${mes}`;
      for (const [tipo, col] of [['gasto','gastos'],['receita','receitas'],['rendimento','rendimentos']]) {
        const snap = await db.collection(`${base}/${col}`).orderBy('createdAt','asc').get().catch(() => null);
        if (!snap) continue;
        const rows = snap.docs.map((d) => {
          const x = d.data();
          return {
            user_id: SUPABASE_UID, ano, mes, tipo,
            categoria: tipo === 'gasto' ? (x.categoria || 'Outros') : null,
            semana: (tipo === 'gasto' || tipo === 'receita') ? (x.semana || 1) : null,
            valor: Number(x.valor),
            descricao: x.desc || '',
            created_at: x.createdAt?.toDate?.().toISOString?.() || new Date().toISOString(),
          };
        });
        if (rows.length) {
          const { error } = await sb.from('lancamentos').insert(rows);
          if (error) console.error(`  ${mes} ${col}:`, error.message);
          else { total += rows.length; console.log(`  ${mes} ${col}: +${rows.length}`); }
        }
      }
    }

    // Metas mensais (documento único users/{uid}/{ano}/metas)
    const metasDoc = await db.doc(`users/${FIREBASE_UID}/${ano}/metas`).get().catch(() => null);
    if (metasDoc?.exists) {
      const data = metasDoc.data() || {};
      const rows = Object.entries(data)
        .filter(([k, v]) => MESES.includes(k) && Number(v) > 0)
        .map(([mes, valor]) => ({ user_id: SUPABASE_UID, ano, mes, valor_meta: Number(valor) }));
      if (rows.length) {
        const { error } = await sb.from('metas_mensais').upsert(rows, { onConflict: 'user_id,ano,mes' });
        if (error) console.error('  metas_mensais:', error.message);
        else console.log(`  metas_mensais: +${rows.length}`);
      }
    }

    // Metas nomeadas (users/{uid}/{ano}/metas_nomeadas/itens/*)
    const goalsSnap = await db.collection(`users/${FIREBASE_UID}/${ano}/metas_nomeadas/itens`).get().catch(() => null);
    if (goalsSnap && !goalsSnap.empty) {
      const rows = goalsSnap.docs.map((d) => {
        const x = d.data();
        return {
          user_id: SUPABASE_UID, ano,
          nome: x.nome || 'Meta',
          valor_alvo: Number(x.valorAlvo || 0),
          valor_atual: Number(x.valorAtual || 0),
          prazo_desejado: x.prazoDesejado ? `${x.prazoDesejado}-01` : null,
          created_at: x.createdAt?.toDate?.().toISOString?.() || new Date().toISOString(),
        };
      }).filter((r) => r.valor_alvo > 0);
      if (rows.length) {
        const { error } = await sb.from('metas_nomeadas').insert(rows);
        if (error) console.error('  metas_nomeadas:', error.message);
        else console.log(`  metas_nomeadas: +${rows.length}`);
      }
    }

    console.log(`Ano ${ano}: ${total} lançamentos migrados.`);
  }
  console.log('\n✓ Concluído. Os dados no Firebase permanecem intactos.');
}

migrar().catch((e) => { console.error(e); process.exit(1); });
