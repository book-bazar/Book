const path = require('path');
const dotenv = require('dotenv');
const { getSupabaseAdmin } = require('./supabase');

dotenv.config({ path: path.join(__dirname, '../.env') });

const connectDB = async () => {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('id_counters').select('name').limit(1);
    if (error) {
      console.warn('Supabase connected, schema check warning:', error.message);
    } else {
      console.log('Supabase PostgreSQL connected successfully');
    }
  } catch (error) {
    console.error('Supabase connection check failed:', error.message);
  }
};

module.exports = {
  connectDB,
};
