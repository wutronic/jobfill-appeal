/* JobFill shared suspicious-company list: where it lives.
 * Fill these in from the JobFill Supabase project (Project Settings -> API). Both are meant to be public:
 * the anon key can only call the four functions in supabase/schema.sql, nothing else.
 * Empty url = the shared list is switched off and JobFill never contacts any server.
 */
self.JOBFILL_SHARED = {
  url: 'https://gpupaoktycfmneybnchs.supabase.co',
  anonKey: 'sb_publishable_y76Wpcu4hyJIk2OxTq0lww_o_zkh7kg', // publishable key: safe to ship
  appealUrl: ''     // public web address of appeal/appeal.html once hosted; empty = the copy inside JobFill
};
