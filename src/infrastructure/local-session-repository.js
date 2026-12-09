import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { createEmptySession } from '../domain/session.js';

const SUPABASE_URL = 'https://pwfhqwrviaozesyqnzwl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_xAp1Nuw1QBx86zvZ29FPqQ_NankXplz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export class SupabaseSessionRepository {
  constructor() {
    this.currentClientId = null;
    this.cachedSession = createEmptySession();
  }

  setClient(clientId) {
    this.currentClientId = clientId;
  }

  async loginAdmin(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error('E-mail ou senha da administradora inválidos.');
    return data.user;
  }

  async logoutAdmin() {
    await supabase.auth.signOut();
  }

  async registerOrFindClient({ nome, telefone, email, observacoes }) {
    const cleanName = nome.trim();
    // Verifica se já existe cliente com o mesmo nome e telefone para retomar a sessão
    let query = supabase.from('clientes').select('*').ilike('nome', cleanName);
    if (telefone?.trim()) {
      query = query.eq('telefone', telefone.trim());
    }
    const { data: existing } = await query.limit(1);

    if (existing && existing.length > 0) {
      this.currentClientId = existing[0].id;
      await this.loadFromCloud();
      return existing[0];
    }

    const { data: created, error } = await supabase
      .from('clientes')
      .insert([{
        nome: cleanName,
        telefone: telefone?.trim() || null,
        email: email?.trim() || null,
        observacoes: observacoes?.trim() || null,
      }])
      .select()
      .single();

    if (error) throw new Error('Não foi possível salvar o cadastro do cliente: ' + error.message);

    this.currentClientId = created.id;
    this.cachedSession = createEmptySession();
    await this.saveToCloud(this.cachedSession);
    return created;
  }

  async listClients() {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .order('criado_em', { ascending: false });

    if (error) throw new Error('Erro ao carregar lista de clientes: ' + error.message);
    return data || [];
  }

  async loadFromCloud() {
    if (!this.currentClientId) {
      this.cachedSession = createEmptySession();
      return this.cachedSession;
    }

    const { data, error } = await supabase
      .from('sessoes')
      .select('dados')
      .eq('cliente_id', this.currentClientId)
      .maybeSingle();

    if (error) throw new Error('Erro ao carregar sessão do banco: ' + error.message);

    if (data?.dados && Array.isArray(data.dados.personagens)) {
      this.cachedSession = data.dados;
    } else {
      this.cachedSession = createEmptySession();
    }
    return this.cachedSession;
  }

  // Métodos síncronos compatíveis com o seu SessionService atual
  load() {
    return this.cachedSession;
  }

  save(session) {
    this.cachedSession = session;
    this.saveToCloud(session).catch((err) => console.error('Falha ao sincronizar com nuvem:', err));
  }

  async saveToCloud(session) {
    if (!this.currentClientId) return;
    await supabase
      .from('sessoes')
      .upsert(
        {
          cliente_id: this.currentClientId,
          dados: session,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: 'cliente_id' },
      );
  }

  clear() {
    this.cachedSession = createEmptySession();
    this.saveToCloud(this.cachedSession).catch((err) => console.error('Falha ao limpar sessão na nuvem:', err));
  }
}