
const webpack = require('webpack');
require('dotenv').config();

module.exports = {
  plugins: [
    new webpack.DefinePlugin({
      'process.env.SUPABASE_URL_EXPENSE': JSON.stringify(process.env.SUPABASE_URL_EXPENSE),
      'process.env.SUPABASE_ANON_KEY_EXPENSE': JSON.stringify(process.env.SUPABASE_ANON_KEY_EXPENSE),
    }),
  ],
};
