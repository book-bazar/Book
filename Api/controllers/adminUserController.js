const { sendSuccess, sendError } = require('../utils/response');
const { getSupabaseAdmin } = require('../config/supabase');

const getAdminUsers = async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data: dbAdmins, error } = await supabase
      .from('admins')
      .select('id, name, email, phone, modules, created_at')
      .eq('role', 'admin')
      .order('created_at', { ascending: false });

    if (error) {
      return sendError(res, 500, error.message);
    }

    const adminsList = (dbAdmins || []).map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      modules: u.modules || [],
      createdAt: u.created_at,
    }));

    return sendSuccess(res, 200, 'Admin users fetched successfully', adminsList);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

const createAdminUser = async (req, res) => {
  try {
    const { name, email, password, phone, modules } = req.body;

    if (!name || !email || !password) {
      return sendError(res, 400, 'Name, email and password are required');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const supabase = getSupabaseAdmin();

    const { data: existingAdmin, error: lookupError } = await supabase
      .from('admins')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (lookupError) {
      return sendError(res, 500, lookupError.message);
    }
    if (existingAdmin) {
      return sendError(res, 400, 'Admin with this email already exists');
    }

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: {
        name: String(name).trim(),
        role: 'admin',
      },
    });

    if (authError || !authData?.user) {
      const msg = authError?.message || 'Unable to create admin auth user';
      const isDuplicate = /already|exists|registered/i.test(msg);
      return sendError(res, isDuplicate ? 400 : 500, isDuplicate ? 'Admin with this email already exists' : msg);
    }

    const { data: newAdmin, error: insertError } = await supabase
      .from('admins')
      .insert({
        auth_user_id: authData.user.id,
        name: String(name).trim(),
        email: normalizedEmail,
        phone: phone || '',
        role: 'admin',
        modules: Array.isArray(modules) ? modules : [],
      })
      .select('id, name, email, phone, modules')
      .single();

    if (insertError || !newAdmin) {
      await supabase.auth.admin.deleteUser(authData.user.id).catch(() => {});
      return sendError(res, 500, insertError?.message || 'Unable to create admin user');
    }

    const adminResponse = {
      id: newAdmin.id,
      name: newAdmin.name,
      email: newAdmin.email,
      phone: newAdmin.phone,
      modules: newAdmin.modules || [],
    };

    return sendSuccess(res, 201, 'Admin user created successfully', adminResponse);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  getAdminUsers,
  createAdminUser,
};
