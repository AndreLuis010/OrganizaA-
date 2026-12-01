// OrganizaAí · funções de autenticação que precisam de privilégio de servidor.
// Ações: login (por e-mail ou nome de usuário), username-available, delete-account.
import { createClient } from 'npm:@supabase/supabase-js@2.119.0';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const USERNAME = /^[A-Za-z0-9_.]{3,20}$/;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const admin = createClient(URL_, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const action = String(body.action ?? '');

  try {
    if (action === 'username-available') {
      const username = String(body.username ?? '');
      if (!USERNAME.test(username)) return json({ available: false, reason: 'invalid' });
      const { data, error } = await admin.from('profiles').select('id').eq('username_key', username.toLowerCase()).maybeSingle();
      if (error) return json({ error: 'server_error' }, 500);
      return json({ available: !data });
    }

    if (action === 'login') {
      const ident = String(body.ident ?? '').trim();
      const password = String(body.password ?? '');
      if (!ident || !password || ident.length > 254 || password.length > 200) return json({ error: 'invalid_credentials' }, 401);

      let email = ident.toLowerCase();
      if (!ident.includes('@')) {
        if (!USERNAME.test(ident)) return json({ error: 'invalid_credentials' }, 401);
        const { data: prof } = await admin.from('profiles').select('id').eq('username_key', ident.toLowerCase()).maybeSingle();
        if (!prof) return json({ error: 'invalid_credentials' }, 401);
        const { data: u } = await admin.auth.admin.getUserById(prof.id);
        if (!u?.user?.email) return json({ error: 'invalid_credentials' }, 401);
        email = u.user.email;
      }
      const anon = createClient(URL_, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await anon.auth.signInWithPassword({ email, password });
      if (error || !data.session) {
        const code = (error as { code?: string } | null)?.code;
        return json({ error: code === 'email_not_confirmed' ? 'email_not_confirmed' : 'invalid_credentials' }, 401);
      }
      return json({ session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
    }

    if (action === 'delete-account') {
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
      if (!token) return json({ error: 'unauthorized' }, 401);
      const { data: ud, error: ue } = await admin.auth.getUser(token);
      if (ue || !ud.user) return json({ error: 'unauthorized' }, 401);
      const uid = ud.user.id;

      // apaga os arquivos do usuário no Storage (as linhas do banco caem em cascata com o usuário)
      const { data: files } = await admin.from('materials').select('file_path').eq('user_id', uid).not('file_path', 'is', null);
      const paths = (files ?? []).map((f: { file_path: string }) => f.file_path).filter((p: string) => p.startsWith(uid + '/'));
      for (let i = 0; i < paths.length; i += 100) await admin.storage.from('materials').remove(paths.slice(i, i + 100));

      const { error: de } = await admin.auth.admin.deleteUser(uid);
      if (de) return json({ error: 'server_error' }, 500);
      return json({ ok: true });
    }

    return json({ error: 'unknown_action' }, 400);
  } catch (_e) {
    return json({ error: 'server_error' }, 500);
  }
});
