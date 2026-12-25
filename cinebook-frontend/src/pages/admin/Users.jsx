import { useEffect, useState } from 'react';
import AdminLayout, { AdminHead } from '../../components/AdminLayout';
import { authApi } from '../../api/client';
import { chip, thStyle, tdStyle } from '../../components/styles';

// Role descriptions match the backend rules in @PreAuthorize checks:
//   SUPER_ADMIN / THEATER_ADMIN — manage movies & shows (and list users/bookings)
//   CUSTOMER                    — browse, book seats, see own bookings
// Accounts (and only these roles) come from GET /api/auth/users.
const ROLES = [
  ['SUPER_ADMIN', 'Full access: manage movies, showtimes, bookings and user accounts.'],
  ['THEATER_ADMIN', 'Manage movies and showtimes for their theater.'],
  ['CUSTOMER', 'Browse movies, book seats and see their own bookings.'],
];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    authApi.getUsers()
      .then(setUsers)
      .catch((err) => setError(err.message || 'Could not load users'));
  }, []);

  return (
    <AdminLayout active="Users & roles" minHeight={1100}>
      <AdminHead title="Users & roles" sub="Accounts registered in the auth service, with the role each account was issued." backLabel="Dashboard" backTo="/admin" />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 20 }}>
        {ROLES.map(([role, desc]) => (
          <div key={role} style={{ background: '#f5f5f7', borderRadius: 20, padding: 24 }}>
            <div style={{ fontSize: 19, fontWeight: 600 }}>{role}</div>
            <p style={{ margin: '8px 0 0', fontSize: 15, lineHeight: 1.5, color: '#6e6e73' }}>{desc}</p>
          </div>
        ))}
      </div>

      {error && <div style={{ marginTop: 20, padding: '12px 16px', borderRadius: 12, background: '#fff1f0', color: '#cf1322' }}>{error}</div>}

      <div style={{ marginTop: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <span style={{ fontSize: 15, color: '#6e6e73' }}>{users.length} {users.length === 1 ? 'user' : 'users'}</span>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>{['Name', 'Email', 'Role', 'Status', 'Joined'].map((h) => <th key={h} style={thStyle}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={tdStyle}><span style={{ fontWeight: 600 }}>{u.name}</span></td>
                  <td style={tdStyle}>{u.email}</td>
                  <td style={tdStyle}><span style={chip}>{u.role}</span></td>
                  <td style={tdStyle}>{u.enabled ? 'Active' : 'Disabled'}</td>
                  <td style={tdStyle}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
