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

  async uploadMedia(fileOrBlob, folder = 'geral') {
    if (!this.currentClientId) throw new Error('Nenhum cliente selecionado.');
    const ext = fileOrBlob.name?.split('.').pop() || (fileOrBlob.type.includes('audio') ? 'webm' : 'mp4');
    const filePath = `${this.currentClientId}/${folder}-${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from('retornos')
      .upload(filePath, fileOrBlob, { upsert: true });

    if (error) throw new Error('Falha ao enviar mídia: ' + error.message);

    const { data } = supabase.storage.from('retornos').getPublicUrl(filePath);
    return data.publicUrl;
  }

  async registerOrFindClient({ nome, telefone, email, observacoes }) {
    const cleanName = nome.trim();
    let query = supabase.from('clientes').select('*').ilike('nome', cleanName);
    if (telefone?.trim()) {
      query = query.eq('telefone', telefone.trim());
    }
    const { data: existing } = await query.limit(1);

    if (existing && existing.length > 0) {
      let clientRecord = existing[0];

      if (observacoes?.trim()) {
        const { data: updated } = await supabase
          .from('clientes')
          .update({
            observacoes: observacoes.trim(),
            email: email?.trim() || clientRecord.email,
          })
          .eq('id', clientRecord.id)
          .select()
          .single();
        if (updated) clientRecord = updated;
      }

      this.currentClientId = clientRecord.id;
      await this.loadFromCloud();
      return clientRecord;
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
      this.cachedSession = {
        personagens: data.dados.personagens,
        historico: Array.isArray(data.dados.historico) ? data.dados.historico : [],
        retornos: Array.isArray(data.dados.retornos) ? data.dados.retornos : [],
      };
    } else {
      this.cachedSession = createEmptySession();
    }
    return this.cachedSession;
  }

  load() {
    return this.cachedSession;
  }

  save(session) {
    this.cachedSession = session;
    this.saveToCloud(session).catch((err) => console.error('Falha ao sincronizar com nuvem:', err));
  }

  async saveToCloud(session) {
    if (!this.currentClientId) return;
    const { error } = await supabase
      .from('sessoes')
      .upsert(
        {
          cliente_id: this.currentClientId,
          dados: session,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: 'cliente_id' },
      );

    if (error) {
      console.error('Erro detalhado do Supabase ao salvar sessão:', error);
    }
  }

  clear() {
    const currentRetornos = this.cachedSession?.retornos || [];
    this.cachedSession = { ...createEmptySession(), retornos: currentRetornos };
    this.saveToCloud(this.cachedSession).catch((err) => console.error('Falha ao limpar sessão na nuvem:', err));
  }
}