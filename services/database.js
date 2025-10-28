const { supabase } = require('../lib/supabase');
const fallbackDb = require('./fallback-database');

class DatabaseService {
  constructor() {
    this.useSupabase = true;
  }

  async _handleError(error, fallbackMethod, ...args) {
    console.warn('Supabase error, falling back to in-memory storage:', error.message);
    this.useSupabase = false;
    return await fallbackDb[fallbackMethod](...args);
  }
  // User operations
  async createUser(userData) {
    if (!this.useSupabase) {
      return await fallbackDb.createUser(userData);
    }

    try {
      const { data, error } = await supabase
        .from('users')
        .insert([userData])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      return await this._handleError(error, 'createUser', userData);
    }
  }

  async findUserByEmail(email) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows found
    return data;
  }

  async findUserById(id) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  async updateUser(id, updates) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Post operations
  async createPost(postData) {
    const { data, error } = await supabase
      .from('posts')
      .insert([postData])
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .single();
    
    if (error) throw error;
    return data;
  }

  async getAllPosts(options = {}) {
    const { limit = 10, offset = 0, published, author } = options;
    
    let query = supabase
      .from('posts')
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .order('created_at', { ascending: false });

    if (published !== undefined) {
      query = query.eq('published', published);
    }

    if (author) {
      query = query.ilike('users.name', `%${author}%`);
    }

    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    
    if (error) throw error;
    return { posts: data || [], total: count || 0 };
  }

  async getPostById(id) {
    const { data, error } = await supabase
      .from('posts')
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async updatePost(id, updates) {
    const { data, error } = await supabase
      .from('posts')
      .update(updates)
      .eq('id', id)
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .single();
    
    if (error) throw error;
    return data;
  }

  async deletePost(id) {
    const { data, error } = await supabase
      .from('posts')
      .delete()
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Draft operations
  async createDraft(draftData) {
    const { data, error } = await supabase
      .from('drafts')
      .insert([draftData])
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .single();
    
    if (error) throw error;
    return data;
  }

  async getDraftsByUserId(userId, options = {}) {
    const { limit = 10, offset = 0 } = options;
    
    const { data, error, count } = await supabase
      .from('drafts')
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `, { count: 'exact' })
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);
    
    if (error) throw error;
    return { drafts: data || [], total: count || 0 };
  }

  async getDraftById(id) {
    const { data, error } = await supabase
      .from('drafts')
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  }

  async updateDraft(id, updates) {
    const { data, error } = await supabase
      .from('drafts')
      .update(updates)
      .eq('id', id)
      .select(`
        *,
        users (
          id,
          name,
          email
        )
      `)
      .single();
    
    if (error) throw error;
    return data;
  }

  async deleteDraft(id) {
    const { data, error } = await supabase
      .from('drafts')
      .delete()
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
}

module.exports = new DatabaseService();