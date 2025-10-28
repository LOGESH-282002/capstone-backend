const { supabase } = require('../lib/supabase');

class SupabaseDatabaseService {
  // User operations
  async createUser(userData) {
    const { data, error } = await supabase
      .from('users')
      .insert([{
        name: userData.name,
        email: userData.email,
        password: userData.password,
        google_id: userData.google_id || null
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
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
      .insert([{
        title: postData.title,
        content: postData.content,
        excerpt: postData.excerpt,
        author_id: postData.user_id // Map user_id to author_id
      }])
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
      `, { count: 'exact' })
      .order('created_at', { ascending: false });

    // Note: Your schema doesn't have a published field, so we'll ignore that filter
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
    const updateData = {
      title: updates.title,
      content: updates.content,
      excerpt: updates.excerpt
    };

    const { data, error } = await supabase
      .from('posts')
      .update(updateData)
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
      .insert([{
        title: draftData.title || 'Untitled Draft',
        content: draftData.content || '',
        author_id: draftData.user_id // Map user_id to author_id
      }])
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
      .eq('author_id', userId)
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
    const updateData = {
      title: updates.title,
      content: updates.content
    };

    const { data, error } = await supabase
      .from('drafts')
      .update(updateData)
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

module.exports = new SupabaseDatabaseService();