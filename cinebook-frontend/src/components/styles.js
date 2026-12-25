export const FONT = "-apple-system,'SF Pro Display','Helvetica Neue',Inter,Arial,sans-serif";

export const btnPrimary = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44,
  padding: '0 24px', borderRadius: 980, fontSize: 17, boxSizing: 'border-box',
  background: '#0066cc', color: '#fff', border: '1px solid #0066cc',
};
export const btnOutline = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44,
  padding: '0 24px', borderRadius: 980, fontSize: 17, boxSizing: 'border-box',
  background: '#fff', color: '#0066cc', border: '1px solid #0066cc',
};
export const btnOutlineTransparent = {
  ...btnOutline, background: 'transparent', color: '#fff', borderColor: '#fff',
};
export const chip = {
  fontSize: 13, padding: '5px 12px', borderRadius: 980, background: '#f5f5f7', color: '#424245',
};
export const inputStyle = {
  display: 'block', width: '100%', height: 48, marginTop: 8, padding: '0 16px',
  border: '1px solid #86868b', borderRadius: 12, fontSize: 17, boxSizing: 'border-box', fontFamily: 'inherit',
};
export const selectStyle = {
  display: 'block', width: '100%', height: 48, marginTop: 8, padding: '0 12px',
  border: '1px solid #86868b', borderRadius: 12, fontSize: 17, boxSizing: 'border-box', fontFamily: 'inherit', background: '#fff',
};
export const labelStyle = { display: 'block', width: '100%', fontSize: 14, color: '#6e6e73' };
// pill toggle (genre / status filters): active = black, inactive = grey
export const pillOn = { background: '#1d1d1f', color: '#fff' };
export const pillOff = { background: '#f5f5f7', color: '#1d1d1f' };
export const pillBase = { minHeight: 44, padding: '0 20px', border: 0, borderRadius: 980, fontSize: 15 };
// Admin table cells
export const thStyle = { textAlign: 'left', fontSize: 13, fontWeight: 500, color: '#6e6e73', padding: '12px 16px', borderBottom: '1px solid #d2d2d7', whiteSpace: 'nowrap' };
export const tdStyle = { padding: '14px 16px', borderBottom: '1px solid #e8e8ed', fontSize: 15, verticalAlign: 'middle' };
